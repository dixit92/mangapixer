namespace com.lifepixer.mangapixer.Tests.Server.Features.Recommendations;

using com.lifepixer.mangapixer.Core.Api;
using com.lifepixer.mangapixer.Core.Catalog;
using com.lifepixer.mangapixer.Core.Metadata;
using com.lifepixer.mangapixer.Core.Metadata.Facets;
using com.lifepixer.mangapixer.Server.Features.Metadata.Facets;
using com.lifepixer.mangapixer.Server.Features.Metadata.Facets.Index;
using com.lifepixer.mangapixer.Server.Features.Recommendations;
using com.lifepixer.mangapixer.Server.Persistence.Entities;
using com.lifepixer.mangapixer.Tests.Server.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

/// <summary>
/// 1.55.0 lane R (owner decision 2026-12-02, "content stamp only"): the recommendation scope index is kept while its scope's own tag rows,
/// catalog and linked records are unchanged, whatever happens in OTHER libraries, and rebuilt after any change in its scope. Service-with-DB:
/// the real <see cref="FacetIndexService"/> writes the tag index from declared creators (as an admin's "Declare creator" does), and
/// <see cref="RecommendationService"/> answers "More like this" for a reader whose scope is library A only. "Rebuilt" is read from
/// <see cref="RecommendationIndexCache.Builds"/> - one counter per test host, so the tests need no Serial collection.
/// <code>
///   library A (the reader's):  a1 "Aster" (Ama Writer)   a2 "Birch" (Ama Writer)   a3 "Cedar" (Bo Writer)
///                              a4 "Dogwood" (Bo Writer) a5 "Fir" (Gil Writer)                               - folders of two archives
///   library B (not granted):   b1 "Dahlia" (Ama Writer)  b2 "Elm" (no value)
/// </code>
/// </summary>
[Trait("Category", "ServiceDb")]
public sealed class RecommendationIndexStampTests
{
    private sealed record Kit(MangaPixerWebApplicationFactory Factory, FacetQueryTestSupport S, long LibA, long LibB, long ReaderId,
        Dictionary<string, long> Nodes) : IAsyncDisposable
    {
        public RecommendationIndexCache Indexes => Factory.Services.GetRequiredService<RecommendationIndexCache>();

        public async Task<FacetRebuildResult> RebuildAsync(long libraryId, bool force = true)
        {
            using var scope = Factory.Services.CreateScope();
            return await scope.ServiceProvider.GetRequiredService<FacetIndexService>().RebuildLibraryAsync(libraryId, default, force);
        }

        public async Task<RecommendationsDto> SimilarAsync(string nodeId)
        {
            using var scope = Factory.Services.CreateScope();
            return (await scope.ServiceProvider.GetRequiredService<RecommendationService>().SimilarAsync(ReaderId, false, nodeId, 12))!;
        }

        public async Task<string> StampAsync() => await S.WithDbAsync(db => Indexes.StampAsync(db, FacetViewerScope.Of([LibA]),
            Factory.Services.GetRequiredService<IFacetIndexGeneration>().Current, default));

        public Task DeclareAsync(string node, string creator) => S.WithDbAsync(async db =>
        {
            var id = Nodes[node];
            var library = await db.CatalogNodes.Where(n => n.Id == id).Select(n => n.LibraryId).FirstAsync();
            db.DeclaredFacts.Add(new DeclaredFactEntity
            {
                LibraryId = library,
                NodeId = id,
                Key = DeclaredFactKeys.Creator,
                Value = creator,
                Role = "writer",
                CreatedAt = DateTimeOffset.UtcNow,
                UpdatedAt = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync();
        });

        public ValueTask DisposeAsync() => Factory.DisposeAsync();
    }

    private static async Task<Kit> CreateAsync()
    {
        var factory = MangaPixerWebApplicationFactory.WithoutBackgroundServices();
        var admin = await factory.LoginAsAdminWithChangedPasswordAsync();
        var s = new FacetQueryTestSupport(factory);
        var libA = await s.LibraryAsync("rsA", "Stamp Lib A");
        var libB = await s.LibraryAsync("rsB", "Stamp Lib B");
        var nodes = new Dictionary<string, long>();
        foreach (var (lib, id, name) in new[] { (libA, "a1", "Aster"), (libA, "a2", "Birch"), (libA, "a3", "Cedar"), (libA, "a4", "Dogwood"), (libA, "a5", "Fir"), (libB, "b1", "Dahlia"), (libB, "b2", "Elm") })
        {
            var folder = await s.NodeAsync(lib, null, "rs" + id, name);
            await s.NodeAsync(lib, folder, "rs" + id + "v1", name + " v01.cbz", folder: false);
            await s.NodeAsync(lib, folder, "rs" + id + "v2", name + " v02.cbz", folder: false);
            nodes[id] = folder;
        }
        var reader = await AccessTestUsers.ReaderAsync(factory, admin, "rsreader", [libA]);
        var kit = new Kit(factory, s, libA, libB, reader.UserId, nodes);
        await kit.DeclareAsync("a1", "Ama Writer");
        await kit.DeclareAsync("a2", "Ama Writer");
        await kit.DeclareAsync("a3", "Bo Writer");
        await kit.DeclareAsync("a4", "Bo Writer");
        await kit.DeclareAsync("a5", "Gil Writer");
        await kit.DeclareAsync("b1", "Ama Writer");
        Assert.Equal(FacetRebuildOutcome.Rebuilt, (await kit.RebuildAsync(libA)).Outcome);
        Assert.Equal(FacetRebuildOutcome.Rebuilt, (await kit.RebuildAsync(libB)).Outcome);
        return kit;
    }

    private static List<string> Ids(RecommendationsDto dto) => dto.Items.Select(i => i.Node.Id).ToList();

    [Fact]
    public async Task AWriteToAnotherLibrary_KeepsTheScopesIndex_EvenWhenItsOwnSweepRunsAgain()
    {
        await using var kit = await CreateAsync();
        var first = await kit.SimilarAsync("rsa1");
        Assert.Equal(["rsa2"], Ids(first)); // the same writer; the others share nothing
        var builds = kit.Indexes.Builds;
        var stamp = await kit.StampAsync();

        // Library B: a new creator on Elm (new tag rows, a new creator - the creator tables every library's inputs key reads), then the
        // builder's sweep over A too (A's inputs key moved with the creator tables, so A is rebuilt - and writes no tag row).
        await kit.DeclareAsync("b2", "Cyd Writer");
        Assert.Equal(FacetRebuildOutcome.Rebuilt, (await kit.RebuildAsync(kit.LibB, force: false)).Outcome);
        await kit.RebuildAsync(kit.LibA, force: false);
        // ...and a scan of B (its catalog revision).
        await kit.S.WithDbAsync(db => db.Libraries.Where(l => l.Id == kit.LibB)
            .ExecuteUpdateAsync(u => u.SetProperty(l => l.CatalogRevision, l => l.CatalogRevision + 1)));

        Assert.Equal(stamp, await kit.StampAsync());
        var again = await kit.SimilarAsync("rsa1");
        Assert.Equal(builds, kit.Indexes.Builds);
        Assert.Equivalent(first, again, strict: true);
    }

    [Fact]
    public async Task ATagWriteInTheScope_RebuildsTheIndex_AndTheNextAnswerShowsIt()
    {
        await using var kit = await CreateAsync();
        Assert.Equal(["rsa2"], Ids(await kit.SimilarAsync("rsa1")));
        var builds = kit.Indexes.Builds;

        await kit.DeclareAsync("a3", "Ama Writer");
        await kit.RebuildAsync(kit.LibA, force: false);

        var answer = await kit.SimilarAsync("rsa1");
        Assert.Equal(builds + 1, kit.Indexes.Builds);
        Assert.Contains("rsa3", Ids(answer));
        Assert.Equal("Same author: Ama Writer", answer.Items.Single(i => i.Node.Id == "rsa3").Reason.Display);
    }

    [Fact]
    public async Task ATombstone_ADeletedTag_AnOrphanRecordsDelete_AndAnInPlaceChange_InTheScope_EachRebuildTheIndex()
    {
        await using var kit = await CreateAsync();
        // Dogwood's linked record (a web work at its folder, as a link makes it).
        var record = await kit.S.RecordAsync("9100", "Dogwood");
        var recordWork = await kit.S.WorkAsync("rec:" + record, "Dogwood", record);
        var tag = await kit.S.ValueAsync(FacetBucket.Tags, "harbor", "Harbor");
        await kit.S.EntryAsync(recordWork, kit.Nodes["a4"], kit.LibA, tag.Id);
        kit.S.Bump();
        await kit.SimilarAsync("rsa1");

        async Task AssertRebuiltAsync(string what, Func<Task> write)
        {
            var builds = kit.Indexes.Builds;
            var stamp = await kit.StampAsync();
            await write();
            Assert.NotEqual(stamp, await kit.StampAsync());
            await kit.SimilarAsync("rsa1");
            Assert.True(builds + 1 == kit.Indexes.Builds, $"{what}: expected one rebuild");
        }

        // An unlinked record is deleted as an orphan: its work and tag rows go with it by cascade - no index write, no generation bump.
        await AssertRebuiltAsync("orphan record deleted", () => kit.S.WithDbAsync(db =>
            db.MetadataRecords.Where(r => r.Id == record).ExecuteDeleteAsync()));
        // A scan tombstones a folder, then raises the library's catalog revision (as LibraryScanCoordinator does).
        await AssertRebuiltAsync("tombstone", () => kit.S.WithDbAsync(async db =>
        {
            await db.CatalogNodes.Where(n => n.Id == kit.Nodes["a3"])
                .ExecuteUpdateAsync(u => u.SetProperty(n => n.Availability, (int)CatalogNodeAvailability.Tombstoned));
            await db.Libraries.Where(l => l.Id == kit.LibA)
                .ExecuteUpdateAsync(u => u.SetProperty(l => l.CatalogRevision, l => l.CatalogRevision + 1));
        }));
        // An admin removes a declared creator: the builder deletes its tag row.
        await AssertRebuiltAsync("deleted tag", async () =>
        {
            await kit.S.WithDbAsync(db => db.DeclaredFacts.Where(f => f.NodeId == kit.Nodes["a2"]).ExecuteDeleteAsync());
            await kit.RebuildAsync(kit.LibA, force: false);
        });
        // The index writer re-points a tag row to another work in place (same count, same max id).
        await AssertRebuiltAsync("in-place work change", () => kit.S.WithDbAsync(async db =>
        {
            var other = new FacetWorkEntity { WorkKey = "node:moved", Kind = (int)FacetWorkKind.Node, Title = "Moved", SortKey = "moved", UpdatedAt = DateTimeOffset.UtcNow };
            db.FacetWorks.Add(other);
            await db.SaveChangesAsync();
            var entry = await db.FacetEntries.Where(e => e.LibraryId == kit.LibA).OrderBy(e => e.Id).FirstAsync();
            entry.WorkId = other.Id;
            await db.SaveChangesAsync();
            kit.S.Bump(); // the writer's bump after its committed batch
        }));
        // The library's name (the locations' order).
        await AssertRebuiltAsync("library name", () => kit.S.WithDbAsync(db => db.Libraries.Where(l => l.Id == kit.LibA)
            .ExecuteUpdateAsync(u => u.SetProperty(l => l.DisplayName, "Stamp Lib A renamed"))));
    }

    [Fact]
    public async Task TheStamp_FollowsTheScopesLinkedRecords_NotOtherLibrariesRecords()
    {
        await using var kit = await CreateAsync();
        var recordA = await kit.S.RecordAsync("9101", "Aster");
        var recordB = await kit.S.RecordAsync("9102", "Dahlia");
        var workA = await kit.S.WorkAsync("rec:" + recordA, "Aster", recordA);
        var workB = await kit.S.WorkAsync("rec:" + recordB, "Dahlia", recordB);
        var tag = await kit.S.ValueAsync(FacetBucket.Tags, "harbor", "Harbor");
        await kit.S.EntryAsync(workA, kit.Nodes["a1"], kit.LibA, tag.Id);
        await kit.S.EntryAsync(workB, kit.Nodes["b1"], kit.LibB, tag.Id);
        var stamp = await kit.StampAsync();

        Task ScoreAsync(long record, double score) => kit.S.WithDbAsync(db => db.MetadataRecords.Where(r => r.Id == record)
            .ExecuteUpdateAsync(u => u.SetProperty(r => r.CommunityScore, score).SetProperty(r => r.CommunityScoreAt, DateTimeOffset.UtcNow)));
        await ScoreAsync(recordB, 8.5);
        Assert.Equal(stamp, await kit.StampAsync());
        await ScoreAsync(recordA, 8.5);
        Assert.NotEqual(stamp, await kit.StampAsync());
        stamp = await kit.StampAsync();
        await kit.S.WithDbAsync(db => db.MetadataRecords.Where(r => r.Id == recordA)
            .ExecuteUpdateAsync(u => u.SetProperty(r => r.RelationsJson, """[{"externalId":"9102","relation":"sequel"}]""")));
        Assert.NotEqual(stamp, await kit.StampAsync());

        // Two works of the scope swap their linked records in place: the same records, scores and fetch times - only the links moved.
        var recordA2 = await kit.S.RecordAsync("9103", "Birch");
        var workA2 = await kit.S.WorkAsync("rec:" + recordA2, "Birch", recordA2);
        await kit.S.EntryAsync(workA2, kit.Nodes["a2"], kit.LibA, tag.Id);
        await kit.S.WithDbAsync(db => db.MetadataRecords.Where(r => r.Id == recordA2)
            .ExecuteUpdateAsync(u => u.SetProperty(r => r.CommunityScore, 8.5).SetProperty(r => r.RelationsJson,
                """[{"externalId":"9102","relation":"sequel"}]""")));
        stamp = await kit.StampAsync();
        await kit.S.WithDbAsync(async db =>
        {
            await db.FacetWorks.Where(w => w.Id == workA).ExecuteUpdateAsync(u => u.SetProperty(w => w.RecordId, recordA2));
            await db.FacetWorks.Where(w => w.Id == workA2).ExecuteUpdateAsync(u => u.SetProperty(w => w.RecordId, recordA));
        });
        Assert.NotEqual(stamp, await kit.StampAsync());
    }
}
