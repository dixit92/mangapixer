# Metadata providers and consent

MangaPixer contacts external metadata sites **only** when an admin enables **Fetch from the web** (and per-library **Fetch**) after reviewing the consent text. This page details the allowed providers, what data is sent, and how consent updates work.

For a full server-wide privacy summary (including tracker sync and update checks), see [Privacy and security](privacy-and-security.md).

## Allowed sites

**Metadata Manager > Settings > Web lookups** lists every approved provider with its hosts, purpose, and data sent. All approved sites are enabled by default once web lookups are turned on:

| Site | Hosts | Used for | Sent |
| --- | --- | --- | --- |
| **MangaUpdates** | `api.mangaupdates.com`, `cdn.mangaupdates.com` | Identify, automatic matching, refresh: series details, cover art, publication status, English release totals, community scores, and optional artist pen names / author search | See [What is sent](#what-is-sent) |
| **Grand Comics Database** | `www.comics.org`, `files1.comics.org` | Comics and graphic novels: Identify, automatic matching, refresh, and temporary candidate cover thumbnails | Confirmed search text (or cleaned comics folder name with Automatic matching), optional start year, and GCD record numbers |
| **MangaDex** | `api.mangadex.org`, `uploads.mangadex.org` | Volume covers, volume-to-chapter lists, community scores, new-chapter checks, and series records for titles MangaUpdates does not list | Confirmed search text / cleaned fallback folder name, linked MangaUpdates title, MangaDex record numbers, preferred & original cover languages |
| **AniList** | `graphql.anilist.co` | Chapters per volume for the [Missing report](missing-report.md#chapters-per-volume-from-anilist) and virtual volumes (on demand, or automatically when MangaDex has no volume list) | AniList record number, or the already-linked MangaUpdates title (never a folder or file name) |
| **Wikipedia** | `en.wikipedia.org`, `www.wikidata.org` | Volume-to-chapter lists, English release dates, and ISBNs when MangaDex's list has gaps | Linked MangaUpdates record number (to Wikidata) and resolved/English article title (never a folder or file name) |

Click **×** on any provider card to block it immediately (no new consent required; re-enable anytime under **Not allowed > Add back**). Removing MangaUpdates disables MangaUpdates lookups (Identify can still search GCD and MangaDex); removing MangaDex stops MangaDex searches, refreshes, and volume-cover downloads while keeping already-stored covers.

## What is sent

Requests go only to allowed provider hosts, only for libraries with **Fetch** on, and carry the fixed `User-Agent: MangaPixer/<version> (+https://github.com/dixit92/mangapixer)` (identical across every server of that version).

### To MangaUpdates (`api.mangaupdates.com`, `cdn.mangaupdates.com`)

- **Manual actions** (Identify, Preview, Link, Refresh, or ticked items in [Match folders by name](series-information.md#match-folders-by-name)): the search text you confirm or record numbers.
- **Automatic matching** (separate opt-in consent): the cleaned name of new series folders or standalone works (e.g., `"Series Title"` from `"Series Title [English Title]"`), or the `ComicInfo.xml` series name/id, plus fixed excluded types (`Doujinshi`, `Novel`, `Artbook`, `Drama CD`; omitting `Doujinshi` below folders marked **Doujinshi & adult one-shots**). Unmatched works retry at 30/90/180 days; **Needs review** items re-check once after matching-rule updates. Nothing inside **Don't match** is ever sent.
- **Tie-breaker covers** (when Automatic matching and **Compare covers** are on): downloads two candidate covers from `cdn.mangaupdates.com` (nothing from your library is sent) and deletes them immediately after local comparison.
- **On-demand artist lookups:** Author numbers when you click **Look up the rest** under [Artists' other names](#artists-other-names), and confirmed search text when you use [Find the artist on MangaUpdates](series-information.md#find-the-artist-on-mangaupdates).

### To MangaDex (`api.mangadex.org`, `uploads.mangadex.org`)

- Confirmed search text or pasted MangaDex id in Identify; cleaned folder name (at most 2 searches, never comics or collections) when Automatic matching's MangaDex fallback is enabled; MangaDex record ids for refreshes, volume lists/covers, new-chapter checks, and community scores; fixed content-rating and cover-language parameters.

### Never sent

File paths, file lists, user accounts, reading progress, wrong-series report notes, declared facts, cookies, or any instance identifier. Covers are stored locally so readers' browsers never contact external providers. Logs record only IDs, counts, status codes, and timings — never titles or search text.

MangaPixer paces requests politely (≤2 req/s to MangaUpdates, ≤1 req/s for background work, ≤25 req/hour to GCD), respects `Retry-After` / backoff responses, shares a daily budget, and caches search results in memory for an hour.

## Artists' other names

MangaUpdates lists pen names, alternate spellings, and native scripts on each author's page. Fetching them helps [Match folders by name](series-information.md#match-folders-by-name) and automatic matching recognize artist folders and pen-name tags.

- **Metadata Manager > Settings > Artists' other names** tracks how many known authors (from linked MangaUpdates series and picked artist folders in Fetch-enabled libraries) have been fetched.
- **Look up the rest** estimates request count and runtime (1 req/s, e.g., ~25 minutes for 1,500 authors), runs in the background with a progress bar and **Cancel**, and **only runs when you press the button** (never automatic).
- Sends only the MangaUpdates author id and fixed `User-Agent`, counts in the daily budget, and skips authors checked within the last 180 days.
- Stores up to 50 names per author locally (exported in [metadata export](metadata-export.md#creators) as `otherNames` and removed by **Delete all fetched web data**).

## Comics: the Grand Comics Database

For Western comics, graphic novels, and European albums, MangaPixer uses the open, volunteer-run [Grand Comics Database](https://www.comics.org) (CC BY-SA 4.0; no account or API key required):

- **Which folders:** Folders declared **Comic** or **Graphic novel**, inside a comics category folder, or carrying clear [comics signs](library-layout.md#comics-signs) are searched on GCD first (falling back to MangaUpdates if nothing fits). In **Identify**, you can switch providers with one tap.
- **What is sent:** Confirmed search text (or cleaned folder name under Automatic matching), an extracted start year when present (e.g., `Bone (1991)`), GCD record numbers, and the fixed `User-Agent` to `www.comics.org` and `files1.comics.org`.
- **Editions:** Because GCD tracks each edition/language separately, results show language and issue/book counts; automatic matching uses start year, language, page-count shape (issues vs. collected books), and ComicInfo publisher, holding ambiguous editions in **Needs review**.
- **Polite rate limit:** Capped at **25 requests/hour** server-wide (reserving 2/hour for interactive Identify) so manga queues are never blocked by comics.
- **Covers & credit:** GCD cover thumbnails are shown only during preview or transient tie-breaker comparison and are never saved as covers (comic files keep their own cover). Series info credits `"Data: Grand Comics Database, CC BY-SA 4.0"`.

## Volume covers and volume lists (MangaDex)

For series linked to MangaUpdates, MangaPixer can find the matching [MangaDex](https://mangadex.org) record (accepting it only when MangaDex links back to the same MangaUpdates series) to fetch **volume-to-chapter lists** and **volume covers**:

- **What is fetched:** Complete and preferred-language volume lists (chapter numbers only, never pages), cover lists in your preferred and original languages, and 512 px covers for volume 1 and every volume you hold (as volume files, complete chapter sets, or estimated volume stacks — falling back to main cover when no volume 1 cover exists). Covers are re-encoded and stored locally.
- **Languages:** Falls back to original-language covers until a preferred-language cover appears (rechecked on the series' [refresh schedule](scheduled-jobs.md#how-often-series-information-is-refreshed)).
- **AniList fallback:** When MangaDex has no volume list (common for webtoons), MangaPixer asks AniList for totals instead (see [Missing report](missing-report.md#chapters-per-volume-from-anilist)).
- **Manual override:** **Admin > Change MangaDex match…** lets you paste a specific MangaDex URL, mark **Not on MangaDex**, or click **Check again**.
- **Settings:** **Metadata Manager > Settings > Volume covers** controls **Volume covers from the web** (on by default; `Metadata__AutoMatch__VolumeCovers=false` disables), **Preferred language (covers and releases)** (English by default), and **Delete stored volume covers** (local only).

## Series only on MangaDex

For titles listed on [MangaDex](https://mangadex.org) but not yet on MangaUpdates:

- **Identify:** Select **MangaDex** under **Search on** or paste a MangaDex title URL. If MangaDex already links to a MangaUpdates record, the preview offers **Preview on MangaUpdates** (which adds English release totals).
- **Automatic matching fallback:** With **Search MangaDex when MangaUpdates finds nothing** enabled (`Metadata__AutoMatch__MangaDexFallback=false` disables), unmatched non-comic folders outside collections are searched on MangaDex (≤2 searches) and always held under **Needs review** with a **MangaDex** badge.
- **Capabilities:** Provides title, alternative titles, status, start year, authors, genres, description, cover, volume list, volume covers, and preferred-language latest chapter (no English publisher totals or Wikipedia list; cannot be used for **Collection about**).
- **Switch to MangaUpdates:** Once MangaDex links the title to a MangaUpdates record, **Admin > Switch to MangaUpdates** migrates all links while preserving confirmation and keeping MangaDex as the companion record.

### After an update: accept again

Whenever a MangaPixer update adds a new allowed site or a new kind of outbound request, prior consent no longer covers it. Web lookups (and Automatic matching, if its consent changed) pause automatically after upgrading and show an admin banner (**Review settings**). Review the updated text and allowed sites, remove any provider you don't want, and re-enable the switch(es) to resume.

| Consent change | What was added | Consents to re-accept |
| --- | --- | --- |
| **1.28.0** | AniList added to allowed sites (chapters per volume) | Fetch from the web |
| **1.29.0** | MangaDex added (volume covers & volume lists) | Fetch from the web, Automatic matching |
| **1.32.0** | Grand Comics Database & Wikipedia added; product `User-Agent` | Fetch from the web, Automatic matching |
| **1.38.0** | MangaUpdates author pages (Artists' other names) & Match folders by name search | Fetch from the web |
| **1.42.0** | MangaDex as a standalone series provider & automatic fallback | Fetch from the web, Automatic matching |
| **1.45.0** | MangaUpdates author search; periodic MangaDex & MangaUpdates new-chapter checks | Fetch from the web (v7) |
| **1.54.0** | Community scores from MangaDex statistics & (when MAL tracker is allowed) MyAnimeList | Fetch from the web (v8), Automatic matching (v6) |
