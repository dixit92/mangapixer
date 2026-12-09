# Privacy and security

What MangaPixer keeps to itself, what it can send when an admin allows it, and how to report a vulnerability.

## Core guarantees

- **No telemetry, analytics, or phone-home.** Fonts and icons are bundled and served by your own server — never loaded from a CDN.
- **Three optional internet features, all off by default and admin-gated:**
  1. The **Update Checker** (GitHub Releases)
  2. **Series information from the web** (MangaUpdates, Grand Comics Database, MangaDex, AniList, Wikipedia; plus MyAnimeList community scores while MyAnimeList is allowed under Trackers)
  3. **Tracker sync** (per-user opt-in to MyAnimeList or MangaUpdates)
- **Ratings and recommendations stay on your server.** Shared ratings are off until an admin turns them on and show only an average and count (never who rated what; Private libraries never count; every user can opt out). **Recommended for you** and **More like this** are computed locally on your server.
- **Privacy-preserving logs and APIs.** Logs never contain file/folder paths, titles, passwords, tokens, cookies, or client IP addresses — only IDs, counts, timings, and sanitized error codes. Reader-facing API responses never expose filesystem paths.
- **Read-only source media.** Enforced both in code (no write operations) and by `:ro` container mounts.
- **No default credentials.** The first admin account is created via the first-run setup screen, which refuses requests once any user exists.
- **Scoped API tokens.** Admin-created tokens can only read `/api/v1/export/` (and optionally request a full library scan when ticked), are stored as SHA-256 hashes, and are never logged or shown after creation (see [API tokens](api-tokens.md)).
- **Sensitive session keys.** Session cookies use ASP.NET Core Data Protection keys stored in `<DataRoot>/keys`; treat your data volume as sensitive.

## What leaves your server

Out of the box, **nothing**. Every optional outbound feature is off by default and controlled by an admin (and, for tracker sync, individually by each user):

| Feature | Default | Trigger | Hosts contacted | Data sent | Kill switch / removal |
| --- | --- | --- | --- | --- | --- |
| **Update Checker** | Off | Daily check | `api.github.com` | Generic `User-Agent` only (no server/user info) | Toggle in Administration |
| **Web lookups (manual)** | Off | Admin clicks Search, Preview, Link, Refresh, Author lookup | Allowed sites (`mangaupdates.com`, `comics.org`, `mangadex.org`, `anilist.co`, `wikipedia.org`, `wikidata.org`) | Confirmed search text or record/author IDs + fixed `User-Agent` | Toggle in Metadata Manager, remove per site, or `Metadata__NetworkDisabled=true` |
| **Automatic matching & companions** | Off | Background after scans / schedule (separate consent) | Same allowed sites | Cleaned folder/work names (never paths/file lists), record IDs, cover language filters, `User-Agent` | Toggle in Metadata Manager or `Metadata__NetworkDisabled=true` |
| **Community scores** | Off (needs Automatic matching) | Background refresh / 6h–monthly cadence | `api.mangaupdates.com`, `api.mangadex.org`, `api.myanimelist.net` (only while MAL tracker allowed) | Linked record IDs only (and MAL app client ID for MAL) + `User-Agent` | Toggle Automatic matching / disable MAL tracker / **Delete stored MyAnimeList scores** |
| **Tracker sync** | Off | User finishes/marks read (or rates with opt-in score sync) | `api.myanimelist.net` (`myanimelist.net` for sign-in), `api.mangaupdates.com` | Tracker series ID, chapter/volume counts, status, optional dates/score, user token, `User-Agent` | Admin toggle, user disconnect, or `Trackers__NetworkDisabled=true` |

**Never sent by any feature:** filesystem paths, file lists, other users' data, page positions, wrong-series report notes, declared facts, cookies, or any instance identifier. All fetched metadata and cover art are stored on your server so readers' browsers never contact external providers. (When an admin clicks an external title link in Review or a user clicks a tracker link, the browser opens it in a new tab with no referrer; MangaPixer itself makes no request.)

### MangaUpdates: series lookups and automatic matching

- **Manual lookups** (**Fetch series information from the web**, after consent and per-library **Fetch**): sends only the search text the admin confirms (in Identify or ticked under **Search the web for the rest** in Match folders by name), MangaUpdates record numbers, the fixed excluded-type filter when **Hide doujinshi & novels** is ticked, and the fixed `User-Agent` to `api.mangaupdates.com` and `cdn.mangaupdates.com`.
- **Automatic matching** (separate consent): sends the cleaned name of new series folders or standalone works (and for works inside a **Collection about** folder, `<Series Title> dj - <Title>` using the linked MangaUpdates title — never a folder or file name) without prior review, refreshes linked series by record id, and may retry unmatched works (30/90/180 days) or re-check **Needs review** items once after rule updates. Nothing inside **Don't match** is ever sent.
- **Compare covers** (part of Automatic matching): when two records tie on title for a volume folder or one-shot, downloads both candidate covers from `cdn.mangaupdates.com` to compare locally and deletes them immediately.
- Every request shares the daily request budget and paces at ≤1 request/second in the background. `Metadata__NetworkDisabled=true` switches off all metadata networking regardless of UI settings. See [What is sent](metadata-providers.md#what-is-sent).

Series data fetched from the web is provided by [MangaUpdates](https://www.mangaupdates.com) and credited wherever shown.

### Allowed sites and AniList

MangaPixer contacts only the **allowed sites** listed in **Metadata Manager > Settings**: MangaUpdates, the [Grand Comics Database](https://www.comics.org), [MangaDex](https://mangadex.org), [AniList](https://anilist.co), and [Wikipedia](https://en.wikipedia.org). Removing any site immediately blocks all requests to it.

- **AniList** (`graphql.anilist.co`) is asked only for chapters-per-volume totals — on admin click in the Missing report, or in the background (with Automatic matching on) when MangaDex has no volume list.
- It sends only the AniList record number (if known) or the already-linked MangaUpdates title (never a folder or file name), a fixed `"manga, not novels"` filter, and the fixed `User-Agent`.
- Whenever an update changes allowed sites or what is sent, fetching pauses until an admin accepts the updated consent text ([After an update: accept again](metadata-providers.md#after-an-update-accept-again)).

### MangaDex: volume covers, volume lists and series records

[MangaDex](https://mangadex.org) (`api.mangadex.org`, `uploads.mangadex.org`) is used in two ways:

1. **Companion for MangaUpdates-linked series:** reads volume-to-chapter lists (overall and preferred language, including takedown status), official store/source URLs (stored for metadata export; never fetched by MangaPixer), and 512 px volume covers (re-encoded and stored locally). Uses only the linked MangaUpdates title/aliases and accepts a MangaDex match only when MangaDex links back to that same MangaUpdates id (or an admin chose it).
2. **Standalone series record (when not on MangaUpdates):** when an admin picks MangaDex in Identify (confirmed text or pasted id), or under Automatic matching when **Search MangaDex when MangaUpdates finds nothing** is enabled (≤2 cleaned-name searches for non-comic works outside collections, always held under **Needs review**).

- **Background volume covers:** Controlled by **Volume covers from the web** (`Metadata__AutoMatch__VolumeCovers=false` disables). Downloads volume 1 (or main cover) and covers for held/estimated volumes in your preferred or original language.
- **No identifying headers:** Sends only the search text/ids, fixed content-rating and `includes` parameters, language filters, and fixed `User-Agent` (no `Via` header, no cookies).
- Removing MangaDex from allowed sites stops all requests immediately; stored covers remain until you click **Delete stored volume covers**.

### Grand Comics Database: comics and graphic novels

The [Grand Comics Database](https://www.comics.org) (`www.comics.org`, `files1.comics.org`) handles comics and graphic novels (folders with comics signs, or whenever picked in Identify).

- Sends only confirmed search text (or cleaned comics folder name under Automatic matching), an optional start year from the name, GCD record numbers, and the fixed `User-Agent` (no account or key).
- Cover thumbnails are used only during preview or transient tie-breaker comparison and are never saved as covers.
- Paced at ≤25 requests/hour within the daily budget. Credited `"Grand Comics Database (comics.org), CC BY-SA 4.0"`.

### Wikipedia: volume lists

[Wikipedia](https://en.wikipedia.org) (`en.wikipedia.org`, `www.wikidata.org`) is used only as a companion for MangaUpdates-linked series whose MangaDex volume list has gaps — never for matching folders.

- Sends only the linked MangaUpdates record number (to Wikidata) and resolved/English article titles (never folder or file names), fixed query parameters, and the fixed `User-Agent`, one request at a time.
- Stores only volume/chapter numbers, release dates, ISBNs, page title, and revision id, credited to Wikipedia with a link.

### MangaUpdates author pages: artists' other names

Only when an admin clicks **Look up the rest** under **Artists' other names** (never automatic):

- Sends `GET https://api.mangaupdates.com/v1/authors/<number>` with only the author id and fixed `User-Agent` (1 req/s, counted in daily budget, cached 180 days).
- Stores only alternate/pen names locally; removed by **Delete all fetched web data**.

### MangaUpdates author search: finding an artist

Only on explicit admin click in **Find on MangaUpdates** (Artist folder dialog) or **Search MangaUpdates for the rest** (Match folders by name; ≤50 per run at 1 req/s, never automatic):

- Sends `POST https://api.mangaupdates.com/v1/authors/search` with `{"search": "<confirmed text>", "page": 1, "perpage": 10}` and the fixed `User-Agent`.
- Candidates are shown transiently (in memory for 1 hour) and never stored unless you pick one and press **Mark** (which saves the author id as an admin decision).

### MangaDex and MangaUpdates: noticing new chapters

With **Automatic matching** on, MangaPixer periodically checks for new releases:

- **MangaDex:** sends linked MangaDex record ids in batches of 100 (every 6 hours by default; configurable 1–6 hours in **Scheduled jobs**) to read each record's latest uploaded chapter id.
- **MangaUpdates:** reads the public daily releases list up to 4 times/day, sending only the page number. Matching against your library happens entirely on your server; only which linked records had a release is kept.

### Community scores: MangaUpdates, MangaDex and MyAnimeList

The series page and Info sheet show 0–10 community ratings with their source:

- **MangaUpdates:** read from series data already fetched (no extra request; older linked series backfill at up to 400/day with Automatic matching on).
- **MangaDex:** with Automatic matching on, sends linked MangaDex record ids in batches of 100 (`GET https://api.mangadex.org/statistics/manga?manga[]=...`, ≤every 6h, refreshed monthly).
- **MyAnimeList:** only with Automatic matching on **and** while MyAnimeList is allowed under **Trackers** with an admin-registered app: sends `GET https://api.myanimelist.net/v2/manga/<number>?fields=mean,num_scoring_users` using the MyAnimeList id from the MangaDex record (never a title search), the app's client id, and fixed `User-Agent` (no user sign-in, ≤400/day, refreshed monthly). **Delete stored MyAnimeList scores** clears them all at once.

Nothing from your library is sent (no names, paths, or files). MangaUpdates' (else MangaDex's) score is used locally as a light signal in **Recommended for you**; MyAnimeList's is display-only.

### API tokens

Admins can create [API tokens](api-tokens.md) so local companion apps (such as MangaList) can read `/api/v1/export/` and, only if **Request library scans** is ticked, trigger a full library scan (`POST /api/v1/export/libraries/{id}/scan`, rate-limited to once every 5 minutes per library).

- Tokens are ignored on every other route, tied to an active admin account, and stored only as a SHA-256 fingerprint (shown once, never logged or sent externally).
- Scan requests perform a normal read-only local scan and are recorded in the Audit trail.
- Use HTTPS if accessing MangaPixer from outside your home network.

### Tracker sync

Off until an admin enables a tracker under **Administration > Trackers** (with consent; MyAnimeList requires an app registered by the server's admin for personal use) and each user connects their own account under **Tracking** (with user consent).

- **What is sent while reading:** only the tracker's series id (MangaUpdates id, or MyAnimeList id from MangaDex / admin entry — never a title search), chapter/volume counts, status (Reading / Completed), optional start/finish dates (MyAnimeList only), the user's auth token, and the fixed `User-Agent` to `api.myanimelist.net` (`myanimelist.net` on sign-in) or `api.mangaupdates.com`.
- **Opt-in score sync:** your rating (1–10) of a linked series folder is sent only if you enable **Keep my score in step with my MangaPixer rating** and only for series already on your tracker list (single-file ratings are never sent; scores never add list entries). **Take my scores** is read-only.
- **Safety rules:** never lowers tracker counts without your click, skips Private libraries and doujinshi unless opted in per folder, and holds bulk-read / imported progress until you click **Send**.
- **Credentials & limits:** MangaUpdates passwords are sent once to obtain a token and never stored; MyAnimeList sign-in happens directly on `myanimelist.net`. Tokens are encrypted with server Data Protection keys, never logged or exported, and deleted on disconnect. Daily per-user caps (default `2000`) and `Trackers__NetworkDisabled=true` apply. See [Tracker sync](tracker-sync.md) and [Tracker setup](tracker-setup.md).

### User-Agent

Every metadata and tracker request sends `MangaPixer/<version> (+https://github.com/dixit92/mangapixer)` — identical across every instance of that version so it never uniquely identifies your server. The Update Checker sends a generic `User-Agent` to GitHub.

## Reporting a vulnerability

To report a security issue privately, see [SECURITY.md](../SECURITY.md).
