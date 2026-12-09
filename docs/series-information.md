# Series information

MangaPixer can show a series summary (title, description, authors, genres, tags, publication status, community scores, and cover art) for your folders and archives. The information comes from two places:

- **`ComicInfo.xml`** inside your archives — read locally during analysis; nothing leaves your server.
- **Optional web providers** (MangaUpdates, MangaDex, Grand Comics Database, AniList, Wikipedia) — off by default until an admin enables web lookups and identifies series by hand or turns on background matching.

For admin matching workflows and settings, see [Automatic matching & Metadata Manager](automatic-matching.md). For provider details, data sent, and consent, see [Metadata providers & consent](metadata-providers.md).

## Opening series information

Folders and archives with information show an **(i)** badge in the cover's bottom-left corner (on library cards, Search results, Favorites, and Home page rows):

- Selecting **(i)** opens a side panel (bottom sheet on phones); **Open series page** opens the full page.
- Folders containing multiple series (anthologies, artist folders) list those series in the panel without a single series page.
- Inside a series folder, **Info** / **Series info** in the top bar opens the panel (admins inside an unlinked folder see **Identify…** when web lookups are enabled).
- While reading, **Series info** (the **(i)** in the reader top bar, or inside **Reader options** on phones) opens the full series page and saves your reading position.
- Favorite archives and Continue reading cards inherit and display the series they belong to.

### Summary on hover

With a mouse or trackpad, resting the pointer on the cover, title, or **(i)** of an item displays a quick hover card (title, up to two alternative titles, key facts, up to three genres, and the start of the description, with a **More** link to the series page).

- Loaded from your own server only after the pointer pauses — nothing is sent to external sites.
- Follows **Show series information** (hidden when series info is turned off).
- Disabled on touch screens and keyboard focus; turn it off per account in **Settings > Series information > Show series information on hover**.

On the series page, **Sources** shows precedence (when both web data and ComicInfo exist) and links to external records (such as **"Also on: MangaDex"**), opening only when you click. Single-archive series pages offer **Read** / **Continue reading** and **Show in folder**.

## Where the information applies

A link on a folder applies to the folder and everything inside it. Individual archives (such as one-shots in an artist folder) can also be linked on their own.

- **Don't match:** Marks a folder or archive as "not one series" and stops inheritance from above. Useful for anthologies or magazines whose contents you want to link individually.
- **Collection about:** Marks a folder of fan works (such as doujinshi) *about* one series — see [Collections about a series](#collections-about-a-series).
- **Artist folder:** Marks a folder of one artist's works — see [Artist folders](#artist-folders).
- **Source precedence:** Chooses **Web first** (default) or **ComicInfo first** per library or per folder. Chapter-level details (number, volume, chapter title) always come from `ComicInfo.xml`.

These actions live in the panel/series page **Admin** menu and in the browse selection bar's **Series** menu (alongside [Folder Content](automatic-matching.md#folder-content)).

## Collections about a series

A folder can hold works **about** a series rather than the series itself (for example `Doujins/To Love Ru/` containing fan-made doujinshi by different circles). **Collection about** keeps the series context without conflating the folder with the manga:

- **Context only:** The folder's panel and series page display **Collection about** *Series* with its poster, description, and genres — but no volume/chapter totals, licensing, Missing report row, Completion status, or automatic refresh (**Refresh** in the **Admin** menu updates it manually).
- **No inheritance:** Archives inside do not inherit the series link; each archive (or numbered group like `Title 1`, `Title 2`) is matched on its own.
- **Doujin-aware matching:** Automatic matching searches works inside by their own title and by MangaUpdates' doujin naming form (`<Series Title> dj - <Title>`), preserving explicit crossover parodies and dated doujin formats.
- **Works inside linked series too:** The nearest folder rule wins, so a `Doujins/` subfolder inside a linked series can be marked as a collection without disturbing the rest of the series.
- **Content setting:** Marking a collection defaults its [Content](automatic-matching.md#folder-content) to **Doujinshi & adult one-shots** (checkbox in dialog) and queues its works when Automatic matching is on.
- **How to set:** Choose **Collection about…** from the **Admin** menu, the browse **Series** menu, or on any folder in **Needs review** / **Unmatched** (key `f`). In **Identify**, **Set as collection instead** / **Link instead** switch between modes. **Clear collection** removes it.
- **Review suggestion:** Folders in **Needs review** holding doujin-shaped archives by multiple circles whose name matches a series show **Looks like a collection about** *Series* with **Accept as collection** (`f`).

Collections appear on the **Collections** tab of [Metadata Manager](automatic-matching.md#review), survive folder renames/moves, and are logged in the audit trail.

## Artist folders

Many libraries keep one folder per artist (`Artists/Some Artist/`). While automatic matching detects obvious artist folders on its own, marking a folder explicitly as an **Artist folder** tells MangaPixer in one step:

- **Never linked as a series:** Nothing inside inherits a link; the panel displays **Artist folder** with the artist under **Declared**.
- **Declared creator hint:** The artist (defaulting to the folder name, editable, with role **Story & art**, **Story**, or **Art**) becomes the folder's [declared creator](declared-hints.md). It acts as a positive hint during matching (never a veto) without sending anything new over the network.
- **Works matched individually:** Automatic matching keeps running archive by archive inside the folder (unlike **Don't match**), and immediately queues unlinked works when enabled.
- **How to set:** Choose **Artist folder…** from the **Admin** menu, browse **Series** menu, or **Needs review** / **Unmatched** (key `r`). Bulk action **Artist folders** marks multiple selected folders using their own names. **Remove artist folder** clears the mark while keeping the declared creator (editable via **Declared facts…**).
- Listed under Metadata Manager's **Collections** tab, preserved by **Delete fetched web data** and folder moves, and exported as `ArtistFolder` in the [metadata export](metadata-export.md).

### Find the artist on MangaUpdates

In the **Artist folder** dialog, **Find on MangaUpdates** searches MangaUpdates' author index for the artist name (or folder name) so works join that author across your library even if none of their series are linked yet:

- Sends only the text in the Artist field on demand (never automatic).
- Shows up to 8 matching authors (main name, matched alias, series count, up to 3 genres, external link; no images). Nothing is saved until you select one and press **Mark**.
- Picking an author stores their main MangaUpdates name and author id so [Artists' other names](metadata-providers.md#artists-other-names) can later fetch their pen names if you choose.
- Requires **Fetch from the web** and the library's **Fetch** switch, and counts against the daily request budget.

## Match folders by name

To mark many artist folders or collections at once, select up to 200 folders in browse and choose **Series > Match folders by name…**, then **As artist folders** or **As collections**:

- **Local matching first (sends nothing):**
  - **As artist folders:** Compares cleaned folder names (and `Circle (Artist)` parts) against every creator name and stored pen name already in your server's MangaUpdates / GCD records, ignoring name order, spaces, accents, and romanization differences (`Satou` = `Sato`).
  - **As collections:** Compares cleaned folder names against full titles and alternative titles of stored series records (linked series ranked first).
- **Review before applying:** Single matches are pre-ticked; ambiguous matches let you pick or skip; unmatched folders are left alone (or optionally marked with their own name as artist folders). Existing links/marks are shown unticked unless you explicitly replace them.
- **Mark** applies all ticked items (downloading missing collection posters from `cdn.mangaupdates.com` if needed) and queues works when Automatic matching is enabled.
- **Optional web search for unmatched folders** (off until ticked):
  - **Search the web for the rest** (collections) or **Search MangaUpdates for the rest** (artist folders) shows the editable search text per unmatched folder and sends up to 50 ticked lookups at 1 req/s (stoppable anytime, counted in the daily budget). Results are offered for you to pick before pressing **Mark**.

## Search by alternative title

Linked folders, archives, and collections are searchable by any of their series' alternative titles (e.g., searching `Delicious in Dungeon` finds `Dungeon Meshi`). Matches appear in a **Series matches** row above regular Search results (up to 20 items, with `aka …` captions), supporting typo tolerance and 1–2 letter prefixes.

- Only active links (**Confirmed**, **Auto-linked**, and **Collection about**) appear — never **Don't match** or unreviewed candidates.
- Respects library permissions, Incognito / Private libraries, and **Show series information**.
- Runs entirely on your server; nothing leaves the server during search.

## Tags and tag search

The **Info** panel displays clickable tags for each folder (and library root): **creators** (with roles), **series**, **magazine**, **publisher**, **year started**, **genres**, **type**, **Fan works of**, and a **Tags** row combining MangaUpdates' top-20 categories with `ComicInfo.xml` `Tags` (normalizing case, spaces, `-`, and `_`). Each chip shows how many works you can open carry it.

- **Click to search:** Selecting a chip opens Search filtered to that tag. Selecting a chip from a result's **(i)** panel on the Search page **adds** it to the current search.
- **Combine & exclude:** Every active tag is ANDed by default. Click the toggle on a tag chip to negate it (**Not**). Use **Refine** to add another tag, join with **or** inside the same category, or exclude with `-` (**+N more** expands the full scrollable list).
- **Combine with text:** Typing words alongside tags filters titles, alternative titles, and folder names (case-, accent-, and punctuation-insensitive; `-word` excludes).
- **Creator merging:** Creators are automatically grouped across spellings, and admins can rename, merge, or split them.

### Typed search syntax

The **?** button next to the search box lists these operators (and [quick results](search-and-favorites.md#quick-results-while-you-type) autocompletes values as you type):

| Syntax | Matches |
| --- | --- |
| `tag:"time travel"` | Works carrying that tag (also `genre:`, `creator:`, `publisher:`, `magazine:`, `type:`) |
| `creator:urasawa` | Works matching all words; quote (`creator:"Naoki Urasawa"`) for exact match |
| `genre:horror\|mystery` | Either value (`\|` = OR) |
| `-genre:horror` | Excludes works carrying that value (`-` = NOT) |
| `year:2010..2015` | Year ranges (`year:2004`, `year:..1999`, `year:2020..`) |
| `series:monster` | Works whose title, alternative title, or folder name contains these words |
| `is:read`, `is:unread`, `is:reading` | Your read state (works in any search) |
| `library:manga` | Restrict to a specific library name or prefix |
| `rating:4`, `rating:none` | Your personal rating (see [Ratings](ratings.md#sort-and-filter-by-rating)) |

Words with colons that aren't recognized fields (like `Re:Zero`) stay plain text. All tag searches run locally on stored data; nothing is sent externally.

## Community scores

The **Info** sheet and series page show web community ratings (0–10 scale, marked with a globe icon so they stay distinct from your 1–5 star ratings and server average), e.g., **MangaUpdates 9.0**, **MangaDex 8.7**, **MyAnimeList 8.6** (hover or use a screen reader for exact score and vote count):

- **MangaUpdates:** Read from the series information MangaPixer already fetches (older linked series backfill at up to 400/day with Automatic matching on).
- **MangaDex:** Fetched for linked series with a MangaDex record (~monthly, requires Automatic matching).
- **MyAnimeList:** Only fetched while an admin allows MyAnimeList under **Trackers** with a registered app, using the MyAnimeList id named by the series' MangaDex record (never a title search). **Delete stored MyAnimeList scores** in **Metadata Manager > Settings > Stored data** clears them all at once.

MangaUpdates' score (or MangaDex's as fallback) acts as a gentle tie-breaker and cold-start signal in [Recommendations](recommendations.md); MyAnimeList's score is display-only. Details on requests: [Community scores privacy](privacy-and-security.md#community-scores-mangaupdates-mangadex-and-myanimelist).

## Reporting a wrong series

Any reader who can see series information can flag an incorrect match via **Wrong series?** on the Info panel or series page, picking a reason and optionally adding a note (up to 500 characters).

- Only admins see reports and notes (notes are never logged). Nothing changes until an admin reviews the report.
- Readers can keep one open report per series (rate-limited to 20/day, or 2% of visible series on large servers).
- Admins resolve reports under the **Flags** tab of [Metadata Manager](automatic-matching.md#flags) via **Re-identify…**, **Unlink**, **Don't match**, or **Dismiss**.
