# Library layout

MangaPixer is folder-native. **Your folder tree is the library.** There is no separate metadata database to curate, nothing is renamed or reorganized, and what you see in the app mirrors what is on disk.

For searching across libraries and managing starred items, see [Search and favorites](search-and-favorites.md).

## How folders and archives map to the app

A library is one folder you register as an admin. Inside it:

- Every **folder** becomes a folder card you can open. Empty folders show up too; they read "This folder is empty."
- Every **supported archive** becomes a readable item. Selecting it opens the [reader](reader.md).
- Everything else (loose images, text files, PDFs) is ignored.

Names come straight from the filesystem. An archive's name is its full file name, extension included (`Chapter 001.cbz`). Embedded `ComicInfo.xml` never renames anything; it feeds the [series information](series-information.md) panel instead.

There is no special "series" or "chapter" type. By convention a series is a folder and a chapter or volume is an archive inside it, at any depth:

```text
/media/manga                      <- library root
├── Some Series/                  <- folder card ("series")
│   ├── Vol 01/                   <- nested folder
│   │   ├── Chapter 001.cbz       <- readable item ("chapter")
│   │   └── Chapter 002.cbz
│   └── Vol 02/
│       └── Chapter 003.cbz
├── Another Series/
│   ├── Chapter 001.cbr
│   └── Chapter 002.cbr
└── A One-shot.cbz                <- archives can sit at any level, including the root
```

![A series folder in the library view: the breadcrumb, the View, Filter and Select buttons, the Start reading row and one card per chapter archive](../assets/screenshots/docs-library-folder.png)

Structure matters in two places:

- **Next/previous archive** in the reader moves between archives in the *same folder*. It does not cross into a sibling folder, so `Vol 01` does not continue into `Vol 02`.
- **Folder covers** use the first archive found anywhere below the folder, using the Name order described below, so a folder that only contains subfolders still gets a cover. To pick a folder's cover yourself, give an archive a name that sorts first. For example, `@000.cbz` sorts ahead of `Chapter 001.cbz`.

## Comics, graphic novels and BD albums

MangaPixer is built around manga, but it reads the usual naming of Western comics, graphic novels and European albums (bandes dessinées, fumetti, stripboeken) too. Nothing needs renaming; these are the names it understands, on top of the manga ones (`v03`, `Chapter 012`, `c012`):

| In a name | Read as | Example |
|---|---|---|
| `#12`, `Issue 12`, `No. 12`, `N°12` | issue 12 (counted like a chapter) | `Saga #012 (2012) (Digital).cbz` |
| `Annual 2`, `Special #1`, `One-Shot 1`, `FCBD` | an extra: shown with the issues, never counted as missing and never filling a number (like a `.5` chapter) | `Saga Annual #1.cbz` |
| `Tome 3`, `T03`, `Tomo 3`, `Band 3`, `Deel 3`, `Album 3`, `Livre 3` | album or volume 3 | `Some Series T03 - Album Title.cbz` |
| `TPB`, `HC`, `GN`, `OGN`, `Library Edition`, `Intégrale`, `Gesamtausgabe`, `Integraal` | a format word: left out of the title MangaPixer searches for | `Saga Vol. 1 TPB.cbz` |
| `(c2c)`, `(Zone-Empire)`, `(Digital)`, `(Webrip)` | a release tag: ignored, never taken for a creator | |

`No. 12` is an issue number only at the end of a name (tags in brackets aside): when a volume, chapter or other number follows it (`Monster No. 8 v01 c003`), or when the folder's own name carries it (`Robot No. 9/Robot No. 9.cbz`), it is part of the title, and so is `No. 6` at the very start of a name. The title MangaPixer searches for always keeps `No. N`. `HC` and `GN` count only in capital letters.

### Comics signs

When automatic matching looks at a folder, MangaPixer also notes, from your files alone, whether the work looks like a Western comic. Nothing is sent anywhere to work this out. The signs are:

- **Strong** (one is enough): the folder is declared **Comic** or **Graphic novel** (see [Declared facts](declared-hints.md)); a folder above it is named like a comics category (see below); the files' `ComicInfo.xml` links a [Grand Comics Database](https://www.comics.org), Comic Vine or Metron record (in `Web`, or in `Notes` as comic taggers write it, for example `[CVDB12345]` or `[Issue ID 12345]`), or the folder name carries a `[cv-12345]` / `[gcd-12345]` tag; or most files name a Western comics publisher in `ComicInfo.xml` (Marvel, DC, Image, IDW, Boom!, Dynamite, Oni Press, Fantagraphics, Top Shelf, Dargaud, Dupuis, Casterman, Le Lombard, Glénat BD, Delcourt, Soleil, Bonelli, Panini Comics, Standaard).
- **Weak** (two are needed together): most files are numbered like issues (`#12`, `Issue 12`) or like albums (`Tome 3`, `T03`); a start year right after the series name (`Saga (2012)`); a collected-format word (`TPB`, `HC`, `OGN`, `Omnibus`, `Deluxe`, `Absolute`, `Compendium`, `Intégrale`...).

Manga stays manga: many manga folders use `#12`, `Band 3` or `Omnibus` too, so one weak sign alone means nothing. A folder declared manga, manhwa, manhua, webtoon or novel has no comics signs at all; below a `Manga`, `Manhwa`, `Manhua`, `Webtoon(s)` or `Doujinshi` folder, and when `ComicInfo.xml` marks the files as manga, only a linked comics record counts. Publishers with large manga lines (Dark Horse, Drawn & Quarterly, Glénat, Panini Manga) are not on the list, and a manga imprint (`Planet Manga`, `Sakka`) cancels the publisher.

MangaPixer also notes how long the files are — a median of 48 pages or fewer looks like single issues, 100 or more like collected books — as extra evidence when it compares records, never as a sign on its own (manga chapters are short too).

A Grand Comics Database, Comic Vine or Metron link in `ComicInfo.xml` `Web` is shown as a link in the [series information](series-information.md) panel; opening it is your own visit to that site.

### Comics category folders

Like `Manga` or `Manhwa`, a folder named exactly one of these words (capitals and accents do not matter) is a category, never a series: `Comic`, `Comics`, `Comic Books`, `Graphic Novel(s)`, `BD`, `Bande(s) dessinée(s)`, `Fumetti`, `Tebeos`, `Historietas`, `Stripboeken`, `US Comics`, `European Comics`, `Eurocomics`. Some also name where the works come from, which gives a small preference to records of that origin: `BD` / `Bandes dessinées` French (Belgium included), `Tebeos` / `Historietas` Spanish, `Fumetti` Italian, `Stripboeken` Dutch, `US Comics` English-language. `Strips`, `Albums` and `Webcomics` are not category words — they are too often the names of real series.

## Supported archive formats

| Extensions | Format | Readable |
|---|---|---|
| `.cbz`, `.zip` | ZIP | Yes |
| `.cbr`, `.rar` | RAR 4 and RAR 5 | Yes, unless the archive is *solid* |
| `.cb7`, `.7z` | 7-Zip | **Not yet.** They are scanned and listed, but pages cannot be opened (see below). |

- The scanner picks files by extension, ignoring case. When a file is opened, its real format is detected from its content, so a `.cbr` that is really a ZIP still works.
- **Solid archives** (a compression mode where files can only be unpacked in sequence) cannot be read yet. The server treats every 7-Zip archive as solid, which is why `.cb7` and `.7z` do not open. Page requests for them fail with "Solid archives are not yet supported for reading." Repack them as `.cbz` to read them.
- **Password-protected archives** cannot be opened. The reader says "This archive is password-protected."
- **Not supported:** `.cbt`/tar, PDF, EPUB, and folders of loose images. A folder that only holds images appears as an empty folder.
- An archive can hold up to 50,000 entries and 32 GiB of uncompressed data.

## Pages inside an archive

- **Image formats:** `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, `.gif`, `.bmp`, `.tif`, `.tiff` (by extension, ignoring case).
- **Ignored entries:** anything else, plus `__MACOSX/` folders, files starting with `._`, `Thumbs.db`, `.DS_Store` and `ComicInfo.xml`.
- **Folders inside the archive are fine.** Pages are ordered by their full path inside the archive, so `vol1/001.png` comes before `vol2/001.png`.
- **Page order is natural order**, described next. The order the files were stored in the archive does not matter.

## Sorting

MangaPixer sorts names in **natural order**. The same rules apply to pages inside an archive and to folders and archives in the library view.

### The rules

- Runs of digits compare as numbers: `Chapter 2` < `Chapter 10`, `page2.png` < `page10.png`.
- Equal numbers with different zero-padding put the longer padding first: `001` < `01` < `1`.
- In the library view, letters compare **without regard to case**: `apple` < `Banana` < `cherry`, and a name that differs from another only in case lists right next to it, capitalized form first (`Berserk`, then `berserk`). Page names inside an archive still compare by character code, so uppercase comes before lowercase there (`Cover.png` < `cover.png`). There is no language-specific collation.
- Punctuation such as `-`, `_` and `[` sorts before digits and letters: `[Extras]` < `10 Tigers` < `Akira`.
- Digits sort before letters: `10 Tigers` < `Akira`.
- Decimals work the way you expect for volume numbers: `Vol.1.5` < `Vol.2`.

### Pages

Page files inside an archive sort by these rules on their full path inside the archive.

### Folders and archives

In the library view, **Name** sort applies the same rules. This affects browsing, next/previous archive, folder covers, the pinned Continue row and the jump rail:

| On disk | Shown in Name order |
|---|---|
| `Chapter 1.cbz`, `Chapter 2.cbz`, `Chapter 10.cbz` | `Chapter 1`, `Chapter 2`, `Chapter 10` |
| `Chapter 001.cbz`, `Chapter 002.cbz`, `Chapter 010.cbz` | `Chapter 001`, `Chapter 002`, `Chapter 010` |

Zero-padding your numbers is not necessary for them to sort correctly. It is still harmless, and padded and unpadded names sort the same way, so an existing padded collection is unaffected.

With Name ascending, folders come before archives. With Name descending, the whole list is reversed, so archives come first.

### Browse sort, order and filters

The **View** button (tooltip "Change how the library is displayed") holds:

- **Card** or **List** view, plus a **Card size** slider (and, in List view, a **List columns** slider). The two sliders are saved per browser or device, so a phone and a desktop can each keep their own. A device you have not set yet starts from the value you chose last somewhere else. The same two sliders are in **Settings** > **Library display**.
- **Sort by:**
  - **Name.** Natural order, as above. **Order** can be **Ascending** or **Descending**.
  - **Recently added** ("New items appear"). Newest first, by when the server first found the item, not the file's modification date. Folders are listed first.
  - **Recently read.** Your own reading activity, newest first, with folders and archives mixed. A folder counts activity anywhere below it.
  - **Recently updated** ("Folders with new content"). Folders rank by the newest archive added anywhere below them, mixed with archives. Useful for spotting series that received new chapters.
  - **My rating** (and **Server rating**, when shared ratings are enabled). See [Ratings](ratings.md#sort-and-filter-by-rating).

The recency and rating sorts are always newest/highest first and have no Order option. Your sort choice is saved to your account.

The **Filter** button holds:

- **Show:** **All**, **Reading**, **Read** or **Unread**. For folders, the filter looks at every archive below them.
- **Hide empty folders:** hides folders with no archive anywhere below them.
- **Favorites only:** shows only the folders and archives you starred.
- **Completion:** **Any**, **Have it all**, **Finished, missing some**, **Everything so far**, **Missing some** or **Can't tell** — the answers of the [Completion](official-releases.md) tab. Pick one to keep only the series folders with that answer; the **Filter** button then reads **Filtered** with the answer's icon. It appears in folders (or library roots) that hold linked series, showing counts for each status (e.g., **Missing some (42)**). Folders with **Track completion** off are excluded.

Filters combine (for example **Unread** with **Have it all** shows finished series you hold whole and have not started). Filters stay active while you move between folders and reset when turned off or reloaded.

### Selecting items

Choose **Select** to pick several items for a bulk action: marking read/unread, favoriting, rating, or (for admins) setting reading direction, choosing folder covers (**Folder covers…**, see [Covers](covers.md#choose-what-a-folder-shows-admins)), or using the **Series** menu (**Identify**, **Identify one by one…**, **Re-run matching**, **Match folders by name…**). In **List** view you can tick row checkboxes directly without entering **Select** mode first. In the [Volumes view](volumes.md#selecting-in-a-volume), whole volumes and their chapters support the same selection mode. See [Read and unread](reader.md#read-and-unread) for keyboard and touch selection shortcuts.

### Jump navigation

A **jump rail** appears above the list (on phones, a button that opens a picker) at both library roots and subfolders, in ascending and descending order. Each chip shows how many entries it covers; selecting it scrolls to the first entry (or loads from that point and lets you scroll up or down).

The rail stays visible under active **Filters** (covering only the entries the filter keeps) and under **Recently added** and **Recently updated** sorts as time chips. Only **Recently read** and rating sorts have no rail, and folders with fewer than ~12 visible entries omit it.

The rail adapts automatically to the folder's contents:

- **Numbers:** Folders of numbered chapters or volumes (`Ch. 0012`, `Vol. 003`, `0000`–`0321`) get round number ranges (at most 12 chips, e.g. `0`, `50`, `100` … `300`, with an **Other** chip for unnumbered extras). Mixed numbering falls back to letters.
- **Letters:** `#` for digits/punctuation, `A`–`Z` for Latin letters, script groups (**Kana**, **Hangul**, **CJK**, **Cyrillic**, **Greek**, **Arabic**, **Hebrew**, **Thai**), and **Other** for accented or remaining characters.
- **Tags in brackets:** In doujinshi-style folders where most names open with a bracketed tag (`[Circle] Title`, `(Event) Title`), chips use the first letter inside the bracket (`[A`–`[Z`, `[#`).
- **Common prefixes ignored:** When most names share a prefix (`Ch. `, `Vol. `, `<Series> - `), the rail indexes what follows it.
- **Folders and files:** When a folder holds both subfolders and archives, the smaller group gets a single **Folders** or **Files** chip until it has 20+ entries, at which point both kinds get their own labeled chips.
- **Time chips:** Under **Recently added** and **Recently updated**, chips group items into **Today**, **This week** (since Monday), **This month**, **This year**, and older years in your local time zone. You can scroll up after jumping to a date chip.

The rail is hidden in the [Volumes view](volumes.md) or when it would contain only one chip.

#### Scrubbing a long list on a phone

On a phone, a folder or library with **50 or more entries** adds a thin scrub strip along the right edge of the screen. Drag your finger along it to preview the chip and entry count in a bubble, then lift to jump (or tap a chip directly). If the system interrupts the drag, no jump occurs. The strip's touch target is ~44 px wide and is touch-only (hidden from screen readers); the picker button remains available on every folder.

## Rescans, moves and deletions

**Each library is rescanned automatically on a schedule, daily by default.** There is no file watcher. An app holding an [API token](api-tokens.md#request-a-library-scan) allowed to request library scans (such as MangaList after filing downloads) can also trigger a full library scan.

In **MangaPixer Administration** > **Libraries**:

- **Auto-scan** sets each library's schedule (**Off**, **Hourly**, **Every 6 hours**, **Daily**, or **Weekly**) via **Scheduled jobs**. Each library row displays **Last scan**, **Next scan (approx.)**, and who triggered the last scan (**by schedule**, **by admin**, or **by token**).
- **Scan now** scans one library; **Scan all libraries** scans every idle library.
- While scanning, the library row and its settings lines highlight with a progress indicator and **Cancel scan** (or **Cancel all** when multiple libraries are scanning).
- The palette icon lets admins assign a custom library glyph.

After a scan, new archives are analyzed in the background so page counts and covers fill in automatically.

### Automatic scans

- A library becomes due once its interval passes since its **last completed scan** (manual or scheduled). Newly registered libraries scan within a few minutes unless set to **Off**.
- Automatic scans wait 3 minutes after server start-up, then check every minute and scan due libraries **one at a time**, waiting for any active scan.
- Unreachable library folders (e.g., an unmounted share) are skipped until back online. Failed automatic scans retry after at least an hour.
- Set `MangaPixer:Scanning:Scheduler:Enabled=false` to disable automatic scans server-wide while preserving per-library schedules (see [Configuration](configuration.md#scanning)).

### What a rescan does

- **New files and folders** are added.
- **Changed files** (different size or modification time) are re-analyzed and get a new cover while keeping reading progress.
- **Deleted files and folders** move to the [trash](trash.md), where reading state is preserved for the retention period (Monthly / 30 days by default). If a file returns at the same path before the trash is emptied, its progress reappears.
- **Moved or renamed archives** keep their reading progress, read marks, bookmarks, and thumbnail — including across libraries (see [Moving series between libraries](#moving-series-between-libraries)). MangaPixer matches moved files by a content signature (file size plus hash of the first and last 64 KiB) when the file was previously analyzed, matches 1-to-1 with a single removed file, and is not still being written.
- **Chapters replaced by their volume:** When chapter files in a linked series folder (with a stored volume list) are replaced by the volume archive covering them (`v01`, `Vol. 1`, or a range like `v01-03`) while the removed chapters are still in the [trash](trash.md), reading state carries over: **read** if every chapter of the volume (or range) was read (extras like `.5` are optional), or **in progress** at page 1 if partially read. A re-released volume replacing the same volume (`v03` → `v03` of the same edition, even in an unlinked folder) also preserves read state and resumes at the same page if page counts match. Existing read marks or in-progress volumes are never overwritten, and folders marked **Don't match**, **Collection about**, or **Artist folder** are skipped.
- **Moved or renamed folders** keep admin settings (reading direction, series link or **Don't match**, source precedence, **Content**, Volumes view setting, cover choice, and [folder cover preference](covers.md#choose-what-a-folder-shows-admins)) and users' stars when at least 80% of their archives move to the same new folder. Otherwise settings wait under **Missing folders** in Metadata Manager (see [Renamed and moved folders](automatic-matching.md#renamed-and-moved-folders)).
- **Safety net:** If a scan sees almost every file vanish (e.g., an unmounted share), it deletes nothing. Unreachable roots fail safely with `"Library root is not accessible."`

### Moving series between libraries

You can move a series folder or individual archives between libraries on disk (for example from `Ongoing` to `Concluded`). Reading progress, read marks, bookmarks, favorites, series links, and admin settings move with them regardless of which library scans first:

- **Old library scanned first:** Removed items wait in the trash; when the new library scans, MangaPixer recognizes the files and moves existing records (no re-analysis, confirmed links stay confirmed).
- **New library scanned first:** Once the old library scans and new items are analyzed, MangaPixer pairs them by content signature and identical page entry list, copying state where the new copy has none and keeping original **Added** dates so moved series do not flood **New chapters**. Any conflicting reading positions or differing series links wait under **Administration > Move conflicts** (**Use old** or **Keep new**).

Good to know:

- **Move window:** Matches stay possible as long as removed items remain in the trash (Monthly / 30 days by default).
- **Access:** State transfers even for users who cannot yet access the destination library; nothing becomes visible until access is granted.
- **Copies stay separate:** Two identical files present simultaneously are never merged.
- Old bookmarked browser URLs for removed items do not redirect to the new copies.

### What is skipped during a scan

- Folders starting with `.`.
- System and tool folders: `@eaDir`, `#recycle`, `$RECYCLE.BIN`, `System Volume Information`, `.git`, `.svn`, `.hg`, `.yacreader`, and similar.
- Files named `Thumbs.db`, `desktop.ini`, `.DS_Store`, `ComicInfo.xml`, `YACReader.ini`, and `YACReaderLibrary.ini`.
- Symbolic links to folders are not followed.

## Read-only guarantee

The server never modifies, moves, renames, deletes or writes into anything inside your library folders:

- The server's file-system layer has no write operations, and opens every source file read-only.
- Everything MangaPixer generates goes to its own storage roots:
  - extracted page images → cache (`/cache`),
  - temporary unpacking → scratch (`/scratch`),
  - cover thumbnails → `/data/thumbnails`.
- The installation guides mount media with `:ro`, so the operating system enforces this as well.
- **Remove library** in Administration deletes only MangaPixer's records and reading progress for that library; your files are untouched.

## Thumbnails

Covers are generated from the first page of each archive, 400 px on the long edge, stored as WebP in `/data/thumbnails`. They survive restarts and cache clears. The server creates them after archive analysis, after scans, during a start-up backfill pass, and on demand via **Regenerate thumbnails** (the image icon) on a library's row in Administration.

If covers are missing, see [Troubleshooting](troubleshooting.md#thumbnails-are-missing).
