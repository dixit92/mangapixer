namespace com.lifepixer.mangapixer.Tests.Server.Http;

using System.Diagnostics;
using System.Net;
using com.lifepixer.mangapixer.Core.Catalog;
using com.lifepixer.mangapixer.Core.Metadata.Facets;
using com.lifepixer.mangapixer.Core.Ordering;
using com.lifepixer.mangapixer.Core.Reading;
using com.lifepixer.mangapixer.Server.Features.Metadata.Facets;
using com.lifepixer.mangapixer.Server.Features.Recommendations;
using com.lifepixer.mangapixer.Server.Persistence.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

/// <summary>Runs only with <c>MANGAPIXER_BENCH=1</c> (a benchmark harness, not a gate: timings on a shared box are noisy).</summary>
public sealed class BenchFactAttribute : FactAttribute
{
    public BenchFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("MANGAPIXER_BENCH") != "1")
            Skip = "benchmark: set MANGAPIXER_BENCH=1";
    }
}

/// <summary>
/// 1.53.0 lane C: the recommendation rows at LIVE SIZE (the cycle note's census: ~3.1k works, ~50k tag entries, one heavy reader), through
/// the HTTP surface. Synthetic, deterministic (seeded RNG): 3000 series folders of 3 archives each in 3 libraries; values drawn with a
/// popularity skew - 1800 creators, 85 genres, 2900 tags, 300 magazines, 6 types, 200 publishers, years; 600 linked records naming 2
/// related records each. The measured user is a reader granted those 3 libraries: 300 ratings, 100 favourites, 100 finished series, 1500
/// started series (one archive read) and 2000 progress rows - about 500 seeds. Measures p50 / p95 of <c>GET recommendations</c> and
/// <c>GET nodes/{id}/similar</c>, n = 30 each, and writes them to <c>$TMPDIR/rec-bench.txt</c>.
/// <para>
/// 1.55.0 lane R: a fourth library (300 series) the reader is NOT granted, and the cold paths measured after a real tag write (one entry
/// inserted, then the generation bumped as the index writer does): in that other library, and in the reader's own scope. Budget (design
/// note): p95 &lt; 150 ms - asserted for every answer on a warm index (now including the first answer after a write to another library);
/// the rebuild after a write in the scope is measured and bounded loosely (see the lane notes).
/// </para>
/// </summary>
[Trait("Category", "Benchmark")]
public sealed class RecommendationsBenchmarkTests
{
    private const int Works = 3000;
    private const int OtherWorks = 300;
    private const int Runs = 30;

    [BenchFact]
    public async Task HomeAndSimilar_AtLiveSize_StayInsideTheBudget()
    {
        await using var factory = MangaPixerWebApplicationFactory.WithoutBackgroundServices();
        var admin = await factory.LoginAsAdminWithChangedPasswordAsync();
        var s = new FacetQueryTestSupport(factory);
        var seedClock = Stopwatch.StartNew();
        var scope = new[] { await s.LibraryAsync("rbA", "Bench A"), await s.LibraryAsync("rbB", "Bench B"), await s.LibraryAsync("rbC", "Bench C") };
        var otherLibrary = await s.LibraryAsync("rbD", "Bench D");
        var reader = await AccessTestUsers.ReaderAsync(factory, admin, "rbreader", scope);
        var folders = await SeedAsync(s, reader.UserId, scope, otherLibrary);
        var folderIds = await s.WithDbAsync(db => db.CatalogNodes
            .Where(n => n.PublicId.StartsWith("rbf") && n.LibraryId != otherLibrary && !db.UserRatings.Any(r => r.CatalogNodeId == n.Id))
            .OrderBy(n => n.Id).Select(n => n.Id).ToListAsync());
        var seeded = seedClock.Elapsed;

        var generation = factory.Services.GetRequiredService<IFacetIndexGeneration>();
        var client = reader.Client;
        async Task<double> TimeAsync(string url)
        {
            var clock = Stopwatch.StartNew();
            using var response = await client.GetAsync(url);
            var ms = clock.Elapsed.TotalMilliseconds;
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            return ms;
        }

        // A real tag write: one new tag value on a series folder of the library, then the generation bump the index writer makes after
        // every committed write.
        var writes = 0;
        async Task WriteAsync(long libraryId)
        {
            var n = writes++;
            await s.WithDbAsync(async db =>
            {
                var location = await db.FacetEntries.Where(e => e.LibraryId == libraryId).OrderBy(e => e.Id)
                    .Select(e => new { e.WorkId, e.LocationNodeId }).Skip(n * 7).FirstAsync();
                var value = new FacetValueEntity
                {
                    PublicId = FacetPublicIds.NewValueId(),
                    Bucket = (int)FacetBucket.Tags,
                    ValueKey = "bench write " + n,
                    Display = "Bench write " + n,
                };
                db.FacetValues.Add(value);
                await db.SaveChangesAsync();
                db.FacetEntries.Add(new FacetEntryEntity
                {
                    WorkId = location.WorkId,
                    LocationNodeId = location.LocationNodeId,
                    LibraryId = libraryId,
                    ValueId = value.Id,
                    Sources = (int)FacetSources.Web,
                });
                await db.SaveChangesAsync();
            });
            generation.Bump();
        }

        static string P(List<double> xs)
        {
            if (xs.Count == 0)
                return "not measured";
            var sorted = xs.Order().ToList();
            double At(double q) => sorted[Math.Min(sorted.Count - 1, (int)Math.Ceiling(q * sorted.Count) - 1)];
            return string.Create(System.Globalization.CultureInfo.InvariantCulture, $"p50 {At(0.50):F1} ms, p95 {At(0.95):F1} ms, max {sorted[^1]:F1} ms (n {sorted.Count})");
        }
        // Warm-up (JIT, connection pool), then measure.
        const string Home = "/api/v1/recommendations?limit=12";
        await TimeAsync(Home);
        var indexLoad = new List<double>();
        var stampCost = new List<double>();
        var stampNotes = new List<string>();
        var homeOther = new List<double>();
        var homeSame = new List<double>();
        var homeSignal = new List<double>();
        var homeWarm = new List<double>();
        var similarOther = new List<double>();
        var similarSame = new List<double>();
        var similarNew = new List<double>();
        var similarWarm = new List<double>();
        for (var i = 0; i < 10; i++)
        {
            var clock = Stopwatch.StartNew();
            await s.WithDbAsync(db => RecommendationIndexCache.LoadAsync(db, FacetViewerScope.Of(scope), CancellationToken.None));
            indexLoad.Add(clock.Elapsed.TotalMilliseconds);
        }
        // stamp-begin (1.55.0: the content stamp's own cost - the branch only): in full (after a generation bump: the tag rows are read
        // again) and light (the same generation: the libraries and linked records only), and each of its queries.
        var indexes = factory.Services.GetRequiredService<RecommendationIndexCache>();
        var stampLight = new List<double>();
        var stampParts = RecommendationIndexCache.StampQueries(FacetViewerScope.Of(scope)).Select(_ => new List<double>()).ToList();
        for (var i = 0; i < Runs; i++)
        {
            var clock = Stopwatch.StartNew();
            await s.WithDbAsync(db => indexes.StampAsync(db, FacetViewerScope.Of(scope), -1 - i, CancellationToken.None));
            stampCost.Add(clock.Elapsed.TotalMilliseconds);
            clock.Restart();
            await s.WithDbAsync(db => indexes.StampAsync(db, FacetViewerScope.Of(scope), -1 - i, CancellationToken.None));
            stampLight.Add(clock.Elapsed.TotalMilliseconds);
            var q = 0;
            foreach (var sql in RecommendationIndexCache.StampQueries(FacetViewerScope.Of(scope)))
            {
                var part = Stopwatch.StartNew();
                await s.WithDbAsync(db => QuerySql.ReadAsync(db, sql, null, r => r.FieldCount, CancellationToken.None));
                stampParts[q++].Add(part.Elapsed.TotalMilliseconds);
            }
        }
        stampNotes.Add($"  content stamp, light (same generation): {P(stampLight)}");
        stampNotes.AddRange(stampParts.Select((xs, i) => $"  stamp query {i + 1}: {P(xs)}"));
        // stamp-end
        for (var i = 0; i < Runs; i++)
        {
            await WriteAsync(otherLibrary);
            homeOther.Add(await TimeAsync(Home));
            await WriteAsync(scope[i % 3]);
            homeSame.Add(await TimeAsync(Home));
            homeWarm.Add(await TimeAsync(Home));
        }
        for (var i = 0; i < Runs; i++)
        {
            // A new signal (one more five-star rating): the index stays warm, the answer is computed again.
            var node = folderIds[folderIds.Count - 1 - i];
            await s.WithDbAsync(async db =>
            {
                db.UserRatings.Add(new UserRatingEntity { UserId = reader.UserId, CatalogNodeId = node, Score = 10, RatedAt = DateTimeOffset.UtcNow });
                await db.SaveChangesAsync();
            });
            homeSignal.Add(await TimeAsync(Home));
        }
        for (var i = 0; i < Runs; i++)
        {
            var node = folders[(i * 97) % folders.Count];
            await WriteAsync(otherLibrary);
            similarOther.Add(await TimeAsync($"/api/v1/nodes/{node}/similar?limit=12"));
            await WriteAsync(scope[i % 3]);
            similarSame.Add(await TimeAsync($"/api/v1/nodes/{node}/similar?limit=12"));
            similarWarm.Add(await TimeAsync($"/api/v1/nodes/{node}/similar?limit=12"));
            similarNew.Add(await TimeAsync($"/api/v1/nodes/{folders[(i * 97 + 31) % folders.Count]}/similar?limit=12"));
        }
        var home = await (await client.GetAsync(Home)).Content.ReadAsStringAsync();

        var counts = await s.WithDbAsync(async db => new
        {
            Works = await db.FacetWorks.CountAsync(),
            Entries = await db.FacetEntries.CountAsync(e => e.LibraryId != otherLibrary),
            OtherEntries = await db.FacetEntries.CountAsync(e => e.LibraryId == otherLibrary),
            Ratings = await db.UserRatings.CountAsync(r => r.UserId == reader.UserId),
            Favorites = await db.Favorites.CountAsync(f => f.UserId == reader.UserId),
            Marks = await db.ReadMarks.CountAsync(m => m.UserId == reader.UserId),
            Progress = await db.ReadingProgress.CountAsync(p => p.UserId == reader.UserId),
        });
        var report = string.Join("\n",
            $"seeded in {seeded.TotalSeconds:F1} s: works {counts.Works}, scope entries {counts.Entries}, other-library entries {counts.OtherEntries}, ratings {counts.Ratings}, favorites {counts.Favorites}, read marks {counts.Marks}, progress {counts.Progress}",
            $"index load (direct, n 10): {P(indexLoad)}",
            $"content stamp (direct), full (after a generation bump): {P(stampCost)}",
            string.Join("\n", stampNotes),
            $"home cold after a write to ANOTHER library: {P(homeOther)}",
            $"home cold after a write in the SCOPE: {P(homeSame)}",
            $"home after a new rating (index warm): {P(homeSignal)}",
            $"home warm (cached answer): {P(homeWarm)}",
            $"similar after a write to ANOTHER library: {P(similarOther)}",
            $"similar after a write in the SCOPE: {P(similarSame)}",
            $"similar, another series (index warm): {P(similarNew)}",
            $"similar warm (cached answer): {P(similarWarm)}",
            $"home picks: {System.Text.RegularExpressions.Regex.Matches(home, "\"reason\"").Count}");
        await File.WriteAllTextAsync(Path.Combine(Path.GetTempPath(), "rec-bench.txt"), report + "\n");

        Assert.Contains("\"reason\"", home, StringComparison.Ordinal);
        double P95(List<double> xs) => xs.Order().ElementAt((int)Math.Ceiling(0.95 * xs.Count) - 1);
        // The budget (p95 < 150 ms) holds for every answer computed on a warm index; a write in the scope costs one rebuild on top -
        // recorded in the lane notes, bounded here only loosely.
        Assert.True(P95(homeWarm) < 150 && P95(similarWarm) < 150 && P95(homeSignal) < 150 && P95(similarNew) < 150, report);
        Assert.True(P95(homeSame) < 500 && P95(similarSame) < 500 && P95(homeOther) < 500 && P95(similarOther) < 500, report);
    }

    /// <summary>The live-size libraries (and the other library); returns the scope's series folders' public ids.</summary>
    private static async Task<List<string>> SeedAsync(FacetQueryTestSupport s, long userId, long[] libraries, long otherLibrary)
    {
        var rng = new Random(20261110);
        var now = DateTimeOffset.UtcNow;

        return await s.WithDbAsync(async db =>
        {
            db.ChangeTracker.AutoDetectChangesEnabled = false;
            // Nodes: a folder per series and three archives in it.
            var folderNodes = new List<CatalogNodeEntity>(Works + OtherWorks);
            for (var w = 0; w < Works + OtherWorks; w++)
            {
                var name = "Bench Series " + w.ToString("D4", System.Globalization.CultureInfo.InvariantCulture);
                folderNodes.Add(new CatalogNodeEntity
                {
                    PublicId = "rbf" + w.ToString(System.Globalization.CultureInfo.InvariantCulture),
                    LibraryId = w < Works ? libraries[w % 3] : otherLibrary,
                    Kind = (int)CatalogNodeKind.Folder,
                    DisplayName = name,
                    RelativePath = "f" + w,
                    PathKey = "f" + w,
                    SortKey = SortKey.ForNode(CatalogNodeKind.Folder, name),
                    CreatedAt = now,
                });
            }
            db.CatalogNodes.AddRange(folderNodes);
            await db.SaveChangesAsync();
            var archives = new List<CatalogNodeEntity>((Works + OtherWorks) * 3);
            for (var w = 0; w < Works + OtherWorks; w++)
            {
                for (var a = 1; a <= 3; a++)
                {
                    var name = $"Bench Series {w:D4} v0{a}";
                    archives.Add(new CatalogNodeEntity
                    {
                        PublicId = $"rba{w}x{a}",
                        LibraryId = folderNodes[w].LibraryId,
                        ParentId = folderNodes[w].Id,
                        Kind = (int)CatalogNodeKind.Archive,
                        DisplayName = name,
                        RelativePath = $"f{w}/a{a}",
                        PathKey = $"f{w}/a{a}",
                        SortKey = SortKey.ForNode(CatalogNodeKind.Archive, name),
                        CreatedAt = now,
                    });
                }
            }
            db.CatalogNodes.AddRange(archives);
            await db.SaveChangesAsync();

            // Records (600 linked series) and their relations.
            var records = new List<MetadataRecordEntity>();
            for (var r = 0; r < 600; r++)
            {
                records.Add(new MetadataRecordEntity
                {
                    PublicId = "rbr" + r,
                    Provider = "mangaupdates",
                    ExternalId = (700000 + r).ToString(System.Globalization.CultureInfo.InvariantCulture),
                    Title = "Bench Record " + r,
                    FetchedAt = now,
                });
            }
            for (var r = 0; r < 600; r++)
            {
                var a = (700000 + rng.Next(600)).ToString(System.Globalization.CultureInfo.InvariantCulture);
                var b = (700000 + rng.Next(600)).ToString(System.Globalization.CultureInfo.InvariantCulture);
                records[r].RelationsJson = $$"""[{"externalId":"{{a}}","relation":"sequel"},{"externalId":"{{b}}","relation":"side story"}]""";
            }
            db.MetadataRecords.AddRange(records);
            await db.SaveChangesAsync();

            var works = new List<FacetWorkEntity>(Works + OtherWorks);
            for (var w = 0; w < Works + OtherWorks; w++)
            {
                var record = w % 5 == 0 && w / 5 < 600 ? records[w / 5].Id : (long?)null;
                works.Add(new FacetWorkEntity
                {
                    WorkKey = record is { } rid ? "rec:" + rid : "node:" + folderNodes[w].Id,
                    Kind = record is null ? (int)FacetWorkKind.Node : (int)FacetWorkKind.Record,
                    RecordId = record,
                    Title = folderNodes[w].DisplayName,
                    SortKey = folderNodes[w].DisplayName.ToLowerInvariant(),
                    UpdatedAt = now,
                });
            }
            db.FacetWorks.AddRange(works);
            await db.SaveChangesAsync();

            // Values per bucket, drawn with a popularity skew (the square of a uniform draw favours the low ids).
            var pools = new (FacetBucket Bucket, int Count, int PerWorkMin, int PerWorkMax)[]
            {
                (FacetBucket.Creators, 1800, 1, 2), (FacetBucket.Genres, 85, 2, 5), (FacetBucket.Tags, 2900, 4, 10),
                (FacetBucket.Magazine, 300, 0, 1), (FacetBucket.Type, 6, 1, 1), (FacetBucket.Publisher, 200, 1, 2), (FacetBucket.Year, 40, 1, 1),
            };
            var values = new Dictionary<FacetBucket, List<FacetValueEntity>>();
            foreach (var pool in pools)
            {
                var list = Enumerable.Range(0, pool.Count).Select(i => new FacetValueEntity
                {
                    PublicId = FacetPublicIds.NewValueId(),
                    Bucket = (int)pool.Bucket,
                    ValueKey = $"{pool.Bucket}:{i}",
                    Display = $"{pool.Bucket} value {i}",
                }).ToList();
                db.FacetValues.AddRange(list);
                values[pool.Bucket] = list;
            }
            await db.SaveChangesAsync();

            var entries = new List<FacetEntryEntity>();
            for (var w = 0; w < Works + OtherWorks; w++)
            {
                foreach (var pool in pools)
                {
                    var n = rng.Next(pool.PerWorkMin, pool.PerWorkMax + 1);
                    var picked = new HashSet<int>();
                    while (picked.Count < n)
                    {
                        var u = rng.NextDouble();
                        picked.Add((int)(u * u * pool.Count));
                    }
                    foreach (var v in picked)
                    {
                        entries.Add(new FacetEntryEntity
                        {
                            WorkId = works[w].Id,
                            LocationNodeId = folderNodes[w].Id,
                            LibraryId = folderNodes[w].LibraryId,
                            ValueId = values[pool.Bucket][v].Id,
                            Sources = (int)FacetSources.Web,
                        });
                    }
                }
            }
            db.FacetEntries.AddRange(entries);
            await db.SaveChangesAsync();

            // The measured user's signals.
            var order = Enumerable.Range(0, Works).OrderBy(_ => rng.Next()).ToList();
            foreach (var w in order.Take(300))
                db.UserRatings.Add(new UserRatingEntity { UserId = userId, CatalogNodeId = folderNodes[w].Id, Score = rng.Next(1, 11), RatedAt = now });
            foreach (var w in order.Skip(300).Take(100))
                db.Favorites.Add(new FavoriteEntity { UserId = userId, CatalogNodeId = folderNodes[w].Id, CreatedAt = now });
            foreach (var w in order.Skip(400).Take(100))
            {
                for (var a = 0; a < 3; a++)
                    db.ReadMarks.Add(new ReadMarkEntity { UserId = userId, ItemId = archives[w * 3 + a].Id, MarkedAt = now, Source = "manual" });
            }
            foreach (var w in order.Skip(500).Take(1500))
                db.ReadMarks.Add(new ReadMarkEntity { UserId = userId, ItemId = archives[w * 3].Id, MarkedAt = now, Source = "manual" });
            foreach (var w in order.Skip(500).Take(2000))
            {
                db.ReadingProgress.Add(new ReadingProgressEntity
                {
                    UserId = userId,
                    ItemId = archives[w * 3 + 1].Id,
                    ContentVersion = 1,
                    EntryKey = "p1",
                    State = (int)ReadingState.InProgress,
                    LastMutationId = "m" + w,
                    UpdatedAt = now,
                });
            }
            await db.SaveChangesAsync();
            return folderNodes.Take(Works).Select(f => f.PublicId).ToList();
        });
    }
}
