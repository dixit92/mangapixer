# Features

Everything MangaPixer does today, by area. The [README](../README.md) has the short version; the links below lead to detailed guides.

## Library and browsing

- **Folder-native views:** Browse your folder hierarchy in **Card** view (with card-size slider) or **List** view (with list-columns slider); view sizes are stored per device.
- **Sorting & filtering:** Sort by Name (natural numeric order, ascending/descending), Recently added, Recently read, Recently updated (ranks folders by newest archive), **My rating**, or **Server rating** (when shared ratings are enabled). Filter by read state (**Reading / Read / Unread**), **Hide empty folders**, **Favorites only**, and **Completion** (**Have it all**, **Finished, missing some**, **Everything so far**, **Missing some**, **Can't tell**). See [Library layout](library-layout.md).
- **Adaptive jump rail:** Appears at every folder level and stays active under filters, adapting automatically to letters, round chapter/volume number ranges, leading doujinshi bracket tags (`[A`…`[Z`), folders vs. files (20+ each), and time chips (**Today / This week / This month / This year / year**) under date sorts — with bi-directional infinite scroll and a right-edge touch scrub strip on phones.
- **Favorites page:** Full library controls (card/list, sizing sliders, sorts including Recently favorited and Recently read, read-state/kind/rating/library filters, A-Z jump rail, and **Group by library**), saved per device. See [Search and favorites](search-and-favorites.md#the-favorites-page).
- **Bulk selection:** Multi-select with Shift/Ctrl ranges and touch long-press to mark items read/unread, favorite, rate, or apply admin folder actions in bulk.
- **Search & quick results:** Typo-tolerant multi-word search (in any order, accent- and punctuation-insensitive, exact `"phrases"`, `-word` exclusions, `6` → `006` and `12` → `v12`/`ch12`, words split across folder and archive names, parent-folder context lines, and alternative-title **Series matches**). Instant **quick results while you type** in the top bar (desktop/tablet) and Search page (all devices), with field autocompletion (`creator:`, `tag:`, `genre:`, `rating:`, `is:read`, `library:`, `year:`) and read-state filters. See [Search and favorites](search-and-favorites.md#search).

## Reader

- **Four reading modes:** Paged left-to-right, paged right-to-left (manga), adaptive double-page spreads, and continuous vertical webtoon scrolling. Admins set defaults per library or folder (assisted by local **Reading mode suggestions**), and users can override per archive or device.
- **Smart double-page spreads:** Automatically displays single pages in narrow portrait, keeps wide spreads whole, shows both page numbers, and lets anyone shift spread pairing (`o` or `d`) anywhere in an archive — saved server-wide for that file.
- **Image quality & GPU upscaling:** Server-side downscaling to screen resolution with selectable filters (**Sharp**, **Balanced**, **Soft**) to keep line art and screentones clean, plus client-side upscaling on your device's GPU: **Crisp** (AMD FSR 1, default, works over plain HTTP) and **Enhance** (Anime4K, **Efficient** or **Max quality**, WebGPU over HTTPS with automatic WebGL2 fallback over LAN HTTP).
- **Controls & navigation:** Grouped **Display** and **Quality** menus, direction-aware tap zones and swipes, full-height edge taps in vertical mode, mouse-wheel page turning, draggable page scrubber, **Jump back** after slider/bookmark/Home/End jumps (plus accidental iPad swipe-up protection), per-page **Retry** error recovery across all modes, interactive help overlay (`?`), configurable page-turn animations (**Slide / Reveal / None**), double-tap fullscreen, auto-advance between archives, and ahead/behind page prefetch. See [Reader](reader.md).

## Series information

- **Local & optional web metadata:** Reads `ComicInfo.xml` locally (nothing leaves your server). Optionally links series via **Identify** or background **Automatic matching** to [MangaUpdates](https://www.mangaupdates.com), [MangaDex](https://mangadex.org) (volume covers, volume lists, and series not yet on MangaUpdates), [Grand Comics Database](https://www.comics.org) (comics & graphic novels), [AniList](https://anilist.co) (chapters per volume), and [Wikipedia](https://en.wikipedia.org) (volume lists) — all off by default. See [Series information](series-information.md), [Automatic matching](automatic-matching.md), and [Metadata providers](metadata-providers.md).
- **Info panel, hover cards & series page:** Cards with metadata show an **(i)** badge (plus mouse hover summaries) opening the Info panel and full series page — also accessible directly from the reader.
- **Clickable tags & tag search:** Browse and combine **creators** (auto-joined across spellings, admin merge/split), **genres**, **Tags** (MangaUpdates categories + ComicInfo tags), **magazine**, **publisher**, **year**, **type**, and **Fan works of** with AND / OR / NOT, **Refine** counts, and typed search syntax.
- **Volumes view, Missing report & Completion:** Groups chapters into volume stacks (using MangaDex/Wikipedia lists, local page-fingerprint matching of chapters inside volume files, or clean chapter order for webtoons/manhwa), stacks collected tankoubon stories, tracks missing volumes/chapters in your language, supports custom edition volume counts (Omnibus/Deluxe), and lets you stop tracking completion without unlinking. See [Volumes view](volumes.md), [Missing report](missing-report.md), and [Completion](official-releases.md).
- **Review & special folders:** **Metadata Manager** queues uncertain matches under **Needs review** with side-by-side cover comparison, **Later** deferral, circle/artist and folder grouping, series-family grouping, **Wrong series?** reader reports, **Collection about** (fan works/doujinshi), **Artist folders** (with on-demand MangaUpdates author lookup and stored pen names), **Match folders by name**, and batch **Identify one by one…**.

## Home, ratings, recommendations & tracking

- **Customizable Home page:** **Continue reading**, **Recommended for you**, **Favorites**, **New chapters** (stacked per series folder with configurable window and count), and your **Libraries** grid — reorderable per account in **Settings > Home**.
- **Per-user state & themes:** Independent reading progress, sticky read marks, bookmarks, read-state transfer when volume archives replace chapter files, and per-user themes (**Dark**, **Light**, **Black**, **Sepia**, **System**) with custom accent color synced across devices.
- **Ratings & shared averages:** Personal half-star to 5-star ratings on any series or archive (sortable, filterable, searchable with `rating:4`), plus optional admin-enabled **Shared ratings** showing an anonymous server average and count (never who rated what; Private libraries excluded; user opt-out). See [Ratings](ratings.md).
- **On-server recommendations & community scores:** **Recommended for you** on Home and **More like this** on series pages are computed entirely on your server from your ratings, favorites, and finished series with one-line explanations (falling back to same-folder / same-library neighbours for series without tags or ComicInfo), enhanced by web **community scores** from MangaUpdates, MangaDex, and (when allowed) MyAnimeList. See [Recommendations](recommendations.md).
- **Optional tracker sync:** Per-user sync of reading progress (including split chapters and volume-count catch-up) and opt-in score sync with your own **MyAnimeList** or **MangaUpdates** account — off until an admin enables it, never lowering tracker counts without confirmation. See [Tracker sync](tracker-sync.md) and [Tracker setup](tracker-setup.md).

## Multi-user, privacy and access

- **No default credentials:** First-run setup creates the initial admin account and locks itself once any user exists.
- **Roles & library access:** Admin and reader accounts, per-library grants, and 48-hour single-use activation links for user onboarding.
- **Private libraries & Incognito:** Each user can mark libraries as private; Incognito (default on every new session) hides them from Home, browse, jump rail, Info panels, Favorites, Tracking, and Search.
- **Hardened auth:** Login rate limiting, CSRF protection, forced password changes, per-user session revocation, and last-admin protection.

## Administration and operations

- **Web library management:** Add, rename, customize icons, and remove libraries (metadata-only removal; files untouched) using a media-root-confined picker.
- **Scheduled & token-triggered scans:** Per-library Auto-scan schedules (hourly, every 6 hours, daily, weekly, or off), manual scan/cancel controls, and scan requests from companion apps via [API tokens](api-tokens.md#request-a-library-scan).
- **Performance controls:** Configure media workers, page cache size, and background throttling while someone is reading (**Pause / Slow / Normal**) so active readers always get priority.
- **Persistent thumbnails & compressed backups:** WebP thumbnails survive restarts and cache clears. Rotating gzip-compressed SQLite backups (daily, 7 kept by default, configurable custom folder) plus pre-migration/pre-restore safety snapshots and atomic validated restore.
- **Companion API & YACReader import:** Scoped read-only [API tokens](api-tokens.md) and [metadata export](metadata-export.md) (links, volume lists, completion, duplicates, editions, MangaDex release info — names only, never paths) for tools like MangaList; one-click read-progress import from YACReader databases.
- **Diagnostics, PWA & mobile ergonomics:** Runtime log-level controls, diagnostics export, health endpoints (`/health`, `/health/ready`), OpenAPI spec (`/openapi/v1.json`), **What's new** admin release notes after updates, Home Screen PWA install support, 40 px+ touch targets, accessible icon labels, and mobile Back-gesture handling for menus and dialogs.

## Supported formats

| | Formats |
|---|---|
| Archives | ZIP (`.cbz`, `.zip`), RAR 4 and RAR 5 (`.cbr`, `.rar`) |
| Page images | JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF |

Archives are read in place by a managed library (no external `7z` or `unrar` binary), and pages are decoded in a separate, supervised worker process so a malformed file cannot take the server down. Not supported yet: **solid RAR and 7-Zip archives** (scanned and listed, but the reader cannot open them; repack them as `.cbz`), PDF, EPUB, CBT, and folders of loose images. Details: [Supported archive formats](library-layout.md#supported-archive-formats).
