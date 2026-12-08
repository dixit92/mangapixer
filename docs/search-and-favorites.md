# Search and favorites

Find anything across your libraries by name, alternative title, tags, or rating, and star folders or archives to keep them within easy reach.

## Search

The search icon in the top bar opens **Search** (press `/` anywhere on desktop or tablet to jump straight into the search box). It searches the folders and archives in the libraries you can see (Private libraries stay hidden while Incognito is on).

### How matching works

- **Words in any order:** Every word you type must match, in any order (`piece one` finds `One Piece`). Case, accents, and punctuation are ignored (`pokemon` finds `Pokémon Adventures`, `re zero` finds `Re:Zero`). Put words in double quotes for an exact phrase (`"one piece" color`).
- **Leave words out:** Prefix a word or quoted phrase with `-` to exclude it (`berserk -deluxe`, `-"black swordsman"`, `-re:zero`). A folder whose name contains an excluded word is skipped along with everything inside it. A hyphen inside a word (`spider-man`) still acts as a normal separator. Searching with only `-` words returns nothing — include at least one positive term.
- **Names first, then folder + file:** A folder or archive is matched by its own name first. Archives that match only because of their parent folder are rolled into that folder's card (**+41 inside**). When your words split across a folder and its file (`berserk 12` → `Berserk/Vol 12.cbz`, or `berserk 6` → `Berserk/Volumes/Ch. 0106.00 Vol. 006.cbz`), MangaPixer finds those too (at least one word must match the item's own name). Under results found outside their folder, a second line shows the parent series folder (skipping shelf folders like `Ongoing` or `Completed`).
- **Numbers:** One- or two-digit numbers also match zero-padded and prefixed forms (`6` finds `Vol. 006`, `12` finds `v12`, `vol012`, `ch12`). Leading zeros you type explicitly still count (`01` does not match `Vol 1`).
- **Best matches first:** Exact name matches appear first, then prefix matches, word-start matches, and substring matches (folders before archives). The header counts results by kind (**1 folder, 65 archives**). Starred items move to the top of the list when you enable highlighting starred results in **Settings > Favorites**.
- **Typo tolerance:** When fewer than 10 exact matches exist, up to 50 close matches follow (**Showing close matches for…**). Words of 4–7 letters allow 1 edit (wrong, missing, extra, or swapped letter); 8+ letters allow 2 edits. Words of 3 letters or fewer and quoted phrases must match exactly.
- **One or two letters:** Matches names with a word starting with those letters (`ak` finds `Akira` and `Domu: Akira`).
- **Alternative titles:** Linked series also appear in a **Series matches** row at the top with an `aka` caption (also typo-tolerant and 1–2 letter prefix aware). See [Search by alternative title](series-information.md#search-by-alternative-title).

Search results display your read marks and can be filtered by **Reading**, **Read**, or **Unread**. For tag and field syntax (`creator:`, `genre:`, `tag:`, `rating:`, `year:`, `is:read`, `library:`), see [Tags and tag search](series-information.md#tags-and-tag-search) and [Ratings](ratings.md#sort-and-filter-by-rating).

### Quick results while you type

On desktop and tablet, typing into the top-bar search box (or the Search page's own field, where `/` focuses it) opens a dropdown after a short pause with the top matches in each group:

- **Series** (matched by title or alternative title), **Folders**, **Archives** (showing their parent folder), **Creators**, and **Tags** (tags and genres with work counts).
- Follows word-order, `-word`, and folder+file rules, and tolerates typos in single words of 5+ letters for series and folders. Names need at least one word of 3+ letters; creators and tags need 2+ letters.
- **Typed fields:** Ending your query with a field prefix (`creator:ura`, `tag:`, `genre:`, `publisher:`, `magazine:`, `type:`, `year:`, `series:`, `library:`, `is:`, `rating:`) suggests matching values with counts; picking one completes the token so you can keep typing.
- **Keyboard:** `Up` / `Down` move through suggestions, `Enter` opens the highlighted result (or runs full Search when none is highlighted), and `Escape` closes the dropdown (a second `Escape` clears the box).
- On phones, the **Search** page shows the same live suggestions under its input field.

Only libraries you can access appear (Private libraries are excluded under Incognito, and libraries with series information hidden contribute no series, creators, or tags).

## Favorites

Star any folder or archive to keep it close at hand. The star button appears on library cards and list rows, search results, Home page rows (**Continue reading**, **New chapters**, **Favorites**), inside a folder's top bar (right next to **Info**), and in the reader toolbar.

- **Favorites** in the sidebar opens your dedicated Favorites page.
- **Favorites only** in any library's **Filter** menu narrows that view to starred items.
- **Settings > Favorites** offers two opt-in preferences (off by default): showing a **Favorites** row on Home, and boosting starred items to the top of Search results.

### Stacked archive favorites & badges

- When you star two or more archives inside the same folder, the Favorites page and Home **Favorites** row combine them into one stacked card showing the folder's cover, name, and starred count. Selecting the stack opens that folder with **Favorites only** active. A starred folder always keeps its own card.
- Favorites carry your **Read** and **Reading** badges (for folders and stacks, reflecting the whole folder) as well as the **(i)** info button and hover summary where series information is available.
- Favorites belong to your account, sync across devices, and respect Private libraries while Incognito is on.

### The Favorites page

The Favorites page provides the same display controls as the library view:

- **View & size:** Switch between **Card** and **List** view with dedicated **Card size** and **List columns** sliders.
- **Sort by:** **Recently favorited** (default), **Recently read**, **Name (A-Z)**, **Name (Z-A)**, **Recently added**, **Recently updated**, and **My rating**.
- **Filter:** Filter by read state (**All / Reading / Read / Unread**), **Kind** (folders or archives — stacks count as archives), **Rating**, and **Library** (when you have access to more than one). Filters reset when you leave the page.
- **Jump rail:** Under **Name (A-Z)** and **Name (Z-A)**, an A-Z jump rail (with phone picker and right-edge scrub strip on long lists) follows your active filters and supports scrolling up after a jump.
- **Group by library:** When you can see more than one library, **Group** in the top bar organizes favorites under per-library headers (hiding the jump rail while grouped).

Your Favorites view mode, card/column size, sort, and **Group** toggle are saved **per device**, independent of the library view. Returning from the reader restores your place in the list.
