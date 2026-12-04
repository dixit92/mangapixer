namespace com.lifepixer.mangapixer.Server.Features.Recommendations;

using System.Diagnostics;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using com.lifepixer.mangapixer.Core.Metadata;
using com.lifepixer.mangapixer.Server.Features.Metadata;
using com.lifepixer.mangapixer.Server.Features.Metadata.Facets;
using com.lifepixer.mangapixer.Server.Hosting;
using com.lifepixer.mangapixer.Server.Logging;
using com.lifepixer.mangapixer.Server.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

/// <summary>
/// Loads and caches the <see cref="RecommendationIndex"/> of a viewer scope (1.53.0 lane C; singleton). One entry per scope hash - no user
/// id, no user signal: two viewers share an entry only when they see exactly the same libraries, and the index holds nothing but those
/// libraries' tag rows. Access is resolved per request BEFORE the cache (the caller passes the viewer's <see cref="FacetViewerScope"/>).
/// <para>
/// 1.55.0 (lane R, owner decision 2026-12-02 "content stamp only"): an entry is valid while the CONTENT STAMP of its scope is unchanged
/// (<see cref="StampAsync"/>: counts, maxima and a checksum of the scope's own tag rows, catalog revisions and linked records), no longer
/// while the in-process tag index generation is - so a write to ANOTHER library keeps the index, and only a change of the scope's own rows
/// (or <see cref="TimeToLive"/>) pays the rebuild. No background rebuild. Written only through <see cref="SharedMemoryCache.SetSized"/>.
/// </para>
/// </summary>
public sealed class RecommendationIndexCache
{
    /// <summary>
    /// How long an index stays: 30 minutes - the content stamp already retires it at the next change of its scope, so the time only bounds
    /// memory (and anything the stamp does not cover), and a rebuild is the costly step (about 0.1 s for a live-size library).
    /// </summary>
    public static readonly TimeSpan TimeToLive = TimeSpan.FromMinutes(30);

    private readonly IMemoryCache _cache;
    private readonly ILogger<RecommendationIndexCache> _logger;
    private long _builds;

    public RecommendationIndexCache(IMemoryCache cache, ILogger<RecommendationIndexCache> logger)
    {
        _cache = cache;
        _logger = logger;
    }

    /// <summary>How many indexes this instance built (tests and the benchmark: "no rebuild" is "the count did not move").</summary>
    public long Builds => Interlocked.Read(ref _builds);

    private sealed record Key(string ScopeHash);

    private sealed record Entry(string Stamp, RecommendationIndex Index);

    /// <summary>
    /// The index of <paramref name="scope"/> as of <paramref name="stamp"/> (<see cref="StampAsync"/>, read by the caller BEFORE it loads
    /// the index, so an index built while a write commits is stored under the older stamp and never served after it).
    /// </summary>
    public async Task<RecommendationIndex> GetAsync(MangaPixerDbContext db, FacetViewerScope scope, string stamp, CancellationToken ct)
    {
        if (scope.IsEmpty)
            return RecommendationIndex.Empty;
        var key = new Key(scope.Hash);
        if (_cache.TryGetValue(key, out Entry? cached) && cached is not null)
        {
            if (string.Equals(cached.Stamp, stamp, StringComparison.Ordinal))
                return cached.Index;
            _logger.LogDebug(LogEvents.Recommendations.IndexRetired,
                "Recommendation index of {Libraries} libraries retired: the scope's content stamp changed", scope.Shown.Count);
        }

        var started = Stopwatch.GetTimestamp();
        var index = await LoadAsync(db, scope, ct);
        Interlocked.Increment(ref _builds);
        _cache.SetSized(key, new Entry(stamp, index), TimeToLive, SharedMemoryCache.Kib(index.EstimatedBytes));
        _logger.LogDebug(LogEvents.Recommendations.IndexBuilt,
            "Recommendation index built: {Works} works, {Values} values, {Entries} entries, in {ElapsedMs} ms",
            index.WorkCount, index.ValueIds.Length, index.EntryCount, (long)Stopwatch.GetElapsedTime(started).TotalMilliseconds);
        return index;
    }

    private sealed record EntriesKey(string ScopeHash);

    private sealed record EntriesStamp(long Generation, string Stamp);

    /// <summary>
    /// The content stamp of a scope (1.55.0): everything <see cref="LoadAsync"/> reads that a write of the scope can change, as aggregates
    /// only - no rows loaded, no migration (the schema has no change column; these are what it supports):
    /// <list type="number">
    /// <item>The scope's <c>facet_entries</c>: count, max id and a checksum of (id, work, value). Ids are AUTOINCREMENT, never reused, so
    /// every insert raises the max and every delete lowers the count; the checksum (each row's id times its work and value, summed) moves
    /// when the index writer re-points an entry to another work in place. This one pass over the tag rows is the stamp's cost (about 14 ms
    /// at live size), so it is read again only after the tag index generation moved - the index writer bumps it after every committed
    /// write, anywhere - and otherwise reused from the last read for the same generation (<paramref name="generation"/>, read by the caller
    /// before anything else). A write to another library therefore costs one such read per scope, and keeps the index.</item>
    /// <item>The scope's libraries: id, <c>CatalogRevision</c> (a scan or a move raises it after writing tombstones, names and sort keys;
    /// a removed archive is tombstoned first, so the trash purging it changes nothing the index shows) and display name (the locations'
    /// order). Read every time (well under a millisecond).</item>
    /// <item>The linked records of the scope's works: count, latest fetch, relations' total length, community scores (each weighted by
    /// its record id, so two scores swapping do not cancel) and a checksum of the (work, record) links - a work re-linked in place to a
    /// record the scope already holds moves it; their found MangaDex companions: count, record ids and scores - written without a generation bump (a refresh, a score pass, an orphan record's
    /// delete cascading to its work), so read every time (about 2 ms).</item>
    /// </list>
    /// Writes to libraries outside the scope move none of these. A checksum, not a proof: a collision needs two in-place changes whose
    /// products cancel modulo a prime - the 30-minute lifetime bounds even that.
    /// </summary>
    public async Task<string> StampAsync(MangaPixerDbContext db, FacetViewerScope scope, long generation, CancellationToken ct)
    {
        if (scope.IsEmpty)
            return string.Empty;
        var queries = StampQueries(scope);
        var key = new EntriesKey(scope.Hash);
        string entries;
        if (_cache.TryGetValue(key, out EntriesStamp? known) && known is not null && known.Generation == generation)
        {
            entries = known.Stamp;
        }
        else
        {
            entries = string.Join("\n", await QuerySql.ReadAsync(db, queries[0], null, StampRow, ct));
            _cache.SetSized(key, new EntriesStamp(generation, entries), TimeToLive, 1);
        }
        var parts = new List<string> { entries };
        foreach (var sql in queries.Skip(1))
            parts.AddRange(await QuerySql.ReadAsync(db, sql, null, StampRow, ct));
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(string.Join("\n", parts))));
    }

    private static string StampRow(System.Data.Common.DbDataReader r) =>
        string.Join("|", Enumerable.Range(0, r.FieldCount).Select(i => Convert.ToString(r.GetValue(i), CultureInfo.InvariantCulture)));

    /// <summary>
    /// The stamp's three queries (ids rendered as integer literals): the tag rows, the libraries, the linked records. The tag rows'
    /// aggregate reads the covering index of the per-viewer count (value, library, work + the row id) in one pass - <c>+LibraryId</c> keeps
    /// SQLite off the library index, whose row lookups cost more.
    /// </summary>
    internal static IReadOnlyList<string> StampQueries(FacetViewerScope scope)
    {
        var shown = scope.SqlList;
        var found = $"{(int)CompanionState.Auto},{(int)CompanionState.Confirmed}";
        return
        [
            $"""
            SELECT COUNT(*), IFNULL(MAX(Id), 0), IFNULL(SUM((Id % 1000003 + 1) * ((WorkId * 31 + ValueId) % 1000003 + 1)), 0)
            FROM facet_entries WHERE +LibraryId IN ({shown})
            """,
            $"""
            SELECT Id, CatalogRevision, DisplayName FROM libraries WHERE Id IN ({shown}) ORDER BY Id
            """,
            $"""
            WITH pairs(WorkId, RecordId) AS (
                SELECT w.Id, w.RecordId FROM facet_works w
                WHERE w.RecordId IS NOT NULL AND EXISTS (SELECT 1 FROM facet_entries e WHERE e.WorkId = w.Id AND e.LibraryId IN ({shown}))
            ),
            linked(Id) AS (SELECT DISTINCT RecordId FROM pairs)
            SELECT COUNT(*), IFNULL(MAX(r.FetchedAt), ''), TOTAL(LENGTH(r.RelationsJson)), COUNT(r.CommunityScore),
              TOTAL(r.CommunityScore * (r.Id % 1000003 + 1)),
              (SELECT COUNT(*) || ':' || TOTAL((WorkId % 1000003 + 1) * (RecordId % 1000003 + 1)) FROM pairs),
              (SELECT COUNT(*) || ':' || TOTAL(c.CompanionRecordId) || ':' || TOTAL(md.CommunityScore * (md.Id % 1000003 + 1))
               FROM metadata_companions c LEFT JOIN metadata_records md ON md.Id = c.CompanionRecordId
               WHERE c.RecordId IN (SELECT Id FROM linked) AND c.Provider = 'mangadex' AND c.State IN ({found}))
            FROM metadata_records r WHERE r.Id IN (SELECT Id FROM linked)
            """,
        ];
    }

    /// <summary>Reads the scope's tag rows and builds the index (a handful of queries; ids rendered as integer literals, never user text).</summary>
    internal static async Task<RecommendationIndex> LoadAsync(MangaPixerDbContext db, FacetViewerScope scope, CancellationToken ct)
    {
        var shown = scope.SqlList;
        // The scope's entries without joins (one pass over facet_entries), then the value buckets and the tombstoned nodes of the scope as
        // two small lookups: an entry at a tombstoned location shows nothing (as everywhere in the tag query).
        var raw = await QuerySql.ReadAsync(db, $"""
            SELECT WorkId, LocationNodeId, LibraryId, ValueId FROM facet_entries WHERE LibraryId IN ({shown})
            """, null, r => (WorkId: r.GetInt64(0), LocationNodeId: r.GetInt64(1), LibraryId: r.GetInt64(2), ValueId: r.GetInt64(3)), ct);
        var buckets = new Dictionary<long, int>();
        foreach (var v in await QuerySql.ReadAsync(db, "SELECT Id, Bucket FROM facet_values", null, r => (Id: r.GetInt64(0), Bucket: r.GetInt32(1)), ct))
            buckets[v.Id] = v.Bucket;
        var tombstoned = (await QuerySql.ReadAsync(db, $"""
            SELECT Id FROM catalog_nodes WHERE Availability = {QuerySql.Tombstoned} AND LibraryId IN ({shown})
            """, null, r => r.GetInt64(0), ct)).ToHashSet();
        var entries = new List<RecommendationIndex.EntryRow>(raw.Count);
        foreach (var e in raw)
        {
            if (!tombstoned.Contains(e.LocationNodeId) && buckets.TryGetValue(e.ValueId, out var bucket))
                entries.Add(new RecommendationIndex.EntryRow(e.WorkId, e.LocationNodeId, e.LibraryId, e.ValueId, bucket));
        }

        // Each location's sort position (library name, then the node's sort key): one primary-key read per chunk of location nodes.
        var libraryNames = await db.Libraries.AsNoTracking().Where(l => scope.Shown.Contains(l.Id))
            .ToDictionaryAsync(l => l.Id, l => l.DisplayName, ct);
        var sortKeys = new Dictionary<long, string>();
        foreach (var chunk in entries.Select(e => e.LocationNodeId).Distinct().Chunk(QuerySql.Chunk))
        {
            var rows = await QuerySql.ReadAsync(db, $"SELECT Id, SortKey FROM catalog_nodes WHERE Id IN ({QuerySql.List(chunk)})",
                null, r => (Id: r.GetInt64(0), SortKey: r.GetString(1)), ct);
            foreach (var row in rows)
                sortKeys[row.Id] = row.SortKey;
        }
        var locations = entries.Select(e => (e.WorkId, e.LocationNodeId, e.LibraryId)).Distinct()
            .Select(l => new RecommendationIndex.LocationRow(l.WorkId, l.LocationNodeId, l.LibraryId,
                libraryNames.GetValueOrDefault(l.LibraryId) ?? string.Empty, sortKeys.GetValueOrDefault(l.LocationNodeId) ?? string.Empty))
            .ToList();

        // The linked records of the scope's works, with their stored relations (the first reader of RelationsJson): each relation names a
        // record of the same provider by its external id, mapped to this server's record id when it is stored here.
        // 1.54.0: with each record's community score and its found MangaDex companion's (the quality prior and the cold-start row).
        var found = $"{(int)CompanionState.Auto},{(int)CompanionState.Confirmed}";
        var linked = await QuerySql.ReadAsync(db, $"""
            SELECT w.Id, r.Id, r.Provider, r.RelationsJson, r.CommunityScore,
              (SELECT md.CommunityScore FROM metadata_companions c JOIN metadata_records md ON md.Id = c.CompanionRecordId
               WHERE c.RecordId = r.Id AND c.Provider = 'mangadex' AND c.State IN ({found}) AND md.Provider = 'mangadex'
               ORDER BY md.Id LIMIT 1)
            FROM facet_works w
            JOIN metadata_records r ON r.Id = w.RecordId
            WHERE w.RecordId IS NOT NULL
            AND EXISTS (SELECT 1 FROM facet_entries e WHERE e.WorkId = w.Id AND e.LibraryId IN ({shown}))
            """, null, r => (WorkId: r.GetInt64(0), RecordId: r.GetInt64(1), Provider: r.GetString(2), Relations: r.IsDBNull(3) ? null : r.GetString(3),
                Own: r.IsDBNull(4) ? (double?)null : r.GetDouble(4), Companion: r.IsDBNull(5) ? (double?)null : r.GetDouble(5)), ct);

        var related = linked
            .Select(l => (l.WorkId, l.RecordId, l.Provider, Items: MetadataJson.ReadList<MetadataJson.RelatedRecord>(l.Relations),
                Score: CommunityScoreOf(l.Provider, l.Own, l.Companion)))
            .ToList();
        var wanted = related.SelectMany(l => l.Items.Select(i => i.ExternalId)).Where(id => !string.IsNullOrEmpty(id)).ToHashSet(StringComparer.Ordinal);
        var recordByExternal = new Dictionary<(string Provider, string ExternalId), long>();
        if (wanted.Count > 0)
        {
            var all = await db.MetadataRecords.AsNoTracking()
                .Select(r => new { r.Id, r.Provider, r.ExternalId })
                .ToListAsync(ct);
            foreach (var r in all.Where(r => wanted.Contains(r.ExternalId)).OrderBy(r => r.Id))
                recordByExternal.TryAdd((r.Provider, r.ExternalId), r.Id);
        }
        var records = related.Select(l => new RecommendationIndex.RecordRow(l.WorkId, l.RecordId,
            l.Items
                .Where(i => !string.IsNullOrEmpty(i.ExternalId) && recordByExternal.ContainsKey((l.Provider, i.ExternalId)))
                .Select(i => (recordByExternal[(l.Provider, i.ExternalId)], string.IsNullOrWhiteSpace(i.Relation) ? "related" : i.Relation))
                .ToList(),
            l.Score?.Score, l.Score?.Source));

        return RecommendationIndex.Build(entries, locations, records);
    }

    /// <summary>
    /// 1.54.0: the community score a work's recommendation uses - MangaUpdates' (its own record), else MangaDex's (a series linked to
    /// MangaDex, or the MangaUpdates record's MangaDex companion). Never MyAnimeList's (its licence limits the purpose, 2(a)).
    /// </summary>
    internal static (double Score, string Source)? CommunityScoreOf(string provider, double? own, double? companion) =>
        provider == MetadataProviderAllowlist.MangaUpdates && own is { } mu ? (mu, "MangaUpdates")
        : provider == MetadataProviderAllowlist.MangaDex && own is { } md ? (md, "MangaDex")
        : companion is { } c ? (c, "MangaDex")
        : null;
}
