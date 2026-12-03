/**
 * API DTO types matching the .NET contracts in MangaPixer.Core/Api/ApiDtos.cs.
 * These are schema-derived HttpClient types, not auto-generated.
 * No source paths or private fields are present in these types.
 */

export type SortDirection = 'Ascending' | 'Descending';

export interface PageCursor {
  cursor: string | null;
  pageSize: number;
  direction: SortDirection;
}

export interface PageResponse<T> {
  items: T[];
  totalCount: number;
  nextCursor: string | null;
  hasMore: boolean;
  /**
   * Backward (upward) keyset cursor (1.11.0): pass as the browse `before` param to
   * fetch the page immediately BEFORE this window's first item. Null when this window
   * starts at the listing's true first item, or for sorts without backward paging (only
   * the name sort supports it). Optional on the client so older fixtures keep compiling.
   */
  prevCursor?: string | null;
  /**
   * Whether a page exists BEFORE this window's first item (1.11.0). Pairs with
   * `prevCursor`; true means the client may scroll up and prepend the previous page.
   * Optional/defaulted false so older fixtures keep compiling.
   */
  hasPrevious?: boolean;
  /**
   * The folder's next-to-read descendant archive (1.7.0), surfaced as a pinned
   * "Continue" row above the sorted list. Browse only; null when the browsed
   * folder has no unread descendant archive. Optional on the client so existing
   * PageResponse fixtures keep compiling (the server always sends it); rendered
   * by `ContinueRowComponent`, which hides itself when absent/null.
   */
  nextUnread?: CatalogNodeDto | null;
  /**
   * The sort the server actually used when it differs from the requested one (1.31.0): 'name' when a browse with
   * `preferVolumes` (the home "New chapters" tap) opened a linked series' Volumes view. Null otherwise. Optional (additive).
   */
  effectiveSort?: string | null;
  /**
   * 1.44.0 (the Completion filter): how many child folders of the browsed level are linked series, before any filter. The Filter
   * menu's Completion section shows only when this is above 0. Folder-list browse only; null elsewhere. Optional (additive).
   */
  linkedSeries?: number | null;
  /** 1.44.0: while the Completion filter applies, how many linked series of the level have each answer; null otherwise. */
  completionCounts?: BrowseCompletionCountsDto | null;
  /**
   * 1.51.0 (lane F): the Favorites list grouped by library (`group=library`) - each listed library in the list's order with its entry count
   * (the section headers). Null for every other listing. Optional (additive).
   */
  favoriteGroups?: FavoriteLibraryGroupDto[] | null;
}

/** 1.44.0: the linked series of a browse level per Completion answer (the Completion tab's answers). */
export interface BrowseCompletionCountsDto {
  haveItAll: number;
  finishedMissing: number;
  upToDate: number;
  missingSome: number;
  cantTell: number;
}

/** 'VolumeStack' (1.29.0): a virtual volume stack of the Volumes view - a browse entry only, never a stored node. */
export type CatalogNodeKind = 'Folder' | 'Archive' | 'VolumeStack';

export type CatalogNodeAvailability =
  | 'Available'
  | 'Preparing'
  | 'Unsupported'
  | 'Corrupt'
  | 'Unavailable'
  | 'Tombstoned';

export interface CatalogNodeDto {
  id: string;
  parentId: string;
  libraryId: string;
  kind: CatalogNodeKind;
  displayName: string;
  availability: CatalogNodeAvailability;
  coverUrl: string | null;
  childFolderCount: number | null;
  childArchiveCount: number | null;
  pageCount: number | null;
  readingState: ReadingState | null;
  lastReadPage: number | null;
  /** This folder's own global reader-mode override (1.2.0), or null if none. */
  readerDefault: ReaderMode | null;
  /** Whether the current user marked this item read (1.2.0 sticky flag). Archives only. */
  isRead: boolean;
  /**
   * Whether the current user has starred this node as a favorite (1.21.0). Applies to
   * folders and archives alike. Populated by browse, search, node lookup, and the
   * favorites list; optional so responses predating the field read as not-favorited.
   */
  isFavorite?: boolean;
  /**
   * 1.52.0 (ratings): the current user's own rating of this node, 1-10, shown as 5 stars with halves (score / 2). Absent when not
   * rated. Per user and private. Filled by browse, search, node lookup and the favorites list (a stack: its folder's rating).
   */
  myRating?: number | null;
  /**
   * 1.53.0 (shared ratings): the server average of this node - the mean of every sharing user's rating (1-10; stars = average / 2) and
   * how many ratings it holds. Only on the single-node lookup (`GET nodes/{id}`); absent while the admin switch is off or when no
   * shared rating exists.
   */
  serverRating?: ServerRatingDto | null;
  /**
   * 1.50.0 (archive context line): the name of the folder an ARCHIVE belongs to - its nearest ancestor that is not a plain
   * Volumes / Chapters / Extras kind folder - so a found `Vol. 012` says which series it is. Name only, never a path. Null for
   * folders and archives in a library root; filled on search results, Continue reading and Favorites, not in browse.
   */
  contextName?: string | null;
  /**
   * Derived read rollup over a folder's readable descendant archives (1.6.0).
   * Browse only, folders only; null for archives, empty folders, and search results.
   */
  readRollup: FolderReadRollup | null;
  /**
   * Whether the node ITSELF has series information (1.24.0): its own web link, its own
   * ComicInfo.xml, or ComicInfo on the archives inside a folder. Inherited links and
   * "Don't match" do not count; always false while "Show series information" is off.
   * Drives the card (i). Optional so older fixtures keep compiling.
   */
  hasSeriesInfo?: boolean;
  /**
   * Favorites stacking (1.27.0): set only on a `GET /favorites` item that stands for a
   * STACK - this folder holds this many (>= 2) of the user's starred archives as direct
   * children. The item is the folder; `isFavorite` is the folder's own star. Null or
   * absent everywhere else.
   */
  favoriteStackCount?: number | null;
  /** 1.29.0: set only on a browse entry of kind 'VolumeStack' (the Volumes view of a series). */
  volumeStack?: VolumeStackSummaryDto | null;
  /**
   * 1.37.0 (tankoubon stacks): set only on a browse entry of kind 'VolumeStack' that stands for stories collected in one volume (two or
   * more archives of a folder that is neither a series nor a collection, linked to the same record); `volumeStack` is null on it.
   */
  collectionStack?: CollectionStackSummaryDto | null;
  /** 1.29.0: where coverUrl comes from (the cover layer); null/absent = the file cover. */
  coverSource?: CardCoverSource | null;
  /** 1.30.0 (reach): on a chapter archive, the volume key of a volume FILE of the same series that already holds it ("Also in Volume 10"). */
  alsoInVolume?: string | null;
  /**
   * 1.43.0: the trackers (`mal`, `mangaupdates`) this series syncs to, set when the card is read on EVERY one of them by their
   * last-seen numbers - an archive / a Volumes-view volume by its own numbers, a series FOLDER when every archive of the series the
   * viewer can open is (display only). Left out when not read on all of them / not tracked.
   */
  trackerRead?: string[] | null;
}

export interface BreadcrumbEntry {
  id: string;
  displayName: string;
}

export interface BreadcrumbsDto {
  nodeId: string;
  trail: BreadcrumbEntry[];
}

/** One bucket of a level's jump index: one contiguous run of the listing (1.41.0). */
export interface JumpIndexBucketDto {
  label: string;
  count: number;
  firstCursor: string | null;
  /** 1.41.0: id of the bucket's first row in display order (the row its cursor lands on); drives the scroll-spy by position. */
  firstNodeId?: string | null;
  /** 1.41.0: in `numbers` mode the bucket's round range (`50-99`, `7`); null for letters and the Other / Folders / Files chips. */
  range?: string | null;
  /**
   * 1.49.0: at a level whose folders AND archives both carry their own chips (the smaller kind has 20+ rows, or both kinds list under
   * "Recently added"), which kind the chip belongs to; null elsewhere.
   */
  group?: 'folders' | 'files' | null;
}

/** The jump rail of one listed level - a library root or (1.41.0) a folder, name sort ascending or descending. */
export interface JumpIndexDto {
  libraryId: string;
  buckets: JumpIndexBucketDto[];
  /** 1.41.0: the folder this index covers; null at the library root. */
  parentId?: string | null;
  /** 1.41.0: the name-sort direction the buckets (display order) and cursors are for. */
  direction?: 'asc' | 'desc';
  /**
   * 1.41.0: `letters` (A-Z, #, scripts) or `numbers` (round ranges, a common prefix such as `Ch. ` ignored); 1.49.0: `dates` under the
   * date sorts (Today, This week, This month, This year, then years). A doujin level's letters carry the bracket (`[A` ... `[Z`).
   */
  mode?: JumpIndexMode;
}

export type JumpIndexMode = 'letters' | 'numbers' | 'dates';

/**
 * 1.51.0 (lane F): the Favorites jump rail (`GET favorites/jump-index`) - letters from the favorites' own names, each bucket one contiguous
 * run of the list under the name sort; `firstCursor` is a favorites cursor (`GET favorites?sort=name&cursor=`). Empty while grouped by
 * library.
 */
export interface FavoritesJumpIndexDto {
  buckets: JumpIndexBucketDto[];
  direction?: 'asc' | 'desc';
  mode?: JumpIndexMode;
}

/** 1.51.0 (lane F): one library section of the Favorites list grouped by library - the header's name and count. */
export interface FavoriteLibraryGroupDto {
  libraryId: string;
  name: string;
  count: number;
}

export interface SearchResultsDto {
  query: string;
  items: CatalogNodeDto[];
  totalCount: number;
  nextCursor: string | null;
  hasMore: boolean;
  /** Series found through a linked series' alternative titles; first page only (1.26.0). */
  seriesMatches?: SeriesMatchDto[] | null;
  /** 1.45.0 tag view: the filters (`f=` chips, typed fields in `q`) as the server understood them; absent on a plain search. */
  filters?: SearchFilterDto[];
  /** 1.45.0 tag view: with a filter the results are WORK cards (`items` is empty, `totalCount` counts works); absent on a plain search. */
  works?: FacetWorkDto[];
  /** 1.49.0 plain search: how many of `totalCount` are folders / archives (the counts line "N folders, M archives"). */
  folderCount?: number | null;
  archiveCount?: number | null;
  /** 1.49.0 plain search: how many of `totalCount` are close (typo-tolerant) matches, listed after every exact hit. */
  closeMatchCount?: number | null;
  /** 1.49.0 plain search ("+N inside"): per folder on this page (node id), the archives found only through its name. */
  insideCounts?: Record<string, number> | null;

  /**
   * 1.49.0 tag view (lane T): "Refine" - the tags of ALL the results per bucket, each chip's `count` = how many of the results carry it
   * (only what the viewer may see); values already filtered on are left out. First page of a tag view only.
   */
  refine?: FacetBucketDto[];
}

// ---- 1.49.0 quick results (lane O): GET /api/v1/search/suggest ----

/** Quick results while typing: about five per group, or - when the text ends in a typed field - that field's values in `field`. */
export interface SearchSuggestDto {
  query: string;
  series: SuggestItemDto[];
  folders: SuggestItemDto[];
  archives: SuggestItemDto[];
  creators: SuggestItemDto[];
  tags: SuggestItemDto[];
  field?: SuggestFieldDto | null;
}

/**
 * One quick result. A node (`series` / `folder` / `archive`) opens by `nodeKind` + `libraryId` + `id`; a value (`creator` / `tag` / `genre`)
 * opens the tag view with `filter` (the ready `f` value) and says how many works carry it in `count`.
 */
export interface SuggestItemDto {
  kind: string;
  id: string;
  label: string;
  detail?: string | null;
  libraryId?: string | null;
  nodeKind?: string | null;
  /** 1.50.0: an archive's context line - the folder it belongs to (nearest ancestor that is not a Volumes / Chapters kind folder); null otherwise. */
  contextName?: string | null;
  filter?: string | null;
  count?: number | null;
}

/** The values of the typed field the text ends in; choosing one replaces the text from `start` with its `insert`. */
export interface SuggestFieldDto {
  name: string;
  prefix: string;
  start: number;
  items: SuggestValueDto[];
}

export interface SuggestValueDto {
  label: string;
  insert: string;
  count?: number | null;
}

// ---- 1.45.0 tag buckets (lane Q): Info panel tags and the tag view ----

/**
 * Info panel buckets, in the owner's display order. URL / typed token: creator, series, magazine, publisher, year, genre, type, about, custom,
 * tag (1.49.0: Tags - MangaUpdates categories + ComicInfo Tags).
 */
export type FacetBucket = 'Creators' | 'Series' | 'Magazine' | 'Publisher' | 'Year' | 'Genres' | 'Type' | 'About' | 'Custom' | 'Tags';

/** A creator's roles on a chip: comma-separated flag names ('Writer', 'Artist', 'Writer, Artist' = Story & art, 'None'). */
export type FacetRoles = string;

export type InfoPanelMode = 'None' | 'Work' | 'Container';

export interface FacetChipDto {
  /** The value's public id (`fv_...`). */
  id: string;
  display: string;
  /** Works the viewer may see that carry the value - only when 2 or more (count-of-1 rule). */
  count?: number | null;
  /** Container only: works below this node that carry it ("12 here"). */
  here?: number | null;
  roles: FacetRoles;
  conflict: boolean;
  /** One `f` query parameter value for the search (`creator:fv_...`). */
  filter: string;
  /** 1.47.0: creator chips only - the live creator (`cr_...`) the chip names, for the admin creator routes. */
  creatorId?: string | null;
}

export interface FacetBucketDto {
  bucket: FacetBucket;
  chips: FacetChipDto[];
  /** Further values beyond `chips` (container: top 12 per bucket; 1.49.0 a single work's Tags: top 8; search Refine: top 12). */
  more: number;
}

/**
 * 1.47.0 "+N more": a page of one bucket (`GET /api/v1/nodes/{nodeId}/info/buckets/{bucket}`, `GET /api/v1/libraries/{libraryId}/info/buckets/{bucket}`),
 * in the panel's order with the viewer's counts; the panel's chips are its first page.
 */
export interface FacetBucketPageDto {
  bucket: FacetBucket;
  chips: FacetChipDto[];
  offset: number;
  total: number;
  /** The next page's offset; absent at the end of the bucket. */
  nextOffset?: number | null;
}

export interface FacetLocationDto {
  nodeId: string;
  libraryId: string;
  libraryName: string;
  /** From the library's top-level folder down to the location node itself (display names only). */
  trail: BreadcrumbEntry[];
}

export interface FacetWorkSummaryDto {
  title: string;
  locationCount: number;
  locations: FacetLocationDto[];
}

/** `GET /api/v1/nodes/{nodeId}/info` and `GET /api/v1/libraries/{libraryId}/info`. */
export interface InfoPanelDto {
  nodeId: string;
  mode: InfoPanelMode;
  buckets: FacetBucketDto[];
  worksBelow?: number | null;
  work?: FacetWorkSummaryDto | null;
}

/** A work card of the tag view. */
export interface FacetWorkDto {
  title: string;
  /** The first visible location as a normal card (cover, read state) - what the card opens. */
  node: CatalogNodeDto;
  coverUrl?: string | null;
  locationCount: number;
  /** At most 5 visible locations; the first is `node`. */
  locations: FacetLocationDto[];
}

export type SearchFilterSource = 'Chip' | 'Typed';

/** A filter as the server understood it. Not matched = unknown or not visible to the viewer (answered alike). */
export interface SearchFilterDto {
  bucket: FacetBucket;
  source: SearchFilterSource;
  id?: string;
  text?: string;
  display?: string;
  matched: boolean;
  valueIds: string[];
  redirectedFrom?: string;
  /** 1.49.0: an exclusion (`f=-genre:fv_...`, typed `-genre:horror`) - the works carry none of `valueIds`. Absent = false. */
  negated?: boolean;
}

export interface SeriesMatchDto {
  node: CatalogNodeDto;
  matchedTitle: string;
}

export type ReadingState = 'Unread' | 'InProgress' | 'Completed';

/**
 * Derived, display-only read state of a folder rolled up over its descendant
 * archives (1.6.0). Rendered by `FolderRollupBadgeComponent`.
 */
export type FolderReadRollup = 'Unread' | 'Reading' | 'Read';

export interface ReadingProgressDto {
  itemId: string;
  pageIndex: number;
  contentVersion: number;
  updatedAt: string;
  state: ReadingState;
  /** Server revision for optimistic concurrency; sent back as If-Match on PUT. */
  revision: number;
  isStale: boolean;
  /**
   * The page the reader should OPEN at (1.9.0), computed server-side and
   * non-destructively from the read-mark, saved position vs page count, and the
   * user's `alwaysOpenReadFromStart` preference. Unread/Reading items resume
   * (equals `pageIndex`); a read item finished on the last page, or opted into
   * start-from-first, opens at 0. Optional for older servers/fixtures — fall back
   * to `pageIndex` when absent.
   */
  openPageIndex?: number;
}

export interface UpdateProgressRequest {
  pageIndex: number;
  expectedContentVersion: number;
  /** Client-generated unique id for idempotent updates (D32). */
  mutationId: string;
  /** Manifest entry key of the current page. */
  entryKey?: string;
  /** Normalized 0–1 scroll anchor (webtoon mode). */
  normalizedAnchor?: number;
}

export interface ProgressUpdateResult {
  revision: number;
  alreadyApplied: boolean;
}

export type ReaderMode = 'PagedLtr' | 'PagedRtl' | 'DoubleSpread' | 'VerticalWebtoon';

export interface UserPreferencesDto {
  defaultReaderMode: ReaderMode;
  preferDoubleSpread: boolean;
  reducedMotion: boolean;
  preferredBackground: string | null;
  /**
   * When true, archives the user has marked read reopen from the first page (1.9.0);
   * when false (default) read titles resume where they left off, except ones finished
   * on the last page which always start from page 1. Optional for older servers.
   */
  alwaysOpenReadFromStart?: boolean;
  /**
   * Base theme (1.40.0): one of THEME_BASES ("dark" until the user chooses). Read-only on PUT /reading/preferences (the server
   * ignores it there); written through PUT /reading/preferences/appearance. Optional so older fixtures keep compiling.
   */
  theme?: string;
  /** Accent (1.40.0): one of THEME_ACCENTS ("violet" until the user chooses). Read-only here, like `theme`. */
  accent?: string;
}

/**
 * Body of PUT /reading/preferences/appearance (1.40.0). A missing / null field keeps the stored value; an unknown value is a 400.
 */
export interface AppearancePreferencesDto {
  theme?: string | null;
  accent?: string | null;
}

export interface ContinueReadingEntry {
  itemId: string;
  /** Opaque public ID of the item's library. Enables sidebar grouping. */
  libraryId: string;
  /** Display name of the item's library. */
  libraryName: string;
  displayName: string;
  pageIndex: number;
  contentVersion: number;
  updatedAt: string;
  /** The caller has starred this archive - the Home card's star (1.28.0). Optional for older servers. */
  isFavorite?: boolean;
  /**
   * The card shows the (i) and the hover summary (1.28.0), by the series-info anchor rule:
   * the nearest web link on the archive or an ancestor folder, or its own ComicInfo.
   * Optional for older servers.
   */
  hasSeriesInfo?: boolean;
  /**
   * The card's cover URL from the cover layer (1.29.0): versioned, layered (an admin choice or an automatic crop / web
   * cover when one applies), else the file cover. Optional for older servers (the client then builds the file cover URL).
   */
  coverUrl?: string | null;
  /** 1.50.0: the folder the archive belongs to (nearest ancestor that is not a Volumes / Chapters kind folder), shown muted under the title; null in a library root. */
  contextName?: string | null;
}

/**
 * The current user's Private library designations (1.4.0). Libraries in this
 * list are hidden from listing/discovery surfaces (continue-reading, search,
 * browse-root, library list) while Incognito mode is active. Direct reader
 * URLs remain accessible regardless. Library IDs are opaque public IDs.
 */
export interface PrivateLibrariesDto {
  libraryIds: string[];
}

/** Request to replace the current user's Private library set (replacement semantics). */
export interface SetPrivateLibrariesRequest {
  libraryIds: string[];
}

export interface LibraryDto {
  id: string;
  name: string;
  isScanning: boolean;
  itemCount: number | null;
  lastScanCompleted: string | null;
  /** Global default reader mode for the library (1.2.0), or null to inherit. */
  defaultReaderMode: ReaderMode | null;
  /** Admin-picked icon name (1.22.0), or null for the client-derived default. */
  icon: string | null;
  /**
   * Effective automatic scan schedule (1.23.0): one of `LIBRARY_SCAN_SCHEDULES`.
   * Admin library responses only; absent/null from the catalog listing.
   */
  scanSchedule?: LibraryScanSchedule | null;
  /**
   * Approximate next automatic scan (1.23.0); a past time means due at the next
   * scheduler pass. Null when off / scheduler disabled; admin responses only.
   */
  nextScheduledScanAt?: string | null;
  /** Server-local hour (0-23) of a Daily / Weekly scan (1.32.0); null = any time. Admin responses only. */
  scanHour?: number | null;
  /** Weekday of a Weekly scan with an hour (0 = Sunday ... 6); null = Sunday. Admin responses only. */
  scanWeekday?: number | null;
  /** Who started the last completed scan (1.37.0). Only in responses to an admin; null when unknown. */
  lastScanStartedBy?: ScanStarterDto | null;
}

/**
 * Who started a scan (1.37.0): the schedule, an admin (their user name) or an API token (its name). `name` is null for the schedule,
 * or when that account or token has since been removed. Never a token value.
 */
export interface ScanStarterDto {
  kind: 'schedule' | 'admin' | 'token';
  name?: string | null;
}

/** Request to set a library's icon (1.22.0). Null clears back to the default. */
export interface SetLibraryIconRequest {
  icon: string | null;
}

/** Automatic scan schedule presets (1.23.0), mirroring `LibraryScanSchedules` on the server. */
export const LIBRARY_SCAN_SCHEDULES = ['off', '1h', '6h', '1d', '7d'] as const;
export type LibraryScanSchedule = (typeof LIBRARY_SCAN_SCHEDULES)[number];

/** Request to set a library's automatic scan schedule (1.23.0). Null clears back to the daily default. */
export interface SetLibraryScanScheduleRequest {
  scanSchedule: LibraryScanSchedule | null;
  /** 1.32.0: the whole schedule - hour (Daily / Weekly only; null = any time) and weekday (Weekly with an hour only). */
  scanHour?: number | null;
  scanWeekday?: number | null;
}

/** Resolved effective default reader mode for an item (1.2.0). */
export interface EffectiveReaderModeDto {
  readerMode: ReaderMode;
}

/** Current user's sticky read-mark state for a single item (1.2.0). */
export interface ReadMarkDto {
  itemId: string;
  isRead: boolean;
}

/** Response when durable thumbnail regeneration is enqueued for a library (1.2.0). */
export interface ThumbnailRegenerateResponse {
  queuedCount: number;
}

/**
 * Known library view modes. As of 1.6.0 the former 'grid' and 'poster' modes are
 * merged into a single 'card' view whose size is a continuous slider (see cardSize);
 * 'list' stays a separate mode. Tolerant: legacy/unknown persisted values ('grid',
 * 'poster') are read as 'card'.
 */
export type LibraryViewMode = 'card' | 'list';
/**
 * Legacy grid density (1.2.0), subsumed by the Card size slider (1.6.0). Retained
 * only so the stored preference round-trips unchanged for other/older frontends.
 */
export type LibraryGridDensity = 'comfortable' | 'compact';
/**
 * 1.52.0: `myRating` - the viewer's own rating, highest first, then name; not rated last. 1.53.0: `serverRating` - the server average,
 * highest first, then the higher count, then name; offered only while the admin's shared-ratings switch is on (else browse sorts by name).
 */
export type LibrarySortOrder = 'name' | 'recentlyAdded' | 'recentlyRead' | 'recentlyUpdated' | 'myRating' | 'serverRating';

/**
 * Browse sort direction (1.5.0). Optional/tolerant like the other library-view
 * preference fields: absent or unrecognized means "use the sort-specific
 * default" (name -> asc; recentlyAdded/recentlyRead -> desc), resolved by the
 * server (`CatalogController.ParseDirection`) and mirrored client-side in
 * LibraryBrowseComponent so the UI shows the right toggle state before the
 * first preferences round-trip completes.
 */
export type LibrarySortDirection = 'asc' | 'desc';

/**
 * Browse read-state filter (1.10.0). Restricts the listed archives to the current
 * user's per-item read state; 'all' disables the filter. Semantics match the archive
 * cards / folder rollup: 'read' = a sticky read-mark; 'reading' = an in-progress
 * archive with no mark; 'unread' = neither. Sent as the `readState` browse query
 * param. Not a persisted preference — a transient view control on the toolbar.
 */
export type LibraryReadStateFilter = 'all' | 'reading' | 'read' | 'unread';

/**
 * 1.50.0 (Favorites view): the optional `GET /favorites` parameters - the sort (`favorited` = the default, newest star first; `name`;
 * `recentlyAdded`; `recentlyUpdated`), the Name direction, and the transient filters (read state, kind - a stack counts as archives - and
 * one library). Query parameters only (no schema).
 */
export interface FavoritesQuery {
  /** 1.51.0: `recentlyRead` (the viewer's newest reading activity; never read last by name). */
  sort?: 'favorited' | 'name' | 'recentlyAdded' | 'recentlyUpdated' | 'recentlyRead' | 'myRating';
  direction?: 'asc' | 'desc';
  /** 1.52.0: only the entries the viewer rated (`rated`) or did not rate (`unrated`). */
  rating?: 'all' | 'rated' | 'unrated';
  readState?: LibraryReadStateFilter;
  kind?: 'all' | 'folders' | 'archives';
  libraryId?: string | null;
  /** 1.51.0: list library by library (the picker's order), with `favoriteGroups` on the answer. */
  groupByLibrary?: boolean;
  /** 1.51.0: a page's `prevCursor` - the page just above it (backward paging after a jump). */
  before?: string | null;
}

/** Body of `PUT nodes/{nodeId}/rating` (1.52.0): the current user's score, 1-10 (half a star to five stars). */
export interface SetRatingRequest {
  score: number;
}

/** 1.53.0 (shared ratings): a node's server average - `average` on the 1-10 scale (stars = average / 2) and the rating count. */
export interface ServerRatingDto {
  average?: number;
  count?: number;
}

/** `GET ratings/sharing` (1.53.0): the user's "Share my ratings" choice (on by default) and whether the admin switch is on. */
export interface RatingSharingDto {
  share?: boolean;
  serverEnabled?: boolean;
}

/** Body of `PUT ratings/sharing` (1.53.0). */
export interface SetRatingSharingRequest {
  share?: boolean;
}

/** `GET` / `PUT admin/ratings/sharing` (1.53.0): the server-wide "Shared ratings" switch, off until an admin turns it on. */
export interface AdminRatingSharingDto {
  enabled?: boolean;
}

/** Per-user library browse presentation preferences (1.2.0). Strings for tolerance. */
export interface LibraryViewPreferencesDto {
  viewMode: string;
  density: string;
  sort: string;
  /**
   * Optional (1.8.0): the per-user initial/per-page item count for the browse
   * view's infinite scroll. 0/omitted/unrecognized → the frontend default (50).
   */
  libraryPageSize?: number;
  /** Optional (1.5.0): omitted/unrecognized falls back to the sort-specific default. */
  direction?: string;
  /**
   * Optional (1.6.0): stringified min card column width in px for the merged Card
   * view (e.g. "150"). Omitted/unrecognized → the frontend derives an initial size
   * from the legacy viewMode + density, so pre-1.6.0 stored prefs keep their size.
   */
  cardSize?: string;
  /**
   * Optional (1.12.0 refinement): the per-user "recently added" window, in days,
   * for the home "New chapters" row. 0/omitted → the server default (30). The
   * server clamps stored values to 1-365.
   */
  homeRecentWindowDays?: number;
  homeStacksPerLibrary?: number;
  /**
   * Optional (1.18.0): the per-user list-view column count (1-3) on wide
   * viewports. 0/omitted/unrecognized → the frontend default (2). Stored
   * verbatim, never interpreted server-side, like cardSize.
   */
  listColumns?: number;
  /**
   * Optional (1.21.0): per-user opt-in for the Home "Favorites" row. false/omitted →
   * the row is hidden (default). The star affordances everywhere else are always on.
   */
  showFavoritesHomeRow?: boolean;
  /**
   * Optional (1.53.0): the Home "Recommended for you" row. true (server default) shows it; Settings > Home writes it (1.54.0).
   * (The shared-ratings choice is NOT in this blob - `ratings/sharing`.)
   */
  showRecommendationsHomeRow?: boolean;
  /**
   * Optional (1.21.0): per-user opt-in for favorites prominence in search. false/omitted
   * → favorited results render normally. true → they get a star badge and are boosted to
   * the top of the result list.
   */
  favoritesSearchProminence?: boolean;
  /**
   * Per-user "Series information on hover" (1.27.0). Default true (server-side): on a
   * device with a hovering fine pointer, resting on the cover, title or (i) of an item
   * that shows the (i) opens a read-only series summary popover.
   */
  seriesInfoOnHover?: boolean;
  /**
   * Per-user series view (1.29.0): the Volumes | Folders switch in the series header, remembered for the user.
   * Null/absent = follow the folder / library / global default.
   */
  seriesViewMode?: SeriesViewMode | null;
  /** 1.30.0: the viewer's view of a volume's page ('card' | 'list'); null = follow `viewMode`. */
  stackViewMode?: string | null;
  /**
   * 1.54.0: the user's order of the Home rows (`HomeRowId`s). A GET always carries the full order (the default until the user changes
   * it); on a PUT, null / absent keeps the stored order and a list replaces it (normalized by the server; empty = the default).
   */
  homeRowOrder?: string[] | null;
}

// --- YACReader progress import (1.2.0, admin-only) ---

/** Whether a YACReader library was detected inside a MangaPixer library's root. */
export interface YacReaderDetectDto {
  detected: boolean;
  dbVersion: string | null;
}

/** Request to preview or apply a YACReader progress import. Path is server-detected. */
export interface YacReaderImportRequest {
  libraryId: string;
  targetUserId: string;
  overwrite?: boolean;
  /** Snapshot progress before applying (server default true). */
  snapshot?: boolean;
}

export interface YacReaderImportItemDto {
  itemId: string | null;
  displayName: string | null;
  read: boolean;
  hasBeenOpened: boolean;
  currentPage: number;
  state: string;
  conflict: boolean;
}

export interface YacReaderImportPreviewDto {
  libraryId: string;
  targetUserId: string;
  dbVersion: string | null;
  totalComics: number;
  mapped: number;
  unmapped: number;
  conflicts: number;
  toImport: number;
  items: YacReaderImportItemDto[];
}

export interface YacReaderImportResultDto {
  libraryId: string;
  targetUserId: string;
  dbVersion: string | null;
  totalComics: number;
  mapped: number;
  unmapped: number;
  imported: number;
  skipped: number;
  readMarks: number;
}

/** Result of a bulk folder read-mark operation over descendant archives (1.2.0). */
export interface BulkReadMarkResultDto {
  affected: number;
  total: number;
}

export interface ApiError {
  error: string;
  message: string;
  detail: string | null;
  correlationId: string | null;
}

export interface AuthUserDto {
  id: string;
  username: string;
  role: string;
  isAdmin: boolean;
  /** When true, the account must change its password before using the app. */
  forcePasswordChange?: boolean;
}

export interface CsrfTokenDto {
  token: string;
}

export interface SetupStatusDto {
  setupRequired: boolean;
}

export interface SetupRequest {
  username: string;
  password: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface DirectoryEntryDto {
  name: string;
  path: string;
  hasChildren: boolean;
}

export interface DirectoryListingDto {
  available: boolean;
  root: string | null;
  current: string | null;
  parent: string | null;
  entries: DirectoryEntryDto[];
}

// --- Admin DTOs ---

export interface RegisterLibraryRequest {
  displayName: string;
  rootPath: string;
}

export interface UpdateLibraryRequest {
  displayName: string;
}

export interface ScanTriggeredDto {
  scanRunId: string;
}

/**
 * Response when a scan is triggered for every registered library at once (1.8.0).
 * Libraries already scanning are skipped rather than failing the batch, so
 * startedCount + skippedCount equals the total number of registered libraries.
 * scanRunIds holds the opaque ids of the scans that were actually started.
 */
export interface ScanAllResultDto {
  startedCount: number;
  skippedCount: number;
  scanRunIds: string[];
}

export interface ScanRunDto {
  id: string;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
  nodesObserved: number | null;
  nodesAdded: number | null;
  nodesTombstoned: number | null;
  error: string | null;
}

export interface AdminUserDto {
  id: string;
  username: string;
  isAdmin: boolean;
  isActive: boolean;
  isPendingActivation?: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface CreateUserRequest {
  username: string;
  password?: string;
  isAdmin: boolean;
}

export interface CreateUserResponse {
  user: AdminUserDto;
  activationUrl: string | null;
}

export interface ActivateAccountRequest {
  token: string;
  password: string;
}

export interface UpdateUserRequest {
  isActive?: boolean | null;
  isAdmin?: boolean | null;
}

export interface ResetPasswordResponse {
  temporaryPassword: string;
}

export interface ReissueActivationResponse {
  user: AdminUserDto;
  activationUrl: string;
}

export interface UserGrantsDto {
  userId: string;
  /** Admins access every library regardless of explicit grants. */
  isAdmin: boolean;
  /** Public ids of libraries this user is explicitly granted. */
  libraryIds: string[];
}

// --- Manifest DTOs ---

export interface ManifestPageEntry {
  entryKey: string;
  pageIndex: number;
  mediaType: string;
  width: number;
  height: number;
  animationState: string;
  byteSize: number;
}

export interface ItemManifest {
  itemId: string;
  contentVersion: number;
  manifestVersion: number;
  archiveFormat: string;
  pageCount: number;
  pages: ManifestPageEntry[];
  isSolid: boolean;
  hasAnimatedPages: boolean;
  /**
   * Shared per-archive double-page pairing (1.23.0): sorted forced spread-start page
   * indices. Null/absent when none is saved for this content version (the reader then
   * uses its device cover setting); `[]` is an explicit "no shifts".
   */
  spreadStarts?: number[] | null;
}

/** PUT /items/{itemId}/spread-layout body (1.23.0). */
export interface SetSpreadLayoutRequest {
  /** The manifest content version the pairing was made against (409 stale_content on mismatch). */
  expectedContentVersion: number;
  spreadStarts: number[];
}

/** The saved shared pairing returned by the spread-layout write (1.23.0). */
export interface SpreadLayoutDto {
  itemId: string;
  contentVersion: number;
  spreadStarts: number[];
  updatedAt: string;
}

export type ItemReadinessState =
  | 'Ready' | 'Pending' | 'Failed' | 'Unsupported' | 'Encrypted' | 'Missing';

export interface ItemReadiness {
  itemId: string;
  state: ItemReadinessState;
  contentVersion: number;
  error: string | null;
  lastAttempt: string | null;
  isAnalyzing: boolean;
}

// --- Operations DTOs ---

export type LogLevel = 'Verbose' | 'Debug' | 'Information' | 'Warning' | 'Error' | 'Fatal';

export interface LogCategoryLevelDto {
  name: string;
  level: string;
  inherited: boolean;
}

export interface LogCategoryOverride {
  name: string;
  level: string | null;
}

export interface LogLevelDto {
  level: string;
  categories: LogCategoryLevelDto[];
}

export interface UpdateLogLevelRequest {
  level?: string;
  categories?: LogCategoryOverride[];
}

export interface RotatingBackupStatusDto {
  enabled: boolean;
  intervalHours: number;
  retentionCount: number;
  lastAttemptUtc: string | null;
  lastSuccessUtc: string | null;
  lastFailureUtc: string | null;
  lastBackupFileName: string | null;
  retainedCount: number;
}

/** One on-disk rotating snapshot, exposed for the restore picker (no paths). */
export interface RotatingBackupFileDto {
  fileName: string;
  byteSize: number;
  timestampUtc: string;
}

/** Listing of the on-disk rotating snapshots (newest first). */
export interface RotatingBackupListDto {
  files: RotatingBackupFileDto[];
}

/** Request to restore from a chosen on-disk rotating snapshot. */
export interface RestoreFromBackupRequest {
  fileName: string;
}

/** Response for a staged restore (202 Accepted) — upload or from a snapshot. */
export interface RestoreStageResponseDto {
  preRestoreBackupFileName: string | null;
  message: string | null;
}

// --- Admin audit trail (1.18.0) ---

/**
 * One administrative audit event. Carries action/result verbs, resolved actor
 * user name, numeric ids and a timestamp only — never paths or secrets.
 */
export interface AuditEventDto {
  id: number;
  action: string;
  result: string;
  actorUserId: number | null;
  actorUserName: string | null;
  targetUserId: number | null;
  timestamp: string;
  correlationId: string | null;
}

/** One page of the audit trail (newest first), with total count. */
export interface AuditTrailPageDto {
  items: AuditEventDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

// --- System info ---

/**
 * The server's OS platform, so the admin UI can speak its path idiom. Absent
 * or null on an older server (or an unrecognized OS) — callers must fall back
 * to the container-oriented wording in that case.
 */
export type SystemPlatform = 'windows' | 'linux';

/** Read-only product version info from GET /api/v1/system/info. */
export interface SystemInfoDto {
  version: string;
  platform?: SystemPlatform | null;
}

// --- Home "New chapters" (1.12.0) ---

/**
 * Home "New chapters" response: recently-added archives STACKED by their top-level
 * unit for each library the caller can see, grouped by library, newest activity
 * first, capped per library. Respects Incognito/Private visibility like the other
 * discovery surfaces, and drops libraries the caller hid from home
 * (see HomeLibraryVisibility).
 */
export interface RecentChaptersDto {
  libraries: RecentChaptersLibraryGroup[];
}

/**
 * One library's "New chapters" group: its recently-updated stacks, ordered by
 * latestAddedAt descending, capped to the requested per-library limit. Empty
 * stacks when the library has no recently-added archives.
 */
export interface RecentChaptersLibraryGroup {
  libraryId: string;
  libraryName: string;
  stacks: RecentChapterStack[];
}

/**
 * A single "New chapters" stack: a top-level unit (folder) with recently-added
 * descendant archives, or a loose top-level archive as its own standalone stack.
 * Convention-agnostic - not assumed to be a "series".
 */
export interface RecentChapterStack {
  /** Top-level folder public id, or the archive public id for a loose archive. */
  id: string;
  /** Top-level folder name, or the archive name for a loose archive. */
  displayName: string;
  /** True = folder card (tap -> folder browse sorted recentlyUpdated); false = standalone archive (tap -> reader). */
  isFolder: boolean;
  /** Folder cover (first descendant archive) or the archive's own cover; null when none. */
  coverUrl: string | null;
  /** Newest descendant archive public id (equals id when isFolder is false). */
  latestItemId: string;
  /** Newest descendant archive display name. */
  latestItemName: string;
  /** Stack ordering key: the newest descendant archive's CreatedAt. */
  latestAddedAt: string;
  /** Count of recently-added descendant archives in the stack (>= 1). */
  newCount: number;
  /**
   * Derived read state of the stack's top-level node (1.20.0, additive): the same rollup
   * the `readState` filter uses, so the tag and the filter never disagree. A folder stack
   * rolls up over its whole subtree; a loose archive stack rolls up over just itself.
   */
  readState: 'read' | 'reading' | 'unread';
  /** The caller has starred the stack's node (the folder, or the loose archive) (1.28.0). */
  isFavorite?: boolean;
  /**
   * The card shows the (i) and the hover summary (1.28.0): a folder by the browse rule, a
   * loose archive by the series-info anchor rule.
   */
  hasSeriesInfo?: boolean;
}

/**
 * The current user's Home library-visibility preference (1.12.0). Libraries in
 * this list are hidden from the home "New chapters" surface. Independent of the
 * Private designation and of Incognito mode. Library IDs are opaque public IDs.
 */
export interface HomeLibraryVisibility {
  excludedLibraryIds: string[];
}

/**
 * A saved in-reader bookmark (1.17.0). `ordinal` is the zero-based page index it
 * marks (matches `ManifestPageEntry.pageIndex` / `currentPage`), mirroring
 * `BookmarkEntry` on the server (`ReadingStateService.GetBookmarksAsync`).
 */
export interface BookmarkDto {
  id: string;
  itemId: string;
  ordinal: number;
  normalizedAnchor: number;
  label: string | null;
  createdAt: string;
}

export interface AddBookmarkRequest {
  ordinal: number;
  normalizedAnchor?: number;
  label?: string | null;
}

export interface AddBookmarkResult {
  id: string;
}

/**
 * Update Checker status (1.21.0). Mirrors `UpdateCheckStatusDto` on the server.
 * The checker is OFF by default and is the single sanctioned outbound call:
 * only version strings and a timestamp cross the wire — no instance id or
 * telemetry. `latestVersion` is null when the check is off or has never run.
 */
export interface UpdateCheckStatusDto {
  enabled: boolean;
  currentVersion: string;
  latestVersion: string | null;
  updateAvailable: boolean;
  lastChecked: string | null;
}

/** Request to change the Update Checker opt-in (`UpdateCheckSettingsRequest`). */
export interface UpdateCheckSettingsRequest {
  enabled: boolean;
}

// --- Admin analytics (1.22.0 lane E) ---

/**
 * Instance-wide analytics overview (`AnalyticsOverviewDto`). Counts and a
 * generation timestamp only — on-demand aggregation, no rollup table.
 */
export interface AnalyticsOverviewDto {
  generatedAt: string;

  libraryCount: number;
  totalNodeCount: number;
  archiveNodeCount: number;
  folderNodeCount: number;
  tombstonedNodeCount: number;
  analyzedItemCount: number;
  pendingItemCount: number;
  failedItemCount: number;

  userCount: number;
  activeUserCount: number;
  adminCount: number;
  pendingActivationCount: number;

  readingProgressCount: number;
  completedItemCount: number;
  inProgressItemCount: number;
  bookmarkCount: number;
  favoriteCount: number;
  activeSessionCount: number;
}

/**
 * One row of the per-user analytics table (`AnalyticsUserRowDto`). Counts and
 * timestamps only — never item names or paths. Reading activity in a library
 * the user marked Private is excluded from their own counts (owner decision
 * 2026-09-22, privacy-conservative default).
 */
export interface AnalyticsUserRowDto {
  id: string;
  username: string;
  isAdmin: boolean;
  isActive: boolean;
  isPendingActivation: boolean;
  lastLoginAt: string | null;

  chaptersCompleted: number;
  chaptersInProgress: number;
  bookmarkCount: number;
  favoriteCount: number;
  lastReadingActivityAt: string | null;
}

/**
 * Backup settings (1.22.0). Mirrors `BackupSettingsDto` on the server. Every
 * field carries its source; `configuration`-sourced fields are read-only in the
 * UI. The default location is never sent as a path (`locationKind: 'default'`
 * means "inside the data folder"); `customLocation` is what an admin or
 * operator typed.
 */
export type BackupSettingSource = 'default' | 'settings' | 'configuration';
export type BackupLocationStatus = 'ok' | 'unavailable' | 'invalid' | 'unknown';

export interface BackupSettingsDto {
  enabled: boolean;
  enabledSource: BackupSettingSource;
  intervalHours: number;
  intervalHoursSource: BackupSettingSource;
  retentionCount: number;
  retentionCountSource: BackupSettingSource;
  /** Gzip-compress new rotating backups (1.50.0). Read-only in the UI when its source is `configuration`. */
  compress: boolean;
  compressSource: BackupSettingSource;
  locationKind: 'default' | 'custom';
  locationSource: BackupSettingSource;
  customLocation: string | null;
  locationChangeAllowed: boolean;
  locationStatus: BackupLocationStatus;
  platform: 'linux' | 'windows' | null;
  /** Rotating snapshots in the current location (1.23.0): what a move would take. */
  rotatingSnapshotCount?: number;
  rotatingSnapshotBytes?: number;
}

/**
 * Partial update (`UpdateBackupSettingsRequest`); omitted fields stay unchanged.
 * `currentPassword` is required whenever `location` is present (also for
 * `validateOnly`, the "Test" action).
 */
export interface UpdateBackupSettingsRequest {
  enabled?: boolean;
  intervalHours?: number;
  retentionCount?: number;
  /** Gzip-compress new rotating backups (1.50.0); 409 while server configuration manages it. */
  compress?: boolean;
  location?: { mode: 'default' | 'custom'; customLocation?: string };
  currentPassword?: string;
  validateOnly?: boolean;
  adoptExistingMarker?: boolean;
  /** On a location change, move the existing rotating snapshots too (1.23.0). */
  moveExistingSnapshots?: boolean;
}

/** Result of a backup settings PUT (`BackupSettingsUpdateResultDto`). */
export interface BackupSettingsUpdateResultDto {
  settings: BackupSettingsDto;
  validateOnly: boolean;
  willCreate: boolean;
  locationChanged: boolean;
  /** A background move of the existing snapshots started (1.23.0). */
  snapshotMoveStarted?: boolean;
  warnings: string[];
}

/**
 * Background move of the existing rotating snapshots after a location change
 * (1.23.0, `GET /operations/backups/move`). In memory on the server: `idle`
 * after a restart. File names only, never a folder.
 */
export type BackupSnapshotMoveState = 'idle' | 'running' | 'completed' | 'cancelled';

export interface BackupSnapshotMoveIssueDto {
  fileName: string;
  /** `name_conflict` | `verify_failed` | `copy_failed` | `source_delete_failed` | `cancelled`. */
  code: string;
  /** `previous`: still in the previous location; `both`: in both locations. */
  location: 'previous' | 'both';
}

export interface BackupSnapshotMoveStatusDto {
  state: BackupSnapshotMoveState;
  fromKind: 'default' | 'custom' | null;
  toKind: 'default' | 'custom' | null;
  totalFiles: number;
  filesDone: number;
  totalBytes: number;
  bytesDone: number;
  movedCount: number;
  prunedCount: number;
  startedUtc: string | null;
  finishedUtc: string | null;
  issues: BackupSnapshotMoveIssueDto[];
}

/**
 * 1.22.0 additions to the rotating backup status (interface merge, so the
 * original declaration above stays untouched): the location KIND and health,
 * never the location itself.
 */
export interface RotatingBackupStatusDto {
  locationKind?: 'default' | 'custom';
  locationStatus?: BackupLocationStatus;
  lastFailureCode?: string | null;
}

// --- Series metadata (1.24.0, stage 1) ---------------------------------------------
// Mirrors MangaPixer.Core/Api/MetadataDtos.cs + Core/Metadata/MetadataVocabulary.cs.
// Enums arrive as their C# names (JsonStringEnumConverter).

/**
 * `CollectionAbout` (1.34.0): the folder's own link is "Collection about" a series - shown as context, without numbers.
 * `ArtistFolder` (1.37.0): the folder's own link is "Artist folder" - the works of one artist (its declared creator); no record.
 */
export type SeriesInfoState = 'None' | 'ComicInfo' | 'Web' | 'WebAndComicInfo' | 'Mixed' | 'DontMatch' | 'CollectionAbout' | 'ArtistFolder';
export type MetadataPrecedence = 'WebFirst' | 'ComicInfoFirst';
export type MetadataPrecedenceSource = 'Default' | 'Library' | 'Folder';
/**
 * `CollectionAbout` (1.34.0): a folder of works about the linked series (fan works) - stops inheritance, matching continues below.
 * `ArtistFolder` (1.37.0): a folder of one artist's works - no record, stops inheritance, matching continues below archive by archive.
 */
export type SeriesLinkState = 'Confirmed' | 'Auto' | 'NeedsReview' | 'DontMatch' | 'CollectionAbout' | 'ArtistFolder';
export type MetadataMatchMethod = 'Search' | 'Reference' | 'ComicInfoWebHint' | 'Auto';
export type MetadataOrigin =
  | 'Japan' | 'Korea' | 'ChinaTaiwan' | 'EnglishOriginal' | 'Philippines' | 'Indonesia' | 'Thailand'
  | 'Vietnam' | 'Malaysia' | 'Nordic' | 'French' | 'Spanish' | 'German' | 'Other' | 'Italian' | 'Dutch';
export type MetadataFormat = 'Comic' | 'Novel' | 'Artbook' | 'Doujinshi' | 'Audio';
export type MetadataOriginStatus = 'Unknown' | 'Ongoing' | 'Complete' | 'Hiatus' | 'Cancelled';
export type MetadataFieldSource = 'Web' | 'ComicInfo';

export interface SeriesCreatorDto {
  name: string;
  /** writer, artist, author, penciller, inker, colorist, letterer, coverArtist, editor, translator, other. */
  role: string;
}

export interface SeriesPublisherDto {
  name: string;
  /** original, english, other. */
  kind: string;
}

export interface SeriesInfoItemDto {
  number?: string | null;
  volume?: number | null;
  title?: string | null;
  summary?: string | null;
  year?: number | null;
  month?: number | null;
}

export interface SeriesInfoItemRowDto {
  nodeId: string;
  displayName: string;
  number?: string | null;
  volume?: number | null;
  title?: string | null;
  year?: number | null;
}

export interface SeriesMixedEntryDto {
  name: string;
  count: number;
}

export interface SeriesInfoWebDto {
  provider: string;
  providerName: string;
  siteUrl?: string | null;
  fetchedAt: string;
  /** Poster (lane B2); false/null in stage-1 lane B1. */
  hasImage?: boolean;
  imageUrl?: string | null;
  /** Licence credit shown with the source link, e.g. "Data: Grand Comics Database, CC BY-SA 4.0" (1.32.0). */
  credit?: string | null;
  /** 1.42.0: a series linked to MangaDex whose MangaDex record now links a MangaUpdates series - that series' id ("Switch to MangaUpdates..."). */
  mangaUpdatesId?: string | null;
}

export interface SeriesInfoComicInfoDto {
  itemsWithComicInfo: number;
  itemsTotal: number;
  count?: number | null;
  /** ComicInfo Web URLs on allowlisted hosts only. */
  webLinks?: string[];
}

export interface SeriesLinkInfoDto {
  state: SeriesLinkState;
  /** The node holding the link row. */
  nodeId: string;
  inherited: boolean;
  linkedAt?: string | null;
}

/** GET /nodes/{nodeId}/series-info - one DTO for the overlay and the series page. */
/** A companion source of a linked series (1.41.0): today its MangaDex record, listed under Sources. */
/** 1.54.0: one community score of a series as its source states it (0-10; never converted to stars). */
export interface SeriesCommunityScoreDto {
  /** Provider slug: mangaupdates, mangadex or myanimelist. */
  source: string;
  sourceName: string;
  score: number;
  votes?: number | null;
}

/** 1.54.0: DELETE /admin/metadata/community-scores/myanimelist - how many records held a MyAnimeList score. */
export interface MalScoresDeletedDto {
  records?: number;
}

export interface SeriesInfoCompanionDto {
  provider: string;
  providerName: string;
  siteUrl: string;
}

export interface SeriesInfoDto {
  nodeId: string;
  nodeKind: CatalogNodeKind;
  anchorNodeId: string;
  anchorKind: CatalogNodeKind;
  anchorDisplayName: string;
  libraryId: string;
  state: SeriesInfoState;
  title?: string | null;
  altTitles?: string[];
  description?: string | null;
  creators?: SeriesCreatorDto[];
  genres?: string[];
  origin?: MetadataOrigin | null;
  format?: MetadataFormat | null;
  webtoon?: boolean | null;
  startYear?: number | null;
  originStatus?: MetadataOriginStatus | null;
  originVolumes?: number | null;
  latestChapter?: number | null;
  statusText?: string | null;
  licensedEn?: boolean | null;
  translationComplete?: boolean | null;
  publishers?: SeriesPublisherDto[];
  /** Per-field attribution keyed by camelCase field name. */
  fieldSources?: Partial<Record<string, MetadataFieldSource>>;
  item?: SeriesInfoItemDto | null;
  mixedSeries?: SeriesMixedEntryDto[];
  web?: SeriesInfoWebDto | null;
  companions?: SeriesInfoCompanionDto[];
  /** 1.54.0: MangaUpdates', MangaDex's and MyAnimeList's scores, in that order, each only when stored. */
  communityScores?: SeriesCommunityScoreDto[];
  comicInfo?: SeriesInfoComicInfoDto | null;
  link?: SeriesLinkInfoDto | null;
  precedence: MetadataPrecedence;
  precedenceSource: MetadataPrecedenceSource;
  items?: SeriesInfoItemRowDto[];
  /**
   * 1.53.0 (the 1.52.0 C3 residue): true exactly when `GET nodes/{anchorNodeId}/missing` answers a Missing line (the anchor folder has
   * its own confirmed / automatic link to a stored record) - also while series information is hidden for the library. Ask only when true.
   */
  missingReportPossible?: boolean;
}

export interface MetadataComicInfoStatsDto {
  archivesRead: number;
  archivesTotal: number;
  archivesWithComicInfo: number;
}

export interface MetadataLibrarySettingsDto {
  libraryId: string;
  name: string;
  fetchEnabled: boolean;
  showSeriesInfo: boolean;
  precedence?: MetadataPrecedence | null;
  linkCount: number;
  /** Global switch + automatic consent + this library's Fetch. */
  autoMatchActive?: boolean;
  /** 1.29.0: "Show saved web covers" (on by default) - separate from showSeriesInfo. */
  showWebCovers?: boolean;
  /** 1.29.0: this library's Volumes view override; null = the global default. */
  virtualVolumes?: ViewSwitch | null;
}

/** GET/PUT /admin/metadata/settings (the settings card is lane B2's). */
export interface MetadataSettingsDto {
  showSeriesInfo: boolean;
  fetchEnabled: boolean;
  networkDisabledByConfig: boolean;
  acceptedConsentVersion?: number | null;
  currentConsentVersion: number;
  consentAt?: string | null;
  dailyBudget: number;
  defaultDailyBudget: number;
  budgetUsedToday: number;
  backoffUntil?: string | null;
  lastErrorAt?: string | null;
  lastErrorCode?: string | null;
  comicInfo: MetadataComicInfoStatsDto;
  webRecordCount: number;
  libraries: MetadataLibrarySettingsDto[];
  /** Stage 2: the global Automatic matching switch (one switch; decision 3). */
  autoMatchEnabled?: boolean;
  acceptedAutoConsentVersion?: number | null;
  currentAutoConsentVersion?: number;
  autoConsentAt?: string | null;
  thresholds?: MetadataMatchThresholdsDto | null;
  defaultThresholds?: MetadataMatchThresholdsDto | null;
  thresholdBounds?: MetadataMatchThresholdBoundsDto | null;
  thresholdsAreDefault?: boolean;
  /** 1.28.0: "Compare covers" under Automatic matching (on by default). */
  compareCoversEnabled?: boolean;
  /** True when Metadata:AutoMatch:CompareCovers=false switches it off regardless of the setting. */
  compareCoversDisabledByConfig?: boolean;
  /** 1.42.0: "Search MangaDex when MangaUpdates finds nothing" under Automatic matching (on by default). */
  mangaDexStepEnabled?: boolean;
  /** True when Metadata:AutoMatch:MangaDexFallback=false switches it off regardless of the setting. */
  mangaDexStepDisabledByConfig?: boolean;
  /** 1.29.0: "Preferred language (covers and releases)" (a MangaDex locale code, default "en"). */
  preferredCoverLanguage?: string;
  /** 1.29.0: "Volume covers from the web" (on by default). */
  volumeCoversEnabled?: boolean;
  /** 1.29.0: true when Metadata:AutoMatch:VolumeCovers=false switches it off regardless of the setting. */
  volumeCoversDisabledByConfig?: boolean;
  /** 1.29.0: local front / back spread crop (on by default; no network). */
  spreadCropEnabled?: boolean;
  /** 1.29.0: global default of the Volumes view (on by default). */
  virtualVolumesEnabled?: boolean;
  /** 1.28.0: the approved sites (the provider allowlist), each with whether it is in. */
  providers?: MetadataProviderDto[];
  /** 1.28.0: "Fetch from the web" was on under an older consent - off until an admin accepts again. */
  consentRenewalNeeded?: boolean;
  /** 1.28.0: Automatic matching was on under an older automatic consent. */
  autoConsentRenewalNeeded?: boolean;
}

/** One approved metadata site (1.28.0, the provider allowlist). */
export interface MetadataProviderDto {
  id: string;
  name: string;
  hosts: string[];
  usedFor: string;
  sends: string;
  allowed: boolean;
}

export interface UpdateMetadataSettingsRequest {
  showSeriesInfo?: boolean | null;
  fetchEnabled?: boolean | null;
  acceptedConsentVersion?: number | null;
  dailyBudget?: number | null;
  resetDailyBudget?: boolean;
  /** On requires acceptedAutoConsentVersion = currentAutoConsentVersion and Fetch on. */
  autoMatchEnabled?: boolean | null;
  acceptedAutoConsentVersion?: number | null;
  thresholds?: MetadataMatchThresholdsDto | null;
  resetThresholds?: boolean;
  /** 1.28.0: "Compare covers"; null leaves it unchanged (no consent of its own). */
  compareCoversEnabled?: boolean | null;
  /** 1.42.0: "Search MangaDex when MangaUpdates finds nothing"; null leaves it unchanged. */
  mangaDexStepEnabled?: boolean | null;
  /** 1.28.0: the full set of provider ids to keep off the allowlist ([] = all in); null/absent = unchanged. */
  removedProviders?: string[] | null;
  /** 1.29.0: a MangaDex locale code (en, ja, pt-br, es-la); anything else is invalid_cover_language. */
  preferredCoverLanguage?: string | null;
  /** 1.29.0: "Volume covers from the web"; null leaves it unchanged. */
  volumeCoversEnabled?: boolean | null;
  /** 1.29.0: local spread crop; null leaves it unchanged. */
  spreadCropEnabled?: boolean | null;
  /** 1.29.0: global default of the Volumes view; null leaves it unchanged. */
  virtualVolumesEnabled?: boolean | null;
}

export interface UpdateMetadataLibraryRequest {
  fetchEnabled?: boolean | null;
  showSeriesInfo?: boolean | null;
  /** 1.29.0: "Show saved web covers". */
  showWebCovers?: boolean | null;
  /** 1.29.0: the library's Volumes view override; see resetVirtualVolumes. */
  virtualVolumes?: ViewSwitch | null;
  /** 1.29.0: back to the global default. */
  resetVirtualVolumes?: boolean;
}

export interface SetMetadataPrecedenceRequest {
  precedence?: MetadataPrecedence | null;
}

export interface LinkSeriesRequest {
  provider: string;
  externalId: string;
  matchMethod?: MetadataMatchMethod | null;
  matchScore?: number | null;
}

export interface NodeSeriesLinkDto {
  nodeId: string;
  state: SeriesLinkState;
  provider?: string | null;
  externalId?: string | null;
  recordId?: string | null;
  matchMethod?: MetadataMatchMethod | null;
  updatedAt: string;
}

export interface NodeSeriesLinkChangeDto {
  nodeId: string;
  link?: NodeSeriesLinkDto | null;
  previous?: NodeSeriesLinkDto | null;
}

export interface MetadataPurgeRequest {
  libraryId?: string | null;
}

export interface MetadataPurgeResultDto {
  linksRemoved: number;
  recordsRemoved: number;
}

export interface FolderMetadataPrecedenceDto {
  nodeId: string;
  precedence: MetadataPrecedence;
}

// --- Series metadata identify flow (1.24.0, lane B2; admin-only) ---

export type MatchStrength = 'Weak' | 'Possible' | 'Strong';

export interface IdentifyReferenceDto {
  provider: string;
  externalId: string;
}

export interface IdentifyLocalDto {
  displayName: string;
  itemCount: number;
  comicInfoSeries?: string | null;
  tallStrips?: boolean | null;
  yearHint?: number | null;
  /** Local cover: the archive's own, or the folder's first archive. */
  coverUrl?: string | null;
}

/** GET /admin/metadata/nodes/{id}/identify - no network. */
export interface IdentifyContextDto {
  nodeId: string;
  nodeKind: CatalogNodeKind;
  displayName: string;
  libraryId: string;
  provider: string;
  providerName: string;
  fetchAvailable: boolean;
  unavailableCode?: string | null;
  unavailableMessage?: string | null;
  suggestions?: string[];
  comicInfoHint?: IdentifyReferenceDto | null;
  budgetUsedToday: number;
  dailyBudget: number;
  backoffUntil?: string | null;
  currentLink?: NodeSeriesLinkDto | null;
  local: IdentifyLocalDto;
  /** In (or is) a folder whose Content is "Doujinshi & adult one-shots": the dialog starts with the type filter off. */
  doujinshiContent?: boolean;
  /** The sites Identify can search (1.32.0): MangaUpdates and the Grand Comics Database. */
  sites?: IdentifySiteDto[];
  /** The node's local signs route it to comics: `provider` is then `gcd`. */
  comicsSignalled?: boolean;
}

/** A site Identify can search (1.32.0). */
export interface IdentifySiteDto {
  id: string;
  name: string;
  available: boolean;
  unavailableCode?: string | null;
  /** E.g. the Grand Comics Database's "about 25 requests an hour". */
  note?: string | null;
}

export interface IdentifySearchRequest {
  query: string;
  page?: number;
  /** Leave doujinshi, novels, artbooks and drama CDs out (a fixed provider type filter). */
  hideDoujinshiAndNovels?: boolean;
  /** `mangaupdates` (default) or `gcd` (1.32.0). */
  provider?: string | null;
  /** GCD only: the (YYYY) of the node's own name, to narrow to series that began that year. */
  startYear?: number | null;
}

export interface IdentifyLookupRequest {
  reference: string;
}

export interface IdentifyPreviewRequest {
  provider: string;
  externalId: string;
}

export interface IdentifyCandidateDto {
  externalId: string;
  title: string;
  hitTitle?: string | null;
  providerType?: string | null;
  origin?: MetadataOrigin | null;
  format?: MetadataFormat | null;
  year?: number | null;
  score: number;
  strength: MatchStrength;
  imageToken?: string | null;
  /** The edition's country / language and its issue or book count (1.32.0, GCD). */
  country?: string | null;
  language?: string | null;
  unitCount?: number | null;
  unitKind?: string | null;
}

export interface IdentifySearchResultDto {
  provider: string;
  page: number;
  totalHits: number;
  candidates: IdentifyCandidateDto[];
  budgetUsedToday: number;
  dailyBudget: number;
}

export interface IdentifyWarningDto {
  code: string;
  message: string;
}

export interface IdentifyPreviewDto {
  provider: string;
  providerName: string;
  externalId: string;
  title: string;
  altTitles?: string[];
  description?: string | null;
  providerType?: string | null;
  origin?: MetadataOrigin | null;
  format?: MetadataFormat | null;
  webtoon?: boolean | null;
  startYear?: number | null;
  originStatus?: MetadataOriginStatus | null;
  originVolumes?: number | null;
  latestChapter?: number | null;
  creators?: SeriesCreatorDto[];
  genres?: string[];
  siteUrl?: string | null;
  imageToken?: string | null;
  score: number;
  strength: MatchStrength;
  fetchedAt: string;
  local: IdentifyLocalDto;
  warnings?: IdentifyWarningDto[];
  /** The edition's country / language and publishers (1.32.0, GCD). */
  country?: string | null;
  language?: string | null;
  publishers?: string[];
  /** Licence credit, e.g. "Data: Grand Comics Database, CC BY-SA 4.0" (1.32.0). */
  credit?: string | null;
  /** 1.42.0: a MangaDex record whose own link names a MangaUpdates series - that series' id ("Preview on MangaUpdates"). */
  mangaUpdatesId?: string | null;
}

export interface MetadataRefreshResultDto {
  state: string;
  fetchedAt: string;
  imageUpdated: boolean;
}

// --- Series metadata stage 2: auto-match, review, flags (lane B contract) ---------
// Mirrors MangaPixer.Core/Api/MetadataAutoMatchDtos.cs + Core/Metadata/AutoMatch/AutoMatchContracts.cs.

export type WorkClass =
  | 'Excluded' | 'Series' | 'SeriesWithUnits' | 'OneShot' | 'CollectionLeaf' | 'ArtistCollection'
  | 'FranchiseContainer' | 'CollectionContainer' | 'Wrapper' | 'Mixed' | 'UnitSub' | 'Ambiguous';
export type MatchLevel = 'None' | 'Folder' | 'Archive' | 'ReviewOnly';
export type MetadataReviewTab =
  | 'NeedsReview' | 'AutoLinked' | 'Unmatched' | 'Flags' | 'DontMatch' | 'Confirmed' | 'MissingFolders' | 'Collections';
export type MetadataFolderContent = 'Auto' | 'DoujinshiAndAdultOneShots' | 'NotDoujinshi';
export type MetadataMatchRunTrigger = 'Scan' | 'Bulk' | 'Retry' | 'Rerun' | 'Recheck';
export type MetadataMatchRunStatus = 'Running' | 'Completed' | 'Cancelled';
export type MetadataReviewBulkAction = 'AcceptTop' | 'DontMatch' | 'RerunMatching' | 'Confirm' | 'Unlink' | 'Later' | 'ClearLater'
  | 'AcceptCollection' | 'MarkArtistFolder';
export type MetadataFlagReason = 'WrongSeries' | 'WrongDetails' | 'NotOneSeries' | 'Other';
export type MetadataFlagState = 'Open' | 'Relinked' | 'Unlinked' | 'DontMatch' | 'Dismissed';

export interface MetadataMatchThresholdsDto {
  /** 0.85-0.99, default 0.92. */
  autoTitle: number;
  /** 0.05-0.30, default 0.10. */
  margin: number;
  /** 0.40-0.90, default 0.60; below autoTitle. */
  reviewFloor: number;
}

export interface MetadataMatchThresholdBoundsDto {
  autoTitleMin: number;
  autoTitleMax: number;
  marginMin: number;
  marginMax: number;
  reviewFloorMin: number;
  reviewFloorMax: number;
}

/** GET /admin/metadata/review/summary?library= */
/** 1.33.0: a group of waiting works a review row belongs to; `key` is the list's `author` / `folder` filter value. */
/** 1.34.0: the series a waiting folder looks like a collection about (one of its stored candidates). */
export interface MetadataReviewCollectionHintDto {
  rank: number;
  provider: string;
  externalId: string;
  title: string;
}

/** 1.34.0: marks a folder "Collection about" a series record (fetched first when not stored). */
export interface SetCollectionAboutRequest {
  provider: string;
  externalId: string;
  matchMethod?: MetadataMatchMethod | null;
  /** Also set the folder's Content to "Doujinshi & adult one-shots" (default true on the server). */
  setDoujinContent?: boolean;
}

export interface MetadataReviewAcceptCollectionRequest {
  rank: number;
}

/** 1.37.0: marks a folder an artist's folder; both optional (default: the folder's name, role `author` = "Story & art"). */
export interface SetArtistFolderRequest {
  name?: string | null;
  role?: string | null;
  /** 1.45.0: `mangaupdates` when the admin picked an author from an author search (stored as a reference; nothing is sent). */
  provider?: string | null;
  /** 1.45.0: the picked MangaUpdates author id. */
  externalId?: string | null;
}

/** 1.37.0: what marking a folder an artist's folder did. */
export interface ArtistFolderResultDto {
  change: NodeSeriesLinkChangeDto;
  /** The artist as declared on the folder. */
  artist: DeclaredCreatorDto;
  /** The artist was added to the folder's own declared creators (false: already declared there). */
  creatorAdded?: boolean;
  /** Works at and below the folder queued for automatic matching now (0 while automatic matching is off). */
  queued?: number;
  /** 1.45.0: the declared artist's reference (`mangaupdates:<author id>`) when the admin picked an author. */
  authorRef?: string | null;
}

/** 1.45.0: an author search by name - the text the admin confirms is the only thing sent (page 1, 10 per page). */
export interface AuthorSearchRequest {
  text?: string | null;
}

/** 1.45.0: one author an author search found - only offered, nothing is stored or marked until the admin picks it. */
export interface AuthorSearchCandidateDto {
  provider: string;
  externalId: string;
  /** The author's main name on MangaUpdates. */
  name: string;
  /** The other name the search matched, when it is not the main name. */
  hitName?: string | null;
  totalSeries?: number | null;
  genres?: string[];
  /** The author's page on MangaUpdates. */
  siteUrl?: string | null;
}

export interface AuthorSearchResultDto {
  candidates: AuthorSearchCandidateDto[];
  total: number;
}

// --- Match folders by name (1.38.0): stored data only ---

export type FolderMatchKind = 'Artists' | 'Collections';
export type FolderMatchStatus = 'Proposed' | 'Ambiguous' | 'NoMatch' | 'Decided' | 'NotAFolder' | 'NotFound';

export interface FolderMatchPreviewRequest {
  kind: FolderMatchKind;
  /** 1-200 selected nodes. */
  nodeIds: string[];
}

export interface FolderMatchArtistDto {
  /** The name the folder would declare (the MangaUpdates main name). */
  name: string;
  /** `author` ("Story & art") or `artist`. */
  role: string;
  /** The artist's name that equals the folder's name. */
  matchedName: string;
  provider: string;
  recordCount: number;
  /** 1.45.0: the MangaUpdates author id when it is the only stored one for the declared name (passed back in the apply item). */
  authorId?: string | null;
}

export interface FolderMatchRecordDto {
  provider: string;
  externalId: string;
  title: string;
  matchedTitle: string;
  year?: number | null;
  providerType?: string | null;
  /** Linked as a series (Confirmed / Auto) somewhere on this server. */
  linkedAsSeries?: boolean;
}

export interface FolderMatchRowDto {
  nodeId: string;
  displayName: string;
  status: FolderMatchStatus;
  currentState?: SeriesLinkState | null;
  artists?: FolderMatchArtistDto[];
  records?: FolderMatchRecordDto[];
  /** Collections without a local match: the exact text "Search the web for the rest" would send. */
  searchText?: string | null;
}

export interface FolderMatchPreviewDto {
  kind: FolderMatchKind;
  rows: FolderMatchRowDto[];
  compared: number;
}

export interface FolderMatchApplyItem {
  nodeId: string;
  name?: string | null;
  role?: string | null;
  provider?: string | null;
  externalId?: string | null;
  /** Artists (1.47.0): the id is from a local match of the preview (audit `local_author_match`), not an author search pick. */
  localMatch?: boolean;
}

export interface FolderMatchApplyRequest {
  kind: FolderMatchKind;
  items: FolderMatchApplyItem[];
  setDoujinContent?: boolean;
}

export interface FolderMatchApplyItemResultDto {
  nodeId: string;
  /** `ok` or an error code. */
  code: string;
  queued?: number;
}

export interface FolderMatchApplyResultDto {
  kind: FolderMatchKind;
  succeeded: number;
  failed: number;
  results: FolderMatchApplyItemResultDto[];
}

/** 1.34.0: what marking a folder "Collection about" did. */
export interface CollectionAboutResultDto {
  change: NodeSeriesLinkChangeDto;
  contentSet?: boolean;
  /** Works at and below the folder queued for automatic matching now (0 while automatic matching is off). */
  queued?: number;
}

export interface MetadataReviewGroupHintDto {
  key: string;
  label: string;
  others: number;
}

/** 1.33.0: an author with at least two works waiting in Needs review (largest first). */
export interface MetadataReviewAuthorDto {
  key: string;
  label: string;
  count: number;
  later?: number;
}

export interface MetadataReviewAuthorsDto {
  items: MetadataReviewAuthorDto[];
}

export interface MetadataReviewSummaryDto {
  needsReview: number;
  /** 1.33.0: Needs review rows set aside ("Later"); part of `needsReview`. */
  later: number;
  autoLinked: number;
  unmatched: number;
  openFlags: number;
  dontMatch: number;
  confirmed: number;
  missingFolders: number;
  pending: number;
  /** 1.31.0: works in review being checked again under the matcher's current rules (part of `pending`). */
  recheckPending: number;
  /** 1.34.0: folders marked "Collection about" a series. */
  collections: number;
  /** 1.37.0: folders marked an artist's folder (listed in the Collections tab too; not part of `collections`). */
  artistFolders: number;
}

export interface MetadataReviewLinkDto {
  state: SeriesLinkState;
  provider?: string | null;
  externalId?: string | null;
  recordId?: string | null;
  title?: string | null;
  matchMethod?: MetadataMatchMethod | null;
  matchScore?: number | null;
  imageUrl?: string | null;
  updatedAt: string;
}

export interface MetadataReviewCandidateDto {
  /** 1-based; the value accept takes. */
  rank: number;
  provider: string;
  externalId: string;
  title: string;
  providerType?: string | null;
  format?: MetadataFormat | null;
  origin?: MetadataOrigin | null;
  year?: number | null;
  volumes?: number | null;
  titleScore: number;
  adjustedScore: number;
  /**
   * close_second, count, year, type, related_pair, one_shot, author, number, review_only; declared_type, not_declared_type, reach,
   * subtitle_family, series_family (1.30.0); cover_differs (1.31.0).
   */
  reasons?: string[];
  /** For GET /admin/metadata/candidates/{token}/image (fetched only when loaded). */
  imageToken?: string | null;
  /**
   * 1.30.0: candidates of one series family (a main story with its spin-offs, side stories, prequels, sequels) share this value -
   * the rank of the family's first candidate. Null when no other candidate of the row is its family.
   */
  familyGroup?: number | null;
  /**
   * 1.30.0: the candidate's role in its family (main_story, spin_off, side_story, prequel, sequel, alternate, alternate_story,
   * adaptation, source, related).
   */
  familyRole?: string | null;
}

export interface MetadataReviewItemDto {
  nodeId: string;
  nodeKind: CatalogNodeKind;
  displayName: string;
  libraryId: string;
  libraryName: string;
  /** Up to 3 ancestor display names below the library root, outermost first. */
  trail?: string[];
  missing?: boolean;
  /** The containing folder, for the row's "open folder" link; null at the library's top level. */
  parentNodeId?: string | null;
  /** Local cover: the archive's own, or a folder's first archive (as browse shows it). */
  coverUrl?: string | null;
  workClass?: WorkClass | null;
  matchLevel?: MatchLevel | null;
  itemCount: number;
  /** Archive group: the other archives (anchor excluded). */
  memberNodeIds?: string[];
  link?: MetadataReviewLinkDto | null;
  candidates?: MetadataReviewCandidateDto[];
  reasons?: string[];
  matchedAt?: string | null;
  nextRetryAt?: string | null;
  runId?: string | null;
  /** 1.31.0: queued to be scored again under the matcher's current rules; the reasons and candidates are the earlier result until then. */
  checkingAgain?: boolean;
  /** 1.33.0 (Needs review): when an admin set the row aside ("Later"); listed after the others until decided or checked again. */
  laterAt?: string | null;
  /** 1.33.0 (Needs review): other waiting works by the same circle / artist (from the works' own names). */
  sameAuthor?: MetadataReviewGroupHintDto | null;
  /** 1.33.0 (Needs review): other waiting works in the same folder (`key` = the folder's node id). */
  sameFolder?: MetadataReviewGroupHintDto | null;
  /** 1.34.0 (Needs review, folders): "Looks like a collection about <Series>" - one of the stored candidates. */
  collection?: MetadataReviewCollectionHintDto | null;
  /** 1.37.0 (Collections tab, an artist folder): the artist it declares (its first own declared creator). */
  artist?: DeclaredCreatorDto | null;
  /** 1.31.0 (folder works): chapter numbers that more than one file of the same folder states. */
  duplicateChapters?: number;
  /** 1.31.0 (folder works): the same for volume numbers. */
  duplicateVolumes?: number;
  openFlagCount: number;
  /** Flags tab only. */
  flags?: MetadataFlagDto[];
}

/** GET /admin/metadata/review?tab=&library=&cursor=&limit= */
export interface MetadataReviewPageDto {
  tab: MetadataReviewTab;
  items: MetadataReviewItemDto[];
  total: number;
  nextCursor?: string | null;
  hasMore?: boolean;
}

export interface MetadataReviewAcceptRequest {
  rank: number;
}

export interface MetadataReviewBulkRequest {
  action: MetadataReviewBulkAction;
  /** Max 200. */
  nodeIds: string[];
}

export interface MetadataReviewBulkItemResultDto {
  nodeId: string;
  /** ok, or an error code. */
  code: string;
}

export interface MetadataReviewBulkResultDto {
  action: MetadataReviewBulkAction;
  succeeded: number;
  failed: number;
  results: MetadataReviewBulkItemResultDto[];
}

export interface MetadataAutoMatchStatusDto {
  enabled: boolean;
  active: boolean;
  /** automatic_off, metadata_disabled, metadata_network_disabled, provider_not_allowed, budget_exhausted, provider_backoff. */
  waitingCode?: string | null;
  waitingUntil?: string | null;
  pending: number;
}

export interface MetadataMatchRunDto {
  runId: string;
  libraryId: string;
  libraryName: string;
  trigger: MetadataMatchRunTrigger;
  status: MetadataMatchRunStatus;
  reviewFirst: boolean;
  startedAt: string;
  completedAt?: string | null;
  candidates: number;
  queued: number;
  processed: number;
  autoLinked: number;
  needsReview: number;
  unmatched: number;
  skipped: number;
  failed: number;
  requestsUsed: number;
  /** Local-only outcome counters. */
  autoChangedByAdmin: number;
  reviewAcceptedTop: number;
  reviewAcceptedOther: number;
  reviewDontMatch: number;
}

/** GET /admin/metadata/runs?library=&cursor=&limit= */
export interface MetadataMatchRunsDto {
  status: MetadataAutoMatchStatusDto;
  items: MetadataMatchRunDto[];
  nextCursor?: string | null;
  hasMore?: boolean;
}

/** GET /admin/metadata/libraries/{id}/match/estimate?retryUnmatched= (no network). */
export interface MetadataMatchEstimateDto {
  libraryId: string;
  candidates: number;
  estimatedRequests: number;
  estimatedDays: number;
  alreadyLinked: number;
  unmatched: number;
  dailyBudget: number;
  budgetUsedToday: number;
  firstRun: boolean;
  automaticAvailable: boolean;
  unavailableCode?: string | null;
}

export interface MetadataMatchLibraryRequest {
  reviewFirst?: boolean;
  retryUnmatched?: boolean;
}

/** POST /nodes/{id}/series-info/flags. Note: plain text, max 500. */
export interface CreateMetadataFlagRequest {
  reason: MetadataFlagReason;
  note?: string | null;
}

export interface MetadataMyFlagDto {
  flagId: string;
  anchorNodeId: string;
  reason: MetadataFlagReason;
  state: MetadataFlagState;
  createdAt: string;
  resolvedAt?: string | null;
}

/** GET /nodes/{id}/series-info/flags/mine */
export interface MetadataMyFlagStateDto {
  canFlag: boolean;
  flag?: MetadataMyFlagDto | null;
}

export interface MetadataFlagDto {
  flagId: string;
  nodeId: string;
  nodeKind: CatalogNodeKind;
  nodeDisplayName: string;
  libraryId: string;
  reason: MetadataFlagReason;
  /** User content: admin-only. */
  note?: string | null;
  state: MetadataFlagState;
  reporterDisplayName: string;
  resolvedByDisplayName?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  provider?: string | null;
  externalId?: string | null;
  currentLink?: MetadataReviewLinkDto | null;
}

/** GET /admin/metadata/flags?state=open|resolved|all&library=&cursor=&limit= */
export interface MetadataFlagPageDto {
  items: MetadataFlagDto[];
  total: number;
  nextCursor?: string | null;
  hasMore?: boolean;
}

export interface ResolveMetadataFlagRequest {
  /** Anything but Open. */
  outcome: MetadataFlagState;
}

export interface MetadataReattachRequest {
  targetNodeId: string;
}

export interface MetadataReattachResultDto {
  nodeId: string;
  targetNodeId: string;
  link: boolean;
  precedence: boolean;
  readerDefault: boolean;
  content: boolean;
  /** 1.28.0: the declared facts moved too (only when the target declared nothing of its own). */
  declared?: boolean;
}

export interface SetFolderMetadataContentRequest {
  content: MetadataFolderContent;
}

/** GET/PUT/DELETE /admin/metadata/folders/{id}/content */
export interface FolderMetadataContentDto {
  nodeId: string;
  content?: MetadataFolderContent | null;
  effective: MetadataFolderContent;
  sourceNodeId?: string | null;
  suggested?: MetadataFolderContent | null;
  /** PUT/DELETE only, when the change allows or excludes doujinshi below the folder. */
  rematch?: MetadataContentRematchDto | null;
}

/** Matching again after a Content change; POST /admin/metadata/folders/{id}/content/rematch returns it too. */
export interface MetadataContentRematchDto {
  affected: number;
  queued: number;
  needsConfirmation?: boolean;
  automaticOff?: boolean;
}

// --- Declared facts (1.28.0) ---

/** Admin-declared type / format of the works below a folder or library. */
export type DeclaredType = 'Manga' | 'Manhwa' | 'Manhua' | 'Webtoon' | 'Comic' | 'GraphicNovel' | 'Novel';

/** Where an effective declared fact comes from: the node itself, an ancestor folder, or the library. */
export type DeclaredFactSource = 'Own' | 'Inherited' | 'Library';

export interface DeclaredCreatorDto {
  name: string;
  /** author, writer or artist; null = no role. */
  role?: string | null;
}

/** PUT /admin/metadata/{folders|libraries}/{id}/declared: replaces the scope's type and creators. */
export interface SetDeclaredFactsRequest {
  type?: DeclaredType | null;
  creators?: DeclaredCreatorDto[] | null;
}

/** 1.39.0: the edition label an admin can declare on a folder (stored as a slug: regular, omnibus, master, deluxe). */
export type DeclaredEdition = 'Regular' | 'Omnibus' | 'Master' | 'Deluxe';

/**
 * 1.39.0: a folder's OWN edition facts - never inherited, never on a library, never matcher input. volumeTotal = "Volumes in this
 * edition" (the volume answers count 1..N); tracking false = "Track completion: off" (no Completion / missing / upgrade answer).
 */
export interface DeclaredEditionDto {
  volumeTotal?: number | null;
  edition?: DeclaredEdition | null;
  tracking?: boolean;
}

/** PUT /admin/metadata/folders/{id}/declared/edition (1.39.0): replaces the folder's edition facts; type and creators stay. */
export interface SetDeclaredEditionRequest {
  volumeTotal?: number | null;
  edition?: DeclaredEdition | null;
  tracking?: boolean;
}

export interface DeclaredFactValuesDto {
  type?: DeclaredType | null;
  creators?: DeclaredCreatorDto[];
  /** 1.39.0: the folder's own edition facts; null when none are set (always for a library). */
  edition?: DeclaredEditionDto | null;
}

export interface EffectiveDeclaredFactsDto {
  type?: DeclaredType | null;
  typeSource?: DeclaredFactSource | null;
  /** Display name of the folder or library that declares the type. */
  typeFrom?: string | null;
  creators?: DeclaredCreatorDto[];
  creatorsSource?: DeclaredFactSource | null;
  creatorsFrom?: string | null;
}

/** GET/PUT/DELETE /admin/metadata/{folders|libraries}/{id}/declared */
export interface DeclaredFactsScopeDto {
  /** The folder, or null for the library scope. */
  nodeId?: string | null;
  libraryId: string;
  displayName: string;
  own: DeclaredFactValuesDto;
  /** What applies from above (parent folders, then the library); empty for a library. */
  inherited: EffectiveDeclaredFactsDto;
}

export interface DeclaredFactsConflictDto {
  providerName: string;
  type?: boolean;
  recordType?: string | null;
  creators?: boolean;
  recordCreators?: string[];
}

/** GET /nodes/{id}/declared-facts (Info panel, series page). */
export interface NodeDeclaredFactsDto {
  nodeId: string;
  effective: EffectiveDeclaredFactsDto;
  conflict?: DeclaredFactsConflictDto | null;
  /** 1.39.0: the edition facts declared on this folder itself (never inherited). */
  edition?: DeclaredEditionDto | null;
}

// --- Missing volumes / chapters report (1.28.0, admin-only; stored data only) ---

export type MissingUnitKind = 'Volume' | 'Chapter';
export type MissingTotalSource = 'English' | 'Origin' | 'LatestChapter' | 'Converted' | 'Released' | 'Declared';
export type MissingConfidence = 'Low' | 'Medium' | 'High';
/** Worst first: Behind, Holes, UpToDate, NoTotal, then no verdict (Mixed, NoUnits). */
export type MissingVerdict = 'Behind' | 'Holes' | 'UpToDate' | 'NoTotal' | 'Mixed' | 'NoUnits' | 'Restarts';

export interface MissingUnitGapDto {
  kind: MissingUnitKind;
  archiveCount: number;
  /** Distinct numbers on disk. */
  unitCount: number;
  lowest: number;
  /** The highest number on disk. */
  have: number;
  available?: number | null;
  source?: MissingTotalSource | null;
  confidence?: MissingConfidence | null;
  behindBy: number;
  /** Holes below `have` (the first 50); `missingCount` has them all. */
  missing: number[];
  missingCount: number;
  /** 1.29.0 RC: the total in the country of origin, context only (never makes a series "behind"). */
  originTotal?: number | null;
}

export interface MissingSeriesDto {
  /** 1.29.0 RC: the preferred language the totals follow ("en", "fr"): "behind" only against what is released in it. */
  language?: string | null;
  nodeId: string;
  displayName: string;
  libraryId: string;
  libraryName: string;
  coverUrl?: string | null;
  provider: string;
  recordTitle: string;
  linkState: SeriesLinkState;
  verdict: MissingVerdict;
  volumes?: MissingUnitGapDto | null;
  chapters?: MissingUnitGapDto | null;
  mixedFolders: number;
  /** An English publisher is listed but no English total is stored (read on the next refresh). */
  englishTotalUnknown: boolean;
  /** 1.28.0: the stored chapters-per-volume source (an AniList entry), or null. */
  conversion?: MissingConversionDto | null;
  statusText?: string | null;
  fetchedAt?: string;
  /** 1.30.0 (reach): trackers, what the folder holds, upgrades and completion (the same engine as the Volumes view). */
  progress?: SeriesProgressDto | null;
  /** 1.31.0: chapter / volume numbers that more than one file of the same folder states, capped; `duplicateCount` is the full count. */
  duplicates?: DuplicateUnitDto[];
  duplicateCount?: number;
}

/** 1.31.0: a chapter or volume number that `files` (two or more) files of one folder state. */
export interface DuplicateUnitDto {
  kind: MissingUnitKind;
  /** As the names state it ("1", "45.5"). */
  number: string;
  files: number;
}

export interface MissingReportSummaryDto {
  series: number;
  behind: number;
  holes: number;
  upToDate: number;
  noTotal: number;
  noVerdict: number;
  /** 1.30.0: series with official volumes held only as chapters (the Official releases tab). */
  upgrades?: number;
  /** 1.39.0: linked series left out because "Track completion" is off for their folder. */
  notTracked?: number;
}

/** GET /admin/metadata/missing?library=&onlyMissing=&cursor=&limit= */
export interface MissingReportPageDto {
  items: MissingSeriesDto[];
  summary: MissingReportSummaryDto;
  total: number;
  nextCursor?: string | null;
}

/** A stored chapters-per-volume source (1.28.0). */
export interface MissingConversionDto {
  provider: string;
  providerName: string;
  externalId: string;
  title: string;
  siteUrl?: string | null;
  volumes?: number | null;
  chapters?: number | null;
  /** Only for a finished entry with both totals. */
  chaptersPerVolume?: number | null;
  fetchedAt?: string;
}

export type MissingConversionOutcome = 'Found' | 'NoCounts' | 'NoMatch';

/** POST /admin/metadata/missing/{nodeId}/conversion */
export interface MissingConversionResultDto {
  outcome: MissingConversionOutcome;
  row: MissingSeriesDto;
}

/** POST /admin/metadata/missing/conversions */
export interface MissingConversionBatchRequest {
  library?: string | null;
}

export interface MissingConversionBatchResultDto {
  looked: number;
  found: number;
  noCounts: number;
  noMatch: number;
  remaining: number;
  stoppedCode?: string | null;
  stoppedMessage?: string | null;
}

// --- Virtual volumes and volume covers (1.29.0 contract; lanes S, C and P fill the endpoints) ---

/** A per-library / per-folder view override. */
export type ViewSwitch = 'Off' | 'On';

/** The per-user series view: the Volumes | Folders switch in the series header. */
export type SeriesViewMode = 'Folders' | 'Volumes';

/** GET/PUT /admin/folders/{nodeId}/view-settings (admin). */
export interface FolderViewSettingsDto {
  nodeId: string;
  /** This folder's Volumes view override; null = inherit the library. */
  virtualVolumes?: ViewSwitch | null;
}

/** PUT /admin/folders/{nodeId}/view-settings: replaces the overrides; a null field inherits again. */
export interface UpdateFolderViewSettingsRequest {
  virtualVolumes?: ViewSwitch | null;
}

/** Where a card's cover comes from. */
export type CardCoverSource = 'File' | 'Crop' | 'WebVolume' | 'WebMain' | 'Poster' | 'Chosen';

/** Exact: file names / ComicInfo, the provider list, or bounded by neighbours. Estimated: shown "~ Volume N". */
export type VolumeStackConfidence = 'Exact' | 'Estimated';

export type VolumeListSource = 'FileNames' | 'MangaDex' | 'AniList' | 'Mixed' | 'Wikipedia';

/** A virtual volume stack as a browse entry (CatalogNodeDto.volumeStack). Unit numbers are strings ("3", "45.5"). */
export interface VolumeStackSummaryDto {
  key: string;
  label: string;
  presentCount: number;
  chapterCount?: number | null;
  missingCount: number;
  extraCount: number;
  hasVolumeArchive: boolean;
  confidence: VolumeStackConfidence;
  firstChapter?: string | null;
  lastChapter?: string | null;
  /** 1.29.0 RC: complete chapters of chapterCount (a split chapter counts once, when all its listed parts are here). */
  chaptersPresent?: number | null;
  /** 1.29.0 RC: a missing volume - a placeholder card (presentCount 0), never opened. */
  missing?: boolean;
  /** 1.30.0: the language code when this volume (no volume file here) is released officially in the preferred language. */
  officialRelease?: string | null;
  /** 1.31.0: chapters of this volume that more than one file states; `presentCount` / `extraCount` count each once. */
  duplicates?: DuplicateUnitDto[];
  /** 1.44.0: the chapter files the volume contents scan found inside this volume's file; left out when none. */
  inVolumeFile?: InVolumeFileDto | null;
}

/** 1.44.0: "Chapters 51-58 are inside the volume file" - the first and last chapter number and how many files. */
export interface InVolumeFileDto {
  from: string;
  to: string;
  count: number;
}

/** GET/PUT /admin/volume-contents (1.44.0): "Find the chapters inside volume files" - the switch and counts only. */
export interface VolumeScanStatusDto {
  enabled: boolean;
  /** Configuration (MangaPixer:VolumeScan:Enabled=false) switches the scan off whatever the switch says. */
  configDisabled: boolean;
  volumesChecked: number;
  volumesWithChapters: number;
  chaptersInside: number;
  /** Folders the current or last sweep still had to check; null before the first sweep. */
  foldersWaiting?: number | null;
  running: boolean;
}

export interface UpdateVolumeScanRequest {
  enabled: boolean;
}

export type VolumeSlotKind = 'Item' | 'Missing';

export interface VolumeSlotDto {
  kind: VolumeSlotKind;
  chapter?: string | null;
  item?: CatalogNodeDto | null;
}

/** GET /nodes/{folderId}/volumes/{key} (lane S). */
export interface VolumeStackDto {
  folderId: string;
  key: string;
  label: string;
  coverUrl?: string | null;
  confidence: VolumeStackConfidence;
  source: VolumeListSource;
  /** 1.32.0: the Wikipedia page the series' volume list was completed from, or null (the source line links it). */
  listCredit?: ListCreditDto | null;
  presentCount: number;
  chapterCount?: number | null;
  /** 1.29.0 RC: complete chapters of chapterCount. */
  chaptersPresent?: number | null;
  /** 1.29.0 RC: a real volume file is the first slot (a fractional volume file, the last slot, is an extra). */
  hasVolumeArchive?: boolean;
  missingCount: number;
  extraCount: number;
  previousKey?: string | null;
  nextKey?: string | null;
  slots: VolumeSlotDto[];
  /** 1.30.0: see `VolumeStackSummaryDto.officialRelease`. */
  officialRelease?: string | null;
  /** 1.31.0: see `VolumeStackSummaryDto.duplicates`; each such chapter has one item slot per file. */
  duplicates?: DuplicateUnitDto[];
  /** 1.44.0: see `VolumeStackSummaryDto.inVolumeFile`. */
  inVolumeFile?: InVolumeFileDto | null;
}

/** A stack of stories collected in one volume as a browse entry (CatalogNodeDto.collectionStack, 1.37.0). No volume / missing counts. */
export interface CollectionStackSummaryDto {
  key: string;
  /** The collected volume's title (the linked record's), else the first story's name. */
  title: string;
  storyCount: number;
}

/** GET /nodes/{folderId}/collection-stacks/{key} (1.37.0): the stories of one stack, in folder order. */
export interface CollectionStackDto {
  folderId: string;
  key: string;
  title: string;
  coverUrl?: string | null;
  storyCount: number;
  items: CatalogNodeDto[];
  previousKey?: string | null;
  nextKey?: string | null;
}

/** GET /nodes/{nodeId}/volume-view (lane S): whether a folder has a Volumes view and whether it is on for the viewer. */
/** Why a linked series folder has no Volumes view (1.45.0, `VolumeViewDto.unavailableReason`). */
export type VolumeViewUnavailableReason = 'NoVolumeList';

export interface VolumeViewDto {
  nodeId: string;
  available: boolean;
  /**
   * 1.45.0: why a folder with its own series link has no Volumes view, when the server can say; null otherwise and while `available`.
   * `NoVolumeList`: the series' stored lists cannot place a chapter in a volume (no volume list is known yet).
   */
  unavailableReason?: VolumeViewUnavailableReason | null;
  active: boolean;
  /** 1.29.0 RC: `active` without the viewer's own switch (folder / library / global default); choosing it clears the switch. */
  defaultActive?: boolean;
  consolidated: boolean;
  stackCount: number;
  /** 1.37.0: stacks of stories collected in one volume (not counted in `stackCount`). */
  collectionStackCount?: number;
  /**
   * 1.34.0: a webtoon / manhwa / manhua without a real volume list - the view lists its chapters in chapter order (the switch says
   * Chapters), never volumes from a list or missing-volume placeholders.
   */
  chaptersOnly?: boolean;
  /** 1.29.0 RC: the folder has its own series link - the status line below is shown. */
  hasSeriesStatus?: boolean;
  seriesStatus?: MetadataOriginStatus | null;
  /** Whole volumes missing (gaps below the highest one here, and volumes released in the preferred language after it). */
  missingVolumes?: number;
  /** Chapters missing (gaps below the highest one here, and chapters released in the preferred language after it). */
  missingChapters?: number;
  /** What is released in the preferred language is known: "up to date" can be said. */
  releaseKnown?: boolean;
  language?: string | null;
  /** 1.29.0 RC: the country / language of origin the status is about ("Complete (Japan)"). */
  origin?: MetadataOrigin | null;
  originVolumes?: number | null;
  /** Volumes published in the preferred language (English publishers today). */
  releasedVolumes?: number | null;
  /** The highest chapter released in the preferred language. */
  releasedChapter?: number | null;
  /** English only (MangaUpdates): licensed in English / the scanlation is complete. */
  licensed?: boolean | null;
  scanlationComplete?: boolean | null;
  /** 1.29.0 RC: covers of this series still being downloaded in the background (0 when none or the pass waits). */
  coversPending?: number;
  /** 1.30.0 (reach): trackers, what the folder holds, upgrades and completion; set with `hasSeriesStatus`. */
  progress?: SeriesProgressDto | null;
}

// --- Series progress (1.30.0, reach) ---

export interface UnitSpanDto {
  from: number;
  to: number;
}

export type ReachResolution = 'FileNames' | 'VolumeList' | 'Estimated';

/** What the folder holds, volume files and chapter files merged through the stored volume list. */
export interface SeriesReachDto {
  volumeFiles: UnitSpanDto[];
  /** Chapter files that no volume file here already holds (at most 20 spans). */
  chapters: UnitSpanDto[];
  reachChapter?: number | null;
  reachVolume?: number | null;
  overlapChapters: number;
  resolution: ReachResolution;
}

/** The per-kind trackers of the stored record (origin, the official release and released chapters in `language`). */
export interface SeriesTrackersDto {
  language: string;
  origin?: MetadataOrigin | null;
  originStatus?: MetadataOriginStatus | null;
  originVolumes?: number | null;
  originChapters?: number | null;
  officialPublisher?: string | null;
  officialVolumes?: number | null;
  officialChapters?: number | null;
  /** The official publisher's own status (Cancelled = dropped). */
  officialStatus?: MetadataOriginStatus | null;
  licensed?: boolean | null;
  /** English only: the latest released chapter (scanlation). */
  latestChapter?: number | null;
  scanlationComplete?: boolean | null;
  releasedChapter?: number | null;
}

export type SeriesCompletion = 'None' | 'FinishedNotHeld' | 'CompleteCollection';
export type CompletionBasis = 'OfficialVolumes' | 'AllChapters' | 'OriginRun' | 'OfficialChapters' | 'Edition';
/** 1.32.0: the one answer of the Completion tab - has the series ended, and does the folder hold all of it. */
export type SeriesAnswer = 'CantTell' | 'HaveItAll' | 'FinishedMissing' | 'UpToDate' | 'MissingSome';
export type SeriesAnswerReason =
  | 'None' | 'Running' | 'OnHiatus' | 'StatusUnknown' | 'WaitingForLanguage' | 'LanguageEditionDropped'
  | 'NoNumbers' | 'NumberingRestarts' | 'NothingKnownReleased' | 'NoVolumeTotal' | 'OneShot' | 'NotTracked';

export interface SeriesProgressDto {
  trackers: SeriesTrackersDto;
  reach?: SeriesReachDto | null;
  missingVolumes: number;
  missingChapters: number;
  releaseKnown: boolean;
  /** Official volumes in the preferred language held only as chapters (an upgrade, never missing; the first 50). */
  upgradeVolumes: number[];
  upgradeCount: number;
  completion: SeriesCompletion;
  completionBasis?: CompletionBasis | null;
  completionTarget?: number | null;
  completionHeld?: number | null;
  completionInChapters?: boolean;
  /** 1.32.0: set when the series' volume list was completed from a Wikipedia page ("Volume list: MangaDex, completed from Wikipedia"). */
  listCredit?: ListCreditDto | null;
  /** 1.32.0: the Completion tab's answer (also behind the completion mark). */
  answer?: SeriesAnswer;
  answerReason?: SeriesAnswerReason;
  /** 1.39.0: "Volumes in this edition" declared on the folder (the volume answers count 1..N of that edition). */
  volumeTotalOverride?: number | null;
  /** 1.39.0: the edition label declared on the folder. */
  edition?: DeclaredEdition | null;
  /** 1.39.0: "Track completion" is off for the folder - no answer is given (answer CantTell, reason NotTracked). */
  trackingOff?: boolean;
}

// --- Official releases tab (1.30.0; the Completion tab since 1.32.0 - the contract keeps its names) ---

export type OfficialReleasesFilter = 'ToAct' | 'Upgrades' | 'Finished' | 'Complete' | 'All';

export interface OfficialReleaseRowDto {
  nodeId: string;
  displayName: string;
  libraryId: string;
  libraryName: string;
  coverUrl?: string | null;
  recordTitle: string;
  linkState: SeriesLinkState;
  progress: SeriesProgressDto;
}

export interface OfficialReleasesSummaryDto {
  series: number;
  upgrades: number;
  finishedNotHeld: number;
  completeCollections: number;
  /** 1.32.0: series per answer (with the Upgrades only switch applied, before the answer filter). */
  haveItAll?: number;
  finishedMissing?: number;
  upToDate?: number;
  missingSome?: number;
  cantTell?: number;
  /** 1.39.0: linked series left out because "Track completion" is off for their folder. */
  notTracked?: number;
}

/** GET /admin/metadata/official-releases?library=&filter=&cursor=&limit=&basis=&answer=&upgrades= */
export interface OfficialReleasesPageDto {
  items: OfficialReleaseRowDto[];
  summary: OfficialReleasesSummaryDto;
  total: number;
  nextCursor?: string | null;
  language: string;
}

export type CoverMode = 'Automatic' | 'FilePinned' | 'Archive' | 'VolumeCover' | 'Crop' | 'Poster';
export type CoverOptionKind = 'File' | 'CropLeft' | 'CropRight' | 'Archive';
export type VolumeCoverKind = 'Volume' | 'Main';
export type CoverCropSide = 'Left' | 'Right';
export type CompanionState = 'Auto' | 'Confirmed' | 'NotFound' | 'None' | 'Failed';

export interface CoverStateDto {
  mode: CoverMode;
  autoSource?: CardCoverSource | null;
  reason?: string | null;
  imageUrl?: string | null;
  recheckAt?: string | null;
}

export interface CoverOptionDto {
  kind: CoverOptionKind;
  archiveId?: string | null;
  imageUrl: string;
  label: string;
}

export interface WebCoverDto {
  id: string;
  kind: VolumeCoverKind;
  volume?: number | null;
  variant?: number;
  locale: string;
  /** false = known but not downloaded yet: shown, cannot be chosen (choosing never downloads). */
  stored: boolean;
  imageUrl?: string | null;
}

export interface WebCoverGroupDto {
  volume?: number | null;
  covers: WebCoverDto[];
}

/** 1.36.0: the stored web covers of one series linked below a folder that is not a series itself. */
export interface WebCoverSeriesDto {
  /** The node that carries the series link. */
  nodeId: string;
  displayName: string;
  /** The linked record's title. */
  seriesTitle?: string | null;
  groups: WebCoverGroupDto[];
}

/** GET /nodes/{nodeId}/cover-options (admin, lane C). */
export interface CoverOptionsDto {
  nodeId: string;
  current: CoverStateDto;
  local: CoverOptionDto[];
  web: WebCoverGroupDto[];
  webAvailable: boolean;
  webUnavailableReason?: string | null;
  /** 1.36.0: a folder that is not a series: the stored covers of the series linked below it (folder order, capped). */
  webSeries?: WebCoverSeriesDto[];
  /** How many more series below have stored covers than `webSeries` lists. */
  webSeriesMore?: number;
  /** 1.39.0: the stored poster of the folder's linked series (a choice of its own: `mode: 'Poster'`), or null. */
  poster?: CoverPosterOptionDto | null;
}

/** 1.39.0: the series poster as a picker tile (choosing it sends `mode: 'Poster'` only). */
export interface CoverPosterOptionDto {
  /** The admin preview, versioned by the record and its image version. */
  imageUrl: string;
}

/** PUT /nodes/{nodeId}/cover-choice (admin, lane C). */
export interface CoverChoiceRequest {
  mode: CoverMode;
  archiveId?: string | null;
  volumeCoverId?: string | null;
  cropSide?: CoverCropSide | null;
}

/** A companion record of the node's linked series (lane P): GET /admin/metadata/nodes/{nodeId}/companions. */
export interface CompanionDto {
  provider: string;
  providerName: string;
  siteUrl?: string | null;
  state: CompanionState;
  checkedAt?: string | null;
}

/** PUT /admin/metadata/nodes/{nodeId}/companions/mangadex (admin, lane P): a MangaDex title URL or UUID. */
export interface CompanionReferenceRequest {
  reference: string;
}

export interface VolumeListInfoDto {
  source: VolumeListSource;
  exactVolumes: number;
  estimatedVolumes: number;
  fetchedAt?: string | null;
}

/** The background volume-cover pass (lane P): GET /admin/metadata/volume-covers/status, DELETE /admin/metadata/volume-covers. */
export interface CoverPassStatusDto {
  seriesPending: number;
  coversListed: number;
  coversStored: number;
  waiting?: string | null;
}

// --- Move conflicts (1.31.0, admin): an item moved to another library while both copies had their own state ---

/** What differs between the old and the new copy. */
export type MoveConflictKind = 'Progress' | 'ReaderSettings' | 'SeriesLink';

export type MoveConflictState = 'Open' | 'Overwritten' | 'Kept';

/** Overwrite the new state with the old one, or keep the new one. */
export type MoveConflictResolution = 'Overwrite' | 'Keep';

export type MoveProgressState = 'Unread' | 'InProgress' | 'Completed';

/** One side (old or new) of a move conflict; only the fields of the conflict's kind are set. */
export interface MoveConflictSideDto {
  present: boolean;
  progress?: MoveProgressState | null;
  /** 1-based page. */
  page?: number | null;
  pageCount?: number | null;
  readerMode?: ReaderMode | null;
  otherReaderSettings?: boolean | null;
  linkState?: SeriesLinkState | null;
  recordTitle?: string | null;
  provider?: string | null;
  updatedAt?: string | null;
}

/** GET /admin/move-conflicts items. */
export interface MoveConflictDto {
  id: string;
  kind: MoveConflictKind;
  state: MoveConflictState;
  /** Null for a series link (an admin row). */
  userId?: string | null;
  userName?: string | null;
  /** The new copy (live). */
  nodeId: string;
  title: string;
  isFolder: boolean;
  parentTitle?: string | null;
  libraryId: string;
  libraryName: string;
  /** Where the old copy was. */
  fromTitle: string;
  fromLibraryName: string;
  old: MoveConflictSideDto;
  new: MoveConflictSideDto;
  createdAt: string;
  resolvedAt?: string | null;
}

export interface MoveConflictPageDto {
  items: MoveConflictDto[];
  openCount: number;
  nextCursor?: string | null;
}

/** GET /admin/move-conflicts/count (the admin link badge). */
export interface MoveConflictCountDto {
  open: number;
}

/** POST /admin/move-conflicts/resolve: the listed ids, or every open conflict (`all`, optionally of one `kind`). */
export interface MoveConflictResolveRequest {
  ids?: string[] | null;
  all?: boolean;
  kind?: MoveConflictKind | null;
  resolution: MoveConflictResolution;
}

export interface MoveConflictResolveResultDto {
  resolved: number;
  skipped: number;
}

// --- Empty trash + Clean bundles (1.31.0): /admin/trash ---

/** GET /admin/trash: settings, what "Empty trash now" removes per library (with holds), what "Clean bundles" removes, last runs. */
export interface TrashOverviewDto {
  settings: TrashSettingsDto;
  /** Tombstones from before this time are past the window. */
  windowStart: string;
  libraries: TrashLibraryDto[];
  /** What "Empty trash now" for all libraries removes (libraries without a hold). */
  total: TrashCountsDto;
  bundles: TrashFilesDto;
  lastEmpty?: TrashRunDto | null;
  lastBundleClean?: TrashRunDto | null;
}

export interface TrashSettingsDto {
  /** "Turn automatic cleaning on": once a day at automaticHour (server time). Off by default. */
  automaticCleaning: boolean;
  /** The move window, which is also the trash retention, in days. */
  retentionDays: number;
  /** Daily, Weekly, Monthly, Quarterly, Yearly as days. */
  allowedRetentionDays: number[];
  automaticHour: number;
}

/** PUT /admin/trash/settings: a missing field keeps its value. */
export interface UpdateTrashSettingsRequest {
  automaticCleaning?: boolean | null;
  retentionDays?: number | null;
  /** The server-local hour (0-23) of the daily automatic run (1.31.0). */
  automaticHour?: number | null;
}

/** Why a library keeps its trash this pass. */
export type TrashHold = 'scan_running' | 'root_unavailable' | 'burst';

export interface TrashLibraryDto {
  libraryId: string;
  name: string;
  /** What emptying this library removes now (when held: what releasing the hold would remove). */
  eligible: TrashCountsDto;
  /** Removed items still inside the window, or kept by move recognition. */
  waiting: number;
  libraryNodes: number;
  hold?: TrashHold | null;
  holdReleasable: boolean;
}

export interface TrashCountsDto {
  nodes: number;
  archives: number;
  folders: number;
  /** Reading progress, read marks, bookmarks, reader overrides and favorites, all users. */
  userStateRows: number;
  files: number;
  bytes: number;
}

export interface TrashFilesDto {
  files: number;
  bytes: number;
}

export interface TrashRunDto {
  at: string;
  automatic: boolean;
  /** Nodes removed (Empty trash) or files removed (Clean bundles). */
  count: number;
  bytes: number;
  heldLibraries: number;
}

/** POST /admin/trash/empty: every library without a hold, or one library (releaseHold empties it although held). */
export interface EmptyTrashRequest {
  libraryId?: string | null;
  releaseHold?: boolean;
}

export interface EmptyTrashResultDto {
  removed: TrashCountsDto;
  held: TrashHeldLibraryDto[];
}

export interface TrashHeldLibraryDto {
  libraryId: string;
  hold: TrashHold;
}

// --- Wikipedia companion (1.32.0) ---

/** Where a volume list was read from: a small source line with a link. */
export interface ListCreditDto {
  name: string;
  url: string;
  title: string;
}

export type WikipediaListState = 'Found' | 'NotFound' | 'Rejected' | 'None' | 'Failed';
export type WikipediaListMethod = 'Wikidata' | 'Title' | 'Admin';

export interface WikipediaPageDto {
  title: string;
  url: string;
  revision?: number;
}

export interface WikipediaVolumeDto {
  volume: string;
  /** The earliest English release date as the page states it: 2026-12-08, 2002-02 or 2002. May be in the future (announced). */
  englishDate?: string | null;
  /** The first valid English ISBN, digits only. */
  englishIsbn?: string | null;
}

/** The Wikipedia companion of a linked series (GET /admin/metadata/nodes/{nodeId}/wikipedia). */
export interface WikipediaListDto {
  state: WikipediaListState;
  method: WikipediaListMethod;
  /** A sanitized code for why the last list was refused or the last attempt failed (no_page, no_list, disagrees_with_mangadex ...). */
  code?: string | null;
  adminTitle?: string | null;
  pages?: WikipediaPageDto[];
  volumes?: number;
  details?: WikipediaVolumeDto[];
  checkedAt?: string | null;
  nextCheckAt?: string | null;
}

export interface WikipediaPageRequest {
  page: string;
}

/** A folder's cover preference (1.32.0): web covers when available, or the file's own cover. No row = inherit. */
export type FolderCoverPreference = 'Web' | 'File';

/** GET/PUT/DELETE /admin/folders/{nodeId}/cover-preference (admin). */
export interface FolderCoverPreferenceDto {
  nodeId: string;
  /** The folder's own preference; null = it inherits. */
  preference?: FolderCoverPreference | null;
  /** What the works below the folder get: its own value, else `inherited`. */
  effective: FolderCoverPreference;
  /** What the folder gets when it inherits: the nearest ancestor's value, else the library's "Show saved web covers" switch. */
  inherited: FolderCoverPreference;
  /** The ancestor folder `inherited` comes from; null = the library's switch. */
  inheritedSourceNodeId?: string | null;
  inheritedSourceName?: string | null;
}

/** PUT /admin/folders/{nodeId}/cover-preference. DELETE clears the folder's own value. */
export interface SetFolderCoverPreferenceRequest {
  preference: FolderCoverPreference;
}

// --- Scheduled jobs (1.32.0): /admin/jobs ---

export type ScheduledJobKind = 'daily' | 'weekly' | 'interval' | 'continuous' | 'startup' | 'onDemand';

/** GET /admin/jobs: every job MangaPixer runs on its own, on the server's clock. */
export interface ScheduledJobsDto {
  serverTime: string;
  /** IANA zone id of the server (every hour is in this zone). */
  timeZone: string;
  utcOffsetMinutes: number;
  jobs: ScheduledJobDto[];
  refresh: RefreshCadenceDto;
}

export interface ScheduledJobDto {
  key: string;
  /** The library of a `library-scan` row. */
  libraryId?: string | null;
  libraryName?: string | null;
  kind: ScheduledJobKind;
  enabled: boolean;
  configurable: boolean;
  managedByConfig?: boolean;
  hour?: number | null;
  defaultHour?: number | null;
  weekday?: number | null;
  intervalHours?: number | null;
  scanSchedule?: string | null;
  lastStartedAt?: string | null;
  lastFinishedAt?: string | null;
  lastOutcome?: string | null;
  lastDetail?: string | null;
  nextRunAt?: string | null;
  waitingCode?: string | null;
  running?: boolean;
}

/** What "Follow their pace" follows (1.35.0). */
export type RefreshPaceSource = 'faster' | 'chapters' | 'volumes';

export interface RefreshCadenceDto {
  /** Not read while `followPace` is on (1.35.0). */
  ongoingDays: number;
  finishedDays: number;
  followPace: boolean;
  paceSource: RefreshPaceSource;
  allowedOngoingDays: number[];
  allowedFinishedDays: number[];
  usedToday: number;
  overdue: number;
  byDays: RefreshCadenceCountDto[];
  /** "Check for new chapters every N hours" - the MangaDex latest-upload sweep, 1-6 (1.45.0). */
  newChapterCheckHours?: number;
  allowedNewChapterCheckHours?: number[];
  /** The last new-chapter checks (1.45.0), or null before the first. */
  newChapters?: NewChapterChecksDto | null;
}

/** The last runs of the new-chapter checks (1.45.0): times and counts only. */
export interface NewChapterChecksDto {
  sweepAt?: string | null;
  /** `ok`, or why the last sweep stopped (`budget_exhausted`, `provider_backoff`, ...). */
  sweepOutcome?: string | null;
  sweepRecords?: number;
  sweepChanged?: number;
  sweepRequests?: number;
  feedAt?: string | null;
  feedOutcome?: string | null;
  feedMatched?: number;
  feedRequests?: number;
  duePassAt?: string | null;
}

export interface RefreshCadenceCountDto {
  days: number;
  count: number;
}

/** PUT /admin/jobs/{key}: the hour of a daily job; null = its default (backups: any time). */
export interface UpdateJobScheduleRequest {
  hour?: number | null;
}

/** PUT /admin/jobs/metadata-refresh/cadence: a missing field keeps its value. */
export interface UpdateRefreshCadenceRequest {
  ongoingDays?: number | null;
  finishedDays?: number | null;
  followPace?: boolean | null;
  paceSource?: RefreshPaceSource | null;
  /** 1-6 (1.45.0). */
  newChapterCheckHours?: number | null;
}

/** GET /admin/jobs/metadata-refresh/series/{nodeId}: one linked series' refresh cadence (admin only). */
export interface SeriesRefreshCadenceDto {
  days: number;
  reason: 'finished' | 'choice' | 'pace' | 'paused' | 'pace_unknown' | 'reading';
  volumeIntervalDays?: number | null;
  /** Days between two new chapters, when the chapter pace was read (1.35.0). */
  chapterIntervalDays?: number | null;
  /** The chapter interval is the average since the series began, not yet observed (1.35.1). */
  chapterIntervalEstimated?: boolean;
  /** Which pace set the cadence, for reason `pace` (1.35.1). */
  paceFrom?: 'chapters' | 'volumes' | null;
  fetchedAt: string;
  nextCheckAt: string;
}

// --- Metadata export (1.33.0, for MangaList): GET /api/v1/export/*. Not used by the web client; mirrored for the contract check. ---

export interface ExportErrorDto {
  error: string;
}

export interface ExportLibrariesDto {
  schemaVersion: number;
  serverTime: string;
  libraries: ExportLibraryDto[];
}

export interface ExportLibraryDto {
  id: string;
  displayName: string;
  kind?: string | null;
  folderCount?: number | null;
  itemCount?: number | null;
  lastScanAt?: string | null;
}

export interface ExportLibraryRefDto {
  id: string;
  displayName: string;
  kind?: string | null;
}

export interface ExportMetadataPageDto {
  schemaVersion: number;
  serverTime: string;
  /** 1.45.0: the library's new-chapter confirmation times (the same on every page). */
  sweeps: ExportSweepsDto;
  /** 1.47.0: the optional record fields this server exports (today `["creators"]`); an absent one is "none known" when listed. */
  recordFields: string[];
  library: ExportLibraryRefDto;
  items: ExportItemDto[];
  removed: ExportRemovalDto[];
  nextCursor?: string | null;
}

export interface ExportRemovalDto {
  nodeId: string;
  reason: 'nodeGone' | 'linkCleared' | 'movedToOtherLibrary';
  at: string;
}

export interface ExportItemDto {
  nodeId: string;
  nodeKind: 'folder' | 'archive';
  carriedFrom?: string | null;
  trail: string[];
  updatedAt: string;
  link: ExportLinkDto;
  record?: ExportRecordDto | null;
  companions: ExportCompanionsDto;
  officialLinks: ExportOfficialLinkDto[];
  volumes?: ExportVolumesDto | null;
  completion?: ExportCompletionDto | null;
  refresh?: ExportRefreshDto | null;
  /** 1.38.0: numbers stated by more than one file of a linked series folder, with each file; left out when there are none. */
  duplicates?: ExportDuplicateDto[] | null;
  /** 1.39.0: "off" when "Track completion" is off for the folder (completion is null then); left out otherwise. */
  tracking?: string | null;
}

/** 1.38.0: one number that several files in the same folder state. */
export interface ExportDuplicateDto {
  /** Volume or Chapter. */
  kind: string;
  number: string;
  files: ExportDuplicateFileDto[];
  /** 1.44.0: a chapter file found inside a volume file - the volume's number (files: the chapter file, the volume file). */
  inVolume?: string | null;
}

/** 1.38.0: one file of a duplicate - open it at /reader/{nodeId}. */
export interface ExportDuplicateFileDto {
  nodeId: string;
  name: string;
  /** The unit subfolder, or null in the series folder itself. */
  folder?: string | null;
}

export interface ExportLinkDto {
  state: 'Confirmed' | 'Auto' | 'NeedsReview' | 'DontMatch' | 'CollectionAbout' | 'ArtistFolder';
  method?: string | null;
  score?: number | null;
  updatedAt: string;
}

export interface ExportRecordDto {
  provider: string;
  externalId: string;
  siteUrl?: string | null;
  title: string;
  altTitles: string[];
  type?: string | null;
  originStatus?: string | null;
  originVolumes?: number | null;
  latestChapter?: string | null;
  totalChapters?: number | null;
  statusText?: string | null;
  licensedEn?: boolean | null;
  translationComplete?: boolean | null;
  completedInOrigin?: boolean | null;
  englishPublishers: ExportPublisherDto[];
  fetchedAt: string;
  /** 1.47.0: one entry per credited person; left out when the record has none. */
  creators?: ExportCreatorDto[] | null;
  /** 1.54.0: the record's community score (0-10) and vote count; left out when unknown. */
  communityScore?: number | null;
  communityVotes?: number | null;
}

/** 1.47.0: one credited person of a record. */
export interface ExportCreatorDto {
  name: string;
  /** `Author`, `Artist` or `Author, Artist`. */
  role: string;
  /** The MangaUpdates author id, or null (MangaDex / GCD credits). */
  muAuthorId?: number | null;
  /** At most 50; `[]` when none are stored. */
  otherNames: string[];
}

export interface ExportPublisherDto {
  name: string;
  volumes?: number | null;
  chapters?: number | null;
  status?: string | null;
  omnibus: boolean;
}

export interface ExportCompanionsDto {
  mangadex?: string | null;
  anilist?: ExportAniListDto | null;
  mangadexReleased?: ExportMangaDexReleasedDto | null;
  /** 1.45.0: MangaDex's latest uploaded chapter (left out when never read). */
  mangadexLatestUpload?: ExportMangaDexLatestUploadDto | null;
}

/** 1.45.0: changes only when `chapterId` changes; `fetchedAt` = when that value was first read. */
export interface ExportMangaDexLatestUploadDto {
  chapterId: string | null;
  fetchedAt: string;
}

/** 1.45.0: the start of the last latest-upload sweep that completed for every MangaDex companion of the library. */
export interface ExportSweepsDto {
  mangadexLatestUpload?: string | null;
}

export interface ExportMangaDexReleasedDto {
  language: string;
  latestChapter?: string | null;
  chapters: number;
  fetchedAt: string;
  /** 1.43.0: the listed chapters MangaDex can be read on (left out when not read yet). */
  readable?: ExportMangaDexReadableDto | null;
}

export interface ExportMangaDexReadableDto {
  latestWholeChapter?: string | null;
  chapters: number;
}

export interface ExportAniListDto {
  id: number;
  chapters?: number | null;
  volumes?: number | null;
}

export interface ExportOfficialLinkDto {
  kind: 'publisher' | 'store';
  label: string;
  url: string;
  source: 'mangadex';
}

export interface ExportVolumesDto {
  source: 'mangadex' | 'wikipedia' | 'merged';
  fetchedAt?: string | null;
  items: ExportVolumeDto[];
}

export interface ExportVolumeDto {
  volume: string;
  title?: string | null;
  chapters?: ExportChapterRangeDto | null;
  englishDate?: string | null;
  englishDateKind?: 'released' | 'announced' | null;
  isbn?: string | null;
  sources: string[];
  chaptersEstimated?: boolean | null;
  /** 1.44.0: the chapter files the volume contents scan found inside this volume's file (sources then has "scan"). */
  filesInside?: ExportFileInsideDto[] | null;
}

/** 1.44.0: a chapter file inside a volume file. */
export interface ExportFileInsideDto {
  nodeId: string;
  name: string;
  number: string;
}

export interface ExportChapterRangeDto {
  from: string;
  to: string;
}

export interface ExportCompletionDto {
  answer: 'CantTell' | 'HaveItAll' | 'FinishedMissing' | 'UpToDate' | 'MissingSome';
  reason: string;
  upgradeAvailable: boolean;
  upgradeVolumes: number[];
  computedAt: string;
  basedOnScanAt?: string | null;
  /** 1.39.0: "Volumes in this edition" declared on the folder; left out when not set. */
  volumeTotalOverride?: number | null;
  /** 1.39.0: the declared edition slug (regular, omnibus, master, deluxe); left out when not set. */
  edition?: string | null;
}

export interface ExportRefreshDto {
  lastFetchedAt: string;
  nextDueAt: string;
  intervalDays: number;
}

// --- Personal access tokens + export ping (1.33.0) ---

/**
 * A token scope: `metadata:read` reads the metadata export; `library:scan` (1.36.0) may request a full library scan through
 * POST /export/libraries/{id}/scan. Chosen at creation, never changed later.
 */
export type ApiTokenScope = 'metadata:read' | 'library:scan';

/** GET /admin/tokens: one personal access token. Never carries the secret. */
export interface ApiTokenDto {
  id: string;
  name: string;
  /** The first characters of the token (e.g. "mpx_Ab3x"), to tell tokens apart. */
  prefix: string;
  scopes: string[];
  ownerUserName: string;
  createdAt: string;
  /** Null = never expires. */
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  revokedAt?: string | null;
  status: 'active' | 'expired' | 'revoked' | 'ownerInactive';
}

/**
 * POST /admin/tokens. expiresInDays: 30, 90 or 365, or null for never (always sent). scopes (1.36.0): at least one; left out =
 * `metadata:read` only; an unknown or empty list is refused with 400 `invalid_scope`.
 */
export interface CreateApiTokenRequest {
  name: string;
  expiresInDays: number | null;
  scopes?: ApiTokenScope[] | null;
}

/** The answer to POST /admin/tokens: the secret is shown this one time only. */
export interface CreateApiTokenResponse {
  token: ApiTokenDto;
  secret: string;
}

/**
 * POST /admin/tokens/clear-revoked (1.37.0): how many revoked or expired tokens were removed from the list. Active tokens and
 * tokens paused because their admin is no longer an active admin are kept.
 */
export interface ClearApiTokensResponse {
  removed: number;
}

/** GET /export/ping: which credential was accepted, and the server's clock. */
export interface ExportPingDto {
  ok: boolean;
  serverTime: string;
  auth: 'token' | 'cookie';
}

// --- Artists' other names (1.38.0, admin): the look-up of MangaUpdates author records, only when an admin asks ---

/** One look-up run: counts only. `outcome`: running, completed, cancelled, budget_exhausted, provider_backoff, switched_off, failed. */
export interface AuthorAliasRunDto {
  startedAt: string;
  finishedAt?: string | null;
  total: number;
  requests: number;
  stored: number;
  notFound: number;
  failed: number;
  outcome: string;
  /** When MangaUpdates allows the next request after a backoff stop. */
  retryAt?: string | null;
}

/** Known authors (ids on linked MangaUpdates records in libraries whose Fetch is on), fetched, left to look up. */
export interface AuthorAliasStatusDto {
  eligible: number;
  fetched: number;
  toFetch: number;
  withOtherNames: number;
  refreshAfterDays: number;
  secondsPerRequest: number;
  /** The gateway's code when a look-up cannot start now (a switch, the allowlist, the budget, a backoff). */
  blockedReason?: string | null;
  running?: AuthorAliasRunDto | null;
  lastRun?: AuthorAliasRunDto | null;
}

// --- Reading-mode suggestions (1.41.0, admin): local evidence only (page shapes, ComicInfo, the linked record as a hint) ---

/** Where a folder's current reader mode comes from (users' own overrides left out). */
export type ReaderModeSource = 'None' | 'Library' | 'ThisFolder' | 'FolderAbove';

export type ReadingModeConfidence = 'Low' | 'Medium' | 'High';

/** The signal a suggestion rests on. */
export type ReadingModeSignal = 'TallPages' | 'ComicInfo' | 'LinkedRecord';

/** One folder (or one linked series with its subfolders) and the reader mode its local evidence points to. */
export interface ReadingModeSuggestionDto {
  nodeId: string;
  libraryId: string;
  libraryName: string;
  folderName: string;
  parentName?: string | null;
  suggestedMode: ReaderMode;
  /** The mode it resolves to today without users' own overrides; null when nothing is set. */
  currentMode?: ReaderMode | null;
  currentSource: ReaderModeSource;
  confidence: ReadingModeConfidence;
  signal: ReadingModeSignal;
  measuredPages: number;
  tallPages: number;
  comicInfoRightToLeft: number;
  comicInfoStated: number;
  linkedOrigin?: MetadataOrigin | null;
  linkedWebtoon?: boolean | null;
  /** Subfolders counted with it (a linked series' volume or chapter folders); 0 = itself only. */
  subfolders: number;
}

/** GET /admin/reading-mode-suggestions. */
export interface ReadingModeSuggestionsDto {
  items: ReadingModeSuggestionDto[];
  /** Folders whose evidence disagrees with a folder default an admin set: shown, never suggested. */
  setByAdmin: ReadingModeSuggestionDto[];
  foldersChecked: number;
  total: number;
  limit: number;
}

export interface ReadingModeApplyItem {
  nodeId: string;
  readerMode: ReaderMode;
}

/** POST /admin/reading-mode-suggestions/apply: writes the folders' reader defaults. */
export interface ReadingModeApplyRequest {
  items: ReadingModeApplyItem[];
}

/** `reason`: not_found or not_a_folder. */
export interface ReadingModeApplySkipDto {
  nodeId: string;
  reason: string;
}

export interface ReadingModeApplyResultDto {
  applied: number;
  skipped: ReadingModeApplySkipDto[];
}

// --- Performance settings (1.42.0, admin) ---

/**
 * Admin Performance settings (`GET/PUT /api/v1/admin/performance`). Every field carries its source
 * (`default` | `settings` | `configuration`); a configuration value is pinned (read-only in the UI). Changes apply live.
 */
export interface PerformanceSettingsDto {
  mediaWorkers: number;
  mediaWorkersSource: string;
  mediaWorkersDefault: number;
  mediaWorkersMin: number;
  mediaWorkersMax: number;
  /** Processors the server sees (the default worker number is a quarter of them, 2-4). */
  processorCount: number;
  pageCacheBytes: number;
  pageCacheSource: string;
  pageCacheDefaultBytes: number;
  pageCacheMinBytes: number;
  pageCacheMaxBytes: number;
  pageCacheUsageBytes: number;
  /** `pause` | `slow` | `normal`. */
  backgroundWhileReading: string;
  backgroundWhileReadingSource: string;
  backgroundWhileReadingDefault: string;
}

/** Partial update; a field named in `reset` returns to its default (`mediaWorkers`, `pageCacheBytes`, `backgroundWhileReading`). */
export interface UpdatePerformanceSettingsRequest {
  mediaWorkers?: number | null;
  pageCacheBytes?: number | null;
  backgroundWhileReading?: string | null;
  reset?: string[] | null;
}

// --- Tracker sync (1.43.0, lane E): `/api/v1/trackers` (the caller's own) and `/api/v1/admin/trackers`. Cookie + CSRF only.
// No type carries a token, a password, a client secret or an OAuth code after use.

/** `mal` (MyAnimeList) or `mangaupdates` (MangaUpdates lists). */
export type TrackerSlug = 'mal' | 'mangaupdates';

/** How a user connects: a sign-in on the tracker's site (PKCE), or a username and password used once (MangaUpdates). */
export type TrackerConnectKind = 'OAuthPkce' | 'Password';

/** A user's connected account. */
export type TrackerAccountState = 'Ok' | 'NeedsReconnect' | 'DisconnectedByAdmin';

/** One series' sync outcome for the caller on a tracker. */
export type TrackerEntryState =
  | 'Ok'
  | 'TrackerAhead'
  | 'LowerHere'
  | 'Held'
  | 'NoId'
  | 'DontSync'
  | 'Error'
  | 'NotOnList'
  | 'LeftAsIs'
  | 'Waiting'
  | 'Pending';

/** A list entry's status on the tracker. */
export type TrackerEntryStatus = 'Reading' | 'Completed' | 'OnHold' | 'Dropped' | 'PlanToRead' | 'Rereading';

/** Where a series' tracker id came from: the linked record itself, the series' MangaDex record, or an admin. */
export type TrackerIdSource = 'Link' | 'MangaDex' | 'Admin';

/** `GET /api/v1/trackers`: the trackers this server allows and the caller's own connections. */
export interface TrackersOverviewDto {
  trackers: TrackerSummaryDto[];
}

export interface TrackerSummaryDto {
  slug: string;
  name: string;
  /** Allowed by an admin under the current admin consent, and not disabled by `Trackers:NetworkDisabled`. */
  allowed: boolean;
  networkDisabledByConfig: boolean;
  connectKind: TrackerConnectKind;
  /** The user consent text version to show and send back when connecting. */
  currentConsentVersion: number;
  /** Whether "Private entries" has an effect on this tracker. */
  supportsPrivateEntries: boolean;
  /** The caller's account, or null when not connected. */
  account?: TrackerAccountDto | null;
}

/** The caller's account on one tracker - "connected / expires", never a token. */
export interface TrackerAccountDto {
  tracker: string;
  state: TrackerAccountState;
  /** "Connected as ...", or null after an admin disconnected the account. */
  displayName?: string | null;
  connectedAt: string;
  expiresAt?: string | null;
  lastSuccessAt?: string | null;
  lastFailureAt?: string | null;
  /** `needs_reconnect` | `rate_limited` | `rejected` | `unavailable` | `key_ring` | `expired`. */
  lastFailureCode?: string | null;
  /** Accepted an older consent version: connect again (accepting the current text) to resume syncing. */
  consentRenewalNeeded: boolean;
  addStartedSeries: boolean;
  privateEntries: boolean;
  /** 1.53.0: "Keep my score in step with my MangaPixer rating" (off by default). */
  syncScores: boolean;
  requestsToday: number;
  dailyRequestCap: number;
}

/** `POST /api/v1/trackers/{slug}/connect/start`. */
export interface TrackerConnectStartRequest {
  acceptedConsentVersion?: number | null;
}

/** The tracker's sign-in page to open (it carries the one-use `state`). */
export interface TrackerConnectStartResponse {
  authorizeUrl: string;
}

/** `POST /api/v1/trackers/{slug}/connect`: what the tracker handed back to the callback page. */
export interface TrackerConnectFinishRequest {
  code?: string | null;
  state?: string | null;
}

/** `POST /api/v1/trackers/{slug}/connect/password` (MangaUpdates): used once, never stored. */
export interface TrackerConnectPasswordRequest {
  username?: string | null;
  password?: string | null;
  acceptedConsentVersion?: number | null;
}

/** `PUT /api/v1/trackers/{slug}/settings` (null = unchanged). */
export interface UpdateTrackerUserSettingsRequest {
  addStartedSeries?: boolean | null;
  privateEntries?: boolean | null;
  /** 1.53.0: "Keep my score in step with my MangaPixer rating". */
  syncScores?: boolean | null;
}

/**
 * 1.53.0 `POST /api/v1/trackers/{slug}/scores/import` ("Take my scores from <tracker>"): unrated series got the tracker's score; a
 * different MangaPixer rating was kept and is listed in `differ`.
 */
export interface TrackerScoreImportResultDto {
  /** Scored entries read from the caller's list on the tracker. */
  scored: number;
  /** Of those, series here. */
  matched: number;
  filled: number;
  same: number;
  /** Kept MangaPixer ratings that differ, by title. */
  differ: TrackerScoreDifferenceDto[];
  requests: number;
  capReached: boolean;
}

/** One series whose MangaPixer rating differs from the caller's score on the tracker (both 1-10). */
export interface TrackerScoreDifferenceDto {
  seriesId: string;
  title: string;
  /** The folder whose rating it is. */
  nodeId: string;
  myScore: number;
  trackerScore: number;
}

/** 1.53.0 `PUT /api/v1/trackers/{slug}/scores/{seriesId}`: "Use <tracker>'s". */
export interface TrackerUseScoreRequest {
  score?: number | null;
}

/** One linked series in the caller's tracker list. */
export interface TrackerEntryDto {
  /** The linked series record's public id (key of the per-series routes). */
  seriesId: string;
  title: string;
  /** A folder of the series the caller can open, or null. */
  nodeId?: string | null;
  tracker: string;
  remoteId?: string | null;
  remoteIdSource?: TrackerIdSource | null;
  state: TrackerEntryState;
  errorCode?: string | null;
  dontSync: boolean;
  /** What MangaPixer sends on its own (marks read in the reader or by hand). */
  localChapters?: number | null;
  localVolumes?: number | null;
  /** The jump waiting for "Send" (folder mark-reads and imports count). */
  heldChapters?: number | null;
  heldVolumes?: number | null;
  lastSentChapters?: number | null;
  lastSentVolumes?: number | null;
  lastSentAt?: string | null;
  /** The tracker's numbers when last read (shown, never stored as reading state). */
  remoteChapters?: number | null;
  remoteVolumes?: number | null;
  remoteStatus?: TrackerEntryStatus | null;
  remoteMissing: boolean;
  remoteSeenAt?: string | null;
  updatedAt: string;
}

/** `POST /api/v1/trackers/{slug}/entries/{seriesId}/set`: may LOWER the tracker - ask first. */
export interface TrackerSetProgressRequest {
  chapters?: number | null;
  volumes?: number | null;
}

/** `PUT /api/v1/trackers/{slug}/entries/{seriesId}/dont-sync`. */
export interface TrackerDontSyncRequest {
  dontSync: boolean;
}

/** `POST /api/v1/trackers/{slug}/preview`: reads a batch from the tracker, writes nothing; call again while `remaining` > 0. */
export interface TrackerPreviewDto {
  entries: TrackerEntryDto[];
  remaining: number;
  capReached: boolean;
  /**
   * 1.43.0 "Check my list" (owner option C): true when the WHOLE list on the tracker was read (MyAnimeList) - then nothing is read per
   * series and `remaining` is 0; null for a tracker checked series by series (MangaUpdates). False with `capReached` when the daily cap
   * stopped the read mid-list.
   */
  listRead?: boolean | null;
  /** Entries on the list that were read. */
  listEntries?: number | null;
  /** Of them, series here the user can open (matched by the tracker's id). */
  matched?: number | null;
  /** Of the matches, series that got a row on the Tracking page now. */
  created?: number | null;
}

/** The caller's sync switch on a folder or series: on (also inside a Private library, or for doujinshi) or off. */
export interface TrackerNodeOverrideDto {
  nodeId: string;
  name: string;
  libraryId: string;
  enabled: boolean;
  updatedAt: string;
}

/** `PUT /api/v1/trackers/sync-overrides`: `enabled` true = on, false = off, null = remove the switch. */
export interface UpdateTrackerNodeOverridesRequest {
  nodeIds?: string[] | null;
  enabled?: boolean | null;
}

/** Administration > Trackers: one tracker. The client secret is write-only (`clientSecretSet`). */
export interface AdminTrackerSettingsDto {
  slug: string;
  name: string;
  enabled: boolean;
  acceptedConsentVersion?: number | null;
  currentConsentVersion: number;
  consentAt?: string | null;
  consentRenewalNeeded: boolean;
  networkDisabledByConfig: boolean;
  connectKind: TrackerConnectKind;
  /** MyAnimeList: this server's own app registration (Client ID + redirect URL) is needed. */
  needsAppRegistration: boolean;
  clientId?: string | null;
  clientSecretSet: boolean;
  redirectUri?: string | null;
  connectedUsers: number;
  /** 1.43.0 (owner E5): requests one user may make to this tracker per UTC day (default 2000, 100 - 20000). Always sent. */
  dailyRequestCap?: number;
}

/** `PUT /api/v1/admin/trackers/{slug}` (null = unchanged; an empty string clears a field). */
export interface UpdateTrackerSettingsRequest {
  enabled?: boolean | null;
  /** Required (the current admin consent version) to turn the tracker on. */
  acceptedConsentVersion?: number | null;
  clientId?: string | null;
  clientSecret?: string | null;
  redirectUri?: string | null;
  /** 1.43.0 (owner E5): the per-user daily request cap, 100 - 20000 (null = unchanged). */
  dailyRequestCap?: number | null;
}

/** A user's connection as an admin sees it - never the remote account or a token. */
export interface AdminTrackerAccountDto {
  userId: string;
  username: string;
  tracker: string;
  state: TrackerAccountState;
  connectedAt: string;
  lastSuccessAt?: string | null;
  lastFailureCode?: string | null;
}

/** `GET /api/v1/admin/trackers/nodes/{nodeId}/ids`. */
export interface TrackerSeriesIdsDto {
  /** Null when the folder has no Confirmed / Auto series link. */
  seriesId?: string | null;
  ids: TrackerSeriesIdDto[];
}

export interface TrackerSeriesIdDto {
  tracker: string;
  remoteId?: string | null;
  source?: TrackerIdSource | null;
  /** The admin's id (wins over the stored one), or null. */
  overrideId?: string | null;
}

/** `PUT /api/v1/admin/trackers/nodes/{nodeId}/ids/{slug}`: null or empty removes the admin's id. */
export interface UpdateTrackerSeriesIdRequest {
  remoteId?: string | null;
}

// ---- 1.43.0 tracking redesign (server lane G): the Tracking page, the two "Set progress" actions, dates, the badge, the popover.

/** The filter chip of a series on the Tracking page (one per row). */
export type TrackerListBucket =
  | 'InSync'
  | 'MangaPixerAhead'
  | 'TrackerAhead'
  | 'LeftAsIs'
  | 'Held'
  | 'NoId'
  | 'NotSynced'
  | 'Problem'
  | 'Unchecked';

/** Why one of the two "Set progress" actions cannot move anything now ('None' = it can). */
export type TrackerActionBlock = 'None' | 'NotChecked' | 'NotAhead' | 'NoId' | 'DontSync' | 'LeftAsIs' | 'NotOnList';

/** A series' start / finish dates on a tracker that keeps dates (MyAnimeList); `supported` false = none are sent. Dates are `yyyy-MM-dd`. */
export interface TrackerDatesDto {
  supported: boolean;
  /** In effect: the user's date, else the automatic one (first counted mark). */
  startedOn?: string | null;
  startedOnOverridden: boolean;
  /** In effect: the user's date, else the day MangaPixer set Completed (else the tracker's). */
  finishedOn?: string | null;
  finishedOnOverridden: boolean;
  remoteStartedOn?: string | null;
  remoteFinishedOn?: string | null;
  /** A date the user set has not reached the tracker yet (it goes with the next write). */
  pending: boolean;
}

export interface TrackerActionDto {
  possible: boolean;
  block: TrackerActionBlock;
}

/** One series of the Tracking list (per tracker, the caller's own). */
export interface TrackerSeriesRowDto {
  seriesId: string;
  title: string;
  nodeId?: string | null;
  tracker: string;
  remoteId?: string | null;
  remoteIdSource?: TrackerIdSource | null;
  state: TrackerEntryState;
  bucket: TrackerListBucket;
  errorCode?: string | null;
  dontSync: boolean;
  /** MangaPixer's numbers that sync on their own. */
  chapters?: number | null;
  volumes?: number | null;
  /** MangaPixer's numbers with every mark (folder mark-reads and imports included). */
  allChapters?: number | null;
  allVolumes?: number | null;
  heldChapters?: number | null;
  heldVolumes?: number | null;
  /** "Of how many": the tracker's totals, else the stored record's; null when unknown. */
  totalChapters?: number | null;
  totalVolumes?: number | null;
  remoteChapters?: number | null;
  remoteVolumes?: number | null;
  remoteStatus?: TrackerEntryStatus | null;
  remoteMissing: boolean;
  dates: TrackerDatesDto;
  /** "Set progress from <tracker> to MangaPixer" (`POST .../from-tracker`). */
  fromTracker: TrackerActionDto;
  /** "Set progress from MangaPixer to <tracker>" (`POST .../send`). */
  toTracker: TrackerActionDto;
  /** 1.44.0: the volume count the tracker's own chapters complete on the exact volume list, when above its volume count. */
  volumesFromChapters?: number | null;
  lastSyncAt?: string | null;
  lastSentAt?: string | null;
  updatedAt: string;
}

/** Series per chip (whole list, before the search); `attention` = held + trackerAhead. */
export interface TrackerListCountsDto {
  all: number;
  inSync: number;
  mangaPixerAhead: number;
  trackerAhead: number;
  leftAsIs: number;
  held: number;
  noId: number;
  notSynced: number;
  problem: number;
  unchecked: number;
  attention: number;
}

/** `GET /api/v1/trackers/{slug}/series?page=1&filter=<bucket|Attention>&q=<title>` (50 a page, by title). */
export interface TrackerSeriesPageDto {
  items: TrackerSeriesRowDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  counts: TrackerListCountsDto;
}

/** `GET /api/v1/trackers/attention`: the account menu badge. */
export interface TrackerAttentionDto {
  total: number;
  trackers: TrackerAttentionCountDto[];
}

export interface TrackerAttentionCountDto {
  tracker: string;
  count: number;
}

/** `POST /api/v1/trackers/{slug}/entries/{seriesId}/from-tracker`: marks read here up to the tracker's numbers; never unmarks. */
export interface TrackerFromTrackerResultDto {
  marked: number;
  alreadyRead: number;
  remoteChapters?: number | null;
  remoteVolumes?: number | null;
  entry: TrackerSeriesRowDto;
}

/** `PUT /api/v1/trackers/{slug}/entries/{seriesId}/dates` (`yyyy-MM-dd`; null = automatic). Answers the row. */
export interface TrackerDatesRequest {
  startedOn?: string | null;
  finishedOn?: string | null;
}

/** `GET /api/v1/trackers/nodes/{nodeId}/summary`: the series header popover (one row per connected tracker). */
/** 1.45.1 (B4): the gold rings of the cards on screen (`GET /api/v1/trackers/card-marks`); unknown ids are left out. */
export interface TrackerCardMarksDto {
  items: TrackerCardMarkDto[];
}

/** One card's ring: the trackers it is read on (as the listing's `trackerRead`), or null for no ring. */
export interface TrackerCardMarkDto {
  id: string;
  trackerRead?: string[] | null;
}

export interface TrackerSeriesSummaryDto {
  seriesId?: string | null;
  rows: TrackerSeriesRowDto[];
  /** 1.44.0: why reading in this folder is not synced for the caller, or null when it is. */
  notSynced?: TrackerNotSynced | null;
}

/** 1.44.0: why a folder's reading does not reach the caller's trackers. */
export type TrackerNotSynced = 'PrivateLibrary' | 'Doujinshi' | 'SwitchedOff';

// ---- 1.43.2: the Tracking list's Select mode (replaces "Send all") ----

/** What a batch applies to each selected series. */
export type TrackerBatchAction = 'FromTracker' | 'ToTracker' | 'SyncNow' | 'DontSync' | 'SyncAgain' | 'VolumesFromChapters';

/** Why a batch left a selected series as it is. */
export type TrackerBatchSkip =
  | 'NotChecked'
  | 'NotAhead'
  | 'NoId'
  | 'DontSync'
  | 'LeftAsIs'
  | 'NotOnList'
  | 'NotListed'
  | 'AlreadyOff'
  | 'AlreadyOn'
  | 'RetryLater'
  | 'VolumesUpToDate';

/** `POST /api/v1/trackers/{slug}/entries/batch`: one action for up to 100 of the caller's series. */
export interface TrackerBatchRequest {
  action: TrackerBatchAction;
  seriesIds: string[];
}

export interface TrackerBatchSkipCountDto {
  reason: TrackerBatchSkip;
  count: number;
}

/** The answer of a batch: counts, and the rows of the series it was given that the caller can open. */
export interface TrackerBatchResultDto {
  done: number;
  skipped: number;
  failed: number;
  capReached: boolean;
  /** Series not reached because the batch stopped (the daily cap, or the account can no longer sync). */
  notReached: number;
  /** "Set progress from <tracker>" only: archives marked read now / already read. */
  marked: number;
  alreadyRead: number;
  /** The account cannot sync any more: why the batch stopped. */
  stoppedCode?: string | null;
  skips: TrackerBatchSkipCountDto[];
  rows: TrackerSeriesRowDto[];
}

/** One series of "Select all in this chip" and which batch actions apply to it. */
export interface TrackerSelectableSeriesDto {
  seriesId: string;
  fromTracker: TrackerActionDto;
  toTracker: TrackerActionDto;
  canSync: boolean;
  dontSync: boolean;
  /** 1.44.0: as the row's. */
  volumesFromChapters?: number | null;
}

/** `GET /api/v1/trackers/{slug}/series/ids?filter=&q=`: every series matching the chip + search (at most 2000). */
export interface TrackerSelectableSeriesListDto {
  items: TrackerSelectableSeriesDto[];
  totalCount: number;
  truncated: boolean;
}

// --- 1.45.0 lane F: the admin creator API (`/api/v1/admin/metadata/creators`, admin only, cookie + CSRF) ---

/** One spelling of a canonical creator and where it came from. */
export interface CreatorNameDto {
  name: string;
  /** record, providerAuthor, comicInfo, declared or admin. */
  source: string;
  /** latin, cjk, hangul or other. */
  script: string;
}

/**
 * A canonical creator (`GET /api/v1/admin/metadata/creators/{id}`). Asked by a merged creator's id, the answer is the creator it was
 * merged into with `redirectedFrom` = the id asked for (replace the URL).
 */
export interface CreatorDto {
  /** cr_... */
  id: string;
  displayName: string;
  /** provider, mostUsed or admin. */
  displayNameSource: string;
  names?: CreatorNameDto[];
  /** mangaupdates:<author id>, sorted; empty for a name-only creator. */
  providerIds?: string[];
  mergedFrom?: string[];
  /** The creator's tag value (fv_...) for `/search?f=creators:<id>`, null while no work is indexed. */
  valueId?: string | null;
  /** Indexed works crediting it (all libraries). */
  works?: number;
  redirectedFrom?: string | null;
}

/** `GET /api/v1/admin/metadata/creators?q=&limit=`: live creators whose spellings contain the query. */
export interface CreatorSearchResultDto {
  items?: CreatorDto[];
}

/** `POST /api/v1/admin/metadata/creators/{id}/merge`. */
export interface MergeCreatorRequest {
  intoId?: string | null;
}

/** `POST /api/v1/admin/metadata/creators/{id}/split`: the chosen provider ids and spellings move to a new creator. */
export interface SplitCreatorRequest {
  providerIds?: string[] | null;
  names?: string[] | null;
}

/** `PUT /api/v1/admin/metadata/creators/{id}/display-name`: null or blank clears the admin name. */
export interface SetCreatorDisplayNameRequest {
  displayName?: string | null;
}

/**
 * 1.47.0 (owner decision 10a): MangaDex records the latest-upload sweep stopped finding (taken down), from stored rows only - no
 * request, no fallback lookup. Admin page only (Metadata Manager, Runs tab).
 */
export interface TakenDownRecordsDto {
  /** How many records are missing now (`items` holds at most `limit`, oldest first). */
  total: number;
  limit: number;
  items: TakenDownRecordDto[];
}

/** One MangaDex record the sweep stopped finding. */
export interface TakenDownRecordDto {
  recordId: string;
  title: string;
  /** The first sweep of the current run that left the record out of MangaDex's answer. */
  since: string;
  /** The last sweep that still found it, or absent when it never did. */
  lastSeen?: string | null;
  /** How many sweeps in a row left it out. */
  sweeps: number;
  /** The series here that use the record (a few; see `moreSeries`). */
  series: TakenDownSeriesDto[];
  moreSeries?: number;
}

/** A linked series folder whose MangaDex record is missing. */
export interface TakenDownSeriesDto {
  nodeId: string;
  libraryId: string;
  displayName: string;
}

// --- What's new (1.53.0, admin only) ---

/**
 * `GET /api/v1/admin/whats-new[?current=true]`: the running version (`major.minor.patch`) and the release-note sections the admin has
 * not seen yet (or, with `current=true`, the running version's section), newest first. Text only - inline formatting arrives as flagged
 * parts; a link is always an in-app path.
 */
export interface WhatsNewDto {
  current: string;
  sections: WhatsNewSectionDto[];
}

/** One released version's notes. */
export interface WhatsNewSectionDto {
  version: string;
  /** `yyyy-MM-dd`, or absent when the heading has none. */
  date?: string | null;
  groups: WhatsNewGroupDto[];
}

/** One `### Name` group (Added, Changed, Fixed ...). */
export interface WhatsNewGroupDto {
  name: string;
  items: WhatsNewItemDto[];
}

/** One bullet as a run of inline parts. */
export interface WhatsNewItemDto {
  parts: WhatsNewInlineDto[];
}

/** A run of text: bold, code, or a link to an in-app path (`/admin`). */
export interface WhatsNewInlineDto {
  text: string;
  bold?: boolean;
  code?: boolean;
  link?: string | null;
}

/**
 * What a recommendation's reason is about (1.53.0). 1.55.0: `SameFolder` / `SameLibrary` - "More like this" for a series with nothing to
 * compare (no authors, tags or genres).
 */
export type RecommendationReasonKind = 'Creator' | 'SharedValues' | 'Relation' | 'CommunityScore' | 'SameFolder' | 'SameLibrary';

/** Why a pick appears (1.53.0): one line - "Same author: ...", "Like <series>: horror, school life", "Sequel of <series>". */
export interface RecommendationReasonDto {
  kind: RecommendationReasonKind;
  display: string;
  /** The seed series the reason names (its card's node); absent for a creator. */
  relatedNodeId?: string | null;
}

/** One pick (1.53.0): the card of its best visible location, enriched like a browse card, and its reason. */
export interface RecommendationDto {
  node: CatalogNodeDto;
  reason: RecommendationReasonDto;
}

/** `GET recommendations` (Home "Recommended for you") and `GET nodes/{nodeId}/similar` ("More like this"), 1.53.0. */
export interface RecommendationsDto {
  items: RecommendationDto[];
}
