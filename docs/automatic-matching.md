# Automatic matching and Metadata Manager

This admin guide covers manual identification, background automatic matching, folder Content rules, and the **Metadata Manager** page. For what readers see (Info panel, tags, community scores, collections, and artist folders), see [Series information](series-information.md). For provider specifics, data sent, and consent, see [Metadata providers & consent](metadata-providers.md).

## Identify a series (admins)

Before looking anything up, enable **Fetch series information from the web** under [Admin settings](#admin-settings) and turn on the library's **Fetch** switch.

1. Open **Identify…** from the panel/series page **Admin** menu, the **Identify…** top-bar button inside an unlinked folder, **Series > Identify…** in browse selection mode, or from a row in [Review](#review).
2. Choose **Search on: MangaUpdates | Grand Comics Database | MangaDex** (defaults to Grand Comics Database for comic-looking folders, otherwise MangaUpdates; use MangaDex for titles MangaUpdates does not list).
3. Search or paste a direct URL/id:
   - Edit the suggested search text (cleaned folder name, trailing `[English Title]`, or ComicInfo series, stripped of site watermarks like `Read Online`) and press **Search**. **Hide doujinshi & novels** is on by default (off under folders marked **Doujinshi & adult one-shots**).
   - Or paste a direct URL/id and press **Look up**: MangaUpdates (`https://www.mangaupdates.com/series/...`, `mu:51239621230`, `mu:njeqwry`), Grand Comics Database (`https://www.comics.org/series/4347/`, `gcd:4347`), or MangaDex (`https://mangadex.org/title/...`). Only the id is sent.
   - If `ComicInfo.xml` already embeds a MangaUpdates or GCD series link, **Use it** previews it directly.
4. Results are ranked **Strong**, **Possible**, or **Weak** (showing any matched alternative title). Select **Preview** to compare your folder against the record (item counts, tall-strip detection, declared type, year, type warnings).
5. Select **Link** to store the record and cover (**Undo** restores the previous state).

**Batch actions from browse:**
- **Identify one by one…:** Select two or more folders or archives in browse to step through Identify sequentially (**Link**, **Skip**, or **Stop**). Each item gets its own chosen record — ideal for linking loose archives inside **Don't match** or **Collection about** folders.
- **Re-run matching:** Re-queues selected unlinked items for automatic matching (skips items already linked, marked **Don't match**, or inside a decided parent folder).
- **Refresh** (in a linked item's **Admin** menu) re-fetches the record on demand; **Unlink** removes the link and restores parent inheritance.

## Automatic matching

**Automatic matching** is a single server-wide switch (off by default, with its own consent) applying to every library whose **Fetch** switch is on.

- **What gets matched:** After scans, MangaPixer classifies new or updated folders from their names and contents: series folders (including `Volumes/` / `Chapters/` / `Season N/` subfolders), one-shots, loose archives next to folders, or collections/artist folders (matched archive by archive, keeping numbered groups like `Title 1` / `Title 2` together). Category folders (`Manga`, `Comics`, author folders of series) are never linked themselves. Unclear folders wait in **Needs review**.
- **Auto-detected artist folders:** Recognized automatically when most archives share the folder's creator tag (`[Artist] Title`, `[Circle (Artist)] Title`) or when the folder name matches a creator of an already-linked series (including stored pen names). Unlike manually marked [Artist folders](series-information.md#artist-folders), auto-detected ones require that artist to be listed on a record before auto-linking.
- **Names & author hints:** Numbered chapters with titles (`Title 025 Chapter Name`) stay one series. Author hints in brackets/parentheses or separators (`Title [Author]`, `Title by Author`, `Author - Title`) favor matching records (including stored [Artists' other names](metadata-providers.md#artists-other-names)) without auto-linking on author alone.
- **Dated doujin names:** For patterns like `[Artist] [2023-05] Character (Tag) (Title)` (with or without leading `[`), the last non-release parenthetical group is treated as the title, other groups as tags, and outside text as character fallback (character matches always wait in **Needs review**).
- **Subtitles & series families:** Subtitle variants (`Title: Subtitle`) rank above plain `Title`, and main stories vs. spin-offs/sequels in the same family wait together in **Needs review** when only the subtitle distinguishes them. Title numbers like `Level 99` are not mistaken for sequel numbers. On a tie, the second search page is also read.
- **Volume & chapter counts:** Folders holding far more volumes or chapters than the record reports go to **Needs review** (comparing highest numbers so `.5` extras do not inflate counts; mixed volume+chapter folders skip count comparison).
- **Cover comparison:** When two candidates tie on title for a volume folder or one-shot, MangaPixer can download both candidate covers to compare locally against the folder's thumbnail (**Compare covers** setting; deleted immediately after). Helps rank **Needs review**, never auto-links alone, and skips chapter/webtoon folders.
- **Declared facts & category folders:** [Declared types and creators](declared-hints.md) and category parent folders (`Manga`, `Manhwa`, `Comics`, etc.) break ties without overriding stronger title evidence and are never sent externally.
- **Never matched:** Anything already linked, inside **Don't match**, or inside an already-linked series.
- **Outcomes & pacing:** Confident matches go live under **Auto-linked**; close calls go to **Needs review** (up to 5 candidates); misses go to **Unmatched** and retry after 30, 90, and 180 days. Requests are paced at ≤1 req/s (≤4 searches per work) within the shared daily budget and pause if a provider rate-limits.

### Renamed and moved folders

When a folder is renamed or moved (even across libraries) and at least 80% of its archives land in the same new folder, MangaPixer transfers its series link or **Don't match**, source precedence, reading direction, **Content**, declared facts, Volumes view setting, cover preferences, and users' stars. An automatic match to the same series on the new folder becomes **Confirmed**; differing links wait in **Administration > Move conflicts** (see [Moving series between libraries](library-layout.md#moving-series-between-libraries)). Unfollowed folder settings wait under **Missing folders** in Review for **Re-attach** or **Delete**.

### Checked again after an update

When a MangaPixer update improves matching rules, items still waiting in **Needs review** are re-checked once in the background (with Automatic matching on):

- Runs once per scoring-rule change, never touching confirmed/admin links, **Don't match**, folders in libraries with **Fetch** off, or *Reach* chips from Volumes view.
- Costs ~2–3 requests per item from the daily budget, queued behind new work.
- Existing review rows stay visible (badged *Checking again*) until replaced, or untouched if you act on them first.

### Background refresh

With **Automatic matching** on, linked series refresh by record id at your chosen hour in [Scheduled jobs](scheduled-jobs.md#how-often-series-information-is-refreshed) (default 03:00 server time, plus 4-hour catch-up checks):

- Ongoing series refresh adaptively based on release cadence (or a fixed schedule you choose); series someone is actively reading refresh every 2 days.
- Finished or long-hiatus series refresh every 3 months (configurable: 1, 3, or 6 months).
- MangaDex and MangaUpdates are also checked every few hours for new chapters so active series refresh promptly (see [Checking for new chapters](scheduled-jobs.md#checking-for-new-chapters)).
- Only record ids are sent, counted in the daily budget; covers re-download only when changed.

## Folder Content

Automatic matching excludes doujinshi by default so fan works do not crowd out official series. To override this per folder (via **Admin > Content** or browse **Series > Content**):

- **Auto** (default): excludes doujinshi.
- **Doujinshi & adult one-shots:** includes doujinshi in automatic matching below this folder and unticks **Hide doujinshi & novels** in Identify.
- **Not doujinshi:** excludes doujinshi even below a folder marked **Doujinshi & adult one-shots**.

Changing Content inherits down the tree (use **Inherit (clear)** to remove a folder's override) and automatically re-queues undecided **Needs review** / **Unmatched** items below it (asking confirmation if >200 items).

<a id="series-metadata-page-admins"></a>
## Metadata Manager page (admins)

Open **Metadata Manager** from the account menu (which badges pending review/report counts). A summary header shows pending reviews, open reports, daily budget usage, and automatic matching status across four tabs: **Settings**, **Review**, **Flags**, and **Runs**.

### Admin settings

Under the **Settings** tab:

- **Show series information:** Global and per-library visibility switch (keeps data stored).
- **Fetch from the web:** Off by default; requires accepting the consent text (viewable anytime via **What is sent?**). Turning it on sends nothing by itself.
- **Daily request budget:** Shared daily cap across all providers (default `5000`, resets midnight server time), showing current usage, rate-limit status, and last error.
- **Automatic matching:** Global opt-in with its own consent text; applies to libraries with **Fetch** enabled.
- **Per-library controls:** **Fetch**, **Show**, **Precedence**, **Match now**, and **Delete fetched data**.
- **Allowed sites**, **Volume covers**, **Artists' other names**, and **Matching thresholds** (below).
- **Stored data:** Shows local `ComicInfo.xml` scan progress and offers **Delete all fetched web data** (keeps **Don't match**, artist folders, and local ComicInfo) and **Delete stored MyAnimeList scores**.

Set `Metadata__NetworkDisabled=true` in server configuration to block all metadata network requests regardless of UI settings (see [Configuration](configuration.md#settings-stored-in-the-app)).

### Automatic matching settings

- **Match now** (per library): Previews local estimates (folder count, approximate requests and days at current budget) before queuing. Offers **Also retry folders that found no match before** and **Review everything once** (holds every first-run result in Needs review before anything goes live).
- **Compare covers** (on by default): Enables tie-breaker cover comparison during matching and post-link volume-cover verification against your preferred language (moving clearly mismatched automatic volume links to **Needs review** with a *Cover differs* chip; never touches confirmed links, chapter folders, or webtoons).
- **Search MangaDex when MangaUpdates finds nothing** (on by default; `Metadata__AutoMatch__MangaDexFallback=false` disables): Falls back to MangaDex for unmatched non-comic folders outside collections, always placing proposals in **Needs review** (see [Series only on MangaDex](metadata-providers.md#series-only-on-mangadex)).
- **Advanced: matching thresholds** (with **Reset to defaults**):
  - **Auto-link title score** (`85–99%`, default `92%`)
  - **Lead over the runner-up** (`5–30%`, default `10%`)
  - **Review floor** (`40–90%`, default `60%`)

### Review

The **Review** tab shows matcher results with library filters and counts:

- **Needs review:** Close calls with reason chips (*Close second*, *Count*, *Year*, *Type*, *Related series*, *Author*, *Cover differs*, *Spin-off or main story?*, *Series family*, **MangaDex**, duplicate counts).
  - **Later:** Moves hard cases to the bottom (persisted server-wide for all admins) with **All / To review / Later** filters.
  - **Same author & same folder grouping:** Shows **N more by Circle Name** / **N more in Folder** chips (key `g`) and an **Authors** dropdown so whole circles or folders can be bulk-handled together.
  - **Series families:** Groups related candidates (*Main story*, *Spin-off*, *Sequel*, etc.) together so spin-offs are not mislinked.
- **Auto-linked:** Links applied automatically (**Confirm**, **Change…**, **Unlink**, **Don't match**).
- **Unmatched:** Works with no match yet and next retry date (includes the same author/folder grouping and `g` shortcut).
- **Don't match** & **Confirmed:** Manually decided items.
- **Collections:** Lists all [Collection about](series-information.md#collections-about-a-series) and [Artist folders](series-information.md#artist-folders).
- **Missing folders:** Orphaned settings from moved/split folders with **Re-attach to…** (across libraries) or **Delete**.

**Side-by-side covers & shortcuts:** Every review row compares **Yours** next to the **Selected** candidate's cover (hover/tap to enlarge; expanding other candidates with `e` loads their covers on demand). Bulk actions support **Undo** before committing. Keyboard shortcuts: `j`/`k` navigate, `a` accept, `f` accept as collection, `r` artist folder, `d` Don't match, `i` Identify, `l` Later, `g` group by author, `c` confirm, `u` unlink, `x` select, `e` expand covers.

### Flags

Lists readers' [wrong-series reports](series-information.md#reporting-a-wrong-series) (open auto-linked reports first) with **Re-identify…**, **Unlink**, **Don't match**, and **Dismiss**, plus **Resolved** and **All** views.

### Runs

Displays live matching status, queue count, **Cancel**, run history (folders tried, auto-linked, review, unmatched, failed, requests used), and **Auto links changed by an admin** (local accuracy metric). Also surfaces **MangaDex records taken down** when the new-chapter check notices a linked MangaDex record is no longer returned.
