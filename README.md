<p align="center"><img src="assets/Circle.svg" alt="MangaPixer" width="112"></p>

# MangaPixer

**A self-hosted, multi-user, folder-native manga and comic library server with a fast web reader. Runs in Docker, on Unraid, or standalone on Windows.**

[![Version](https://img.shields.io/github/v/release/dixit92/mangapixer?label=version&color=6d4aff)](https://github.com/dixit92/mangapixer/releases) [![Docs](https://img.shields.io/badge/docs-mangapixer.com-5e35b1)](https://mangapixer.com/) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Verify](https://img.shields.io/github/actions/workflow/status/dixit92/mangapixer/ci.yml?branch=main&label=CI)](https://github.com/dixit92/mangapixer/actions/workflows/ci.yml)

[Documentation](https://mangapixer.com/) · [Features](docs/features.md) · [Compare with Komga / Kavita / YACReader](docs/comparison.md) · [FAQ](docs/faq.md)

MangaPixer serves your existing manga and comic folders to any browser.

You point it at the directories where your `.cbz` / `.zip` and `.cbr` / `.rar` files already live, and it builds a catalog, generates thumbnails, and gives every user on your server their own reading progress, read marks, and "continue reading" shelf. You can have multiple libraries for different types of content (manga, webcomics, graphic novels, etc.), and each folder can have independent properties set (such as reading direction).

Inspired by several great comic servers and readers developed by the community, MangaPixer's main goals are:
- **Folder-native**. It doesn't enforce a library structure on you. Similar to [YACReader](https://www.yacreader.com/), but with...
- **Multi-user support**. You can create admin or "normal" users, and admins can expose specific libraries to normal users. Each user has their own reading progress, and users don't interfere with each other.
- **A good native web reader**. I'm trying to offer as good a reading experience as possible across desktop, iPad/tablet, and smartphone without needing an app. An app is to follow later so that you can save and download reliably for offline reading. This is something that you can't do right now.
- **No metadata required, but supported when it's there**. Folder and file names are enough to browse and read, but MangaPixer also reads the `ComicInfo.xml` inside your archives, and an admin can optionally pull series info, tags, covers, and missing-volume tracking from [MangaUpdates](https://www.mangaupdates.com), MangaDex, AniList, the Grand Comics Database, and Wikipedia (all off by default), plus optional MyAnimeList / MangaUpdates tracker sync. If your library is organized around metadata first, I'd still recommend checking out [Kavita](https://www.kavitareader.com/) or [Komga](https://komga.org/)—see [MangaPixer compared](docs/comparison.md) for an honest breakdown.
- You can also allow users to **mark libraries as "private"** and hide them from the default view. Might be useful if you want to have age-restricted content...restricted.

### What "folder-native" means

- **Your folders are the library.** Nothing is imported, copied, or reorganized. The folder tree you already have *is* the navigation tree: series folders, volume subfolders, loose archives. Whatever, and however you've already organized them (or have not organized them)!
- **Source media is never modified.** MangaPixer never writes, renames, moves, deletes, tags, or extracts into your library folders. The container (if you're using the Docker image) mounts them read-only. Everything MangaPixer creates (database, thumbnails, page cache, scratch space) lives in its own data directories.
- **Moves don't lose your place.** When a rescan finds that an archive was moved or renamed (one missing file and one new file with the same size and content signature), reading state follows the file.

Why folder-native? Because I wanted a way to organize my content freely and not have to do a lot of library management, as long as I understood where everything was. And you might want to do the same.

## Screenshots

| Home on desktop | Reader, double-page mode |
|---|---|
| ![Home on desktop: Continue reading, New chapters and the library grid](assets/screenshots/home-desktop.jpg) | ![The reader showing a two-page spread with the page slider](assets/screenshots/reader-desktop-double-page.jpg) |

| Home on a tablet | Reader on a phone |
|---|---|
| ![Home on an iPad with the collapsible library sidebar](assets/screenshots/home-tablet.jpg) | ![The phone reader with the compact toolbar](assets/screenshots/reader-phone.jpg) |

## Quick start

### Unraid

MangaPixer is in Community Applications. Open the **Apps** tab, search for **MangaPixer**, click **Install**, point **Media** at your manga or comics share (mounted read-only), and click **Apply**. Then open `http://<unraid-ip>:6266` and create the first admin account. Details: [Install on Unraid](docs/install-unraid.md).

### Windows

Download `MangaPixer-<version>-windows-x64.msi` from [Releases](https://github.com/dixit92/mangapixer/releases) and run it—no Docker needed. Double-click the MangaPixer tray icon to open the app, then create the first admin account. Details: [Install on Windows](docs/install-windows.md).

### Docker Compose

Download [`deploy/compose.yaml`](deploy/compose.yaml), add your libraries read-only in a `compose.override.yaml` next to it:

```yaml
services:
  mangapixer:
    volumes:
      - /path/to/your/manga:/media/manga:ro
```

Then start it and open <http://127.0.0.1:8080> to create the first admin account:

```bash
MANGAPIXER_VERSION=1.55.0 docker compose -f compose.yaml -f compose.override.yaml up -d
```

Details, upgrades, and LAN/HTTPS access: [Install with Docker](docs/install-docker.md).

In every case, add your libraries under **Administration** after signing in. In a hurry? See the [FAQ](docs/faq.md).

## Features

- **Folder-native browsing & search:** Card and list views, natural numeric sorting, read-state and completion filters, adaptive A-Z / number / date jump rail (with phone scrub strip), bulk read marks, and typo-tolerant word search with exclusions (`-word`), folder+file matching, and instant quick results.
- **Reader for every screen:** Paged (LTR / RTL), adaptive double-page spreads with saved shift, and vertical webtoon modes; touch and keyboard shortcuts, jump-back after slider/bookmark jumps, server-side downscale filters, and client-side **Crisp** (AMD FSR 1) and **Enhance** (Anime4K) upscaling.
- **Per-user state & customization:** Independent progress, read marks, bookmarks, favorites (with full library views, sorts, and grouping), reorderable Home page rows, and per-user themes (Dark, Light, Black, Sepia, or System + accent color).
- **Optional series info & tags:** Local `ComicInfo.xml` plus opt-in linking to MangaUpdates, MangaDex, AniList, the Grand Comics Database, and Wikipedia for covers, Volumes view, missing volume/chapter reports, completion tracking, clickable tags (creators, magazines, publishers, genres, years) with AND/OR/NOT filtering, and a **Needs review** workflow for series, artist folders, and doujinshi collections.
- **Ratings & on-server recommendations:** Personal half-star to 5-star ratings, optional admin-enabled server averages (never showing who rated what), **Recommended for you** and **More like this** computed locally on your server, and community scores from MangaUpdates, MangaDex, and MyAnimeList.
- **Optional tracker sync:** Per-user reading progress and opt-in score sync to your own MyAnimeList or MangaUpdates account, off until an admin enables it and never lowering a tracker count without asking.
- **Multi-user & private by default:** Admin and reader roles, per-library grants, single-use activation links, private libraries with Incognito, no telemetry, and nothing leaves your server unless an admin opts in ([details](docs/privacy-and-security.md)).
- **Low-maintenance operations:** Scheduled scans, persistent WebP thumbnails, automatic compressed SQLite backups with one-click restore, and YACReader progress import.
- **Companion app & API:** Scoped [API tokens](docs/api-tokens.md) and a read-only [metadata export](docs/metadata-export.md) (plus optional scan requests) integrate with companion tools such as [MangaList](https://github.com/dixit92/mangalist), which handles library auditing, renaming, deduplication, and filling missing volumes/chapters.
- **Formats:** ZIP (`.cbz`, `.zip`) and non-solid RAR 4/5 (`.cbr`, `.rar`) with JPEG, PNG, WebP, AVIF, GIF, BMP, or TIFF pages. Solid RAR, 7-Zip (`.cb7`/`.7z`), PDF, and EPUB are not supported yet.

See the full breakdown in [Features](docs/features.md).

## Documentation

Browse the searchable documentation at **[mangapixer.com](https://mangapixer.com/)** or read the Markdown sources in [`docs/`](docs/README.md):

- **Install:** [Unraid](docs/install-unraid.md) · [Windows](docs/install-windows.md) · [Docker](docs/install-docker.md)
- **Set up & run:** [How it works](docs/how-it-works.md) · [Configuration](docs/configuration.md) · [Library layout](docs/library-layout.md) · [Users & access](docs/users-and-access.md) · [Scheduled jobs](docs/scheduled-jobs.md) · [Backup & restore](docs/backup-and-restore.md) · [Reverse proxy & HTTPS](docs/reverse-proxy-and-https.md)
- **Use:** [Features](docs/features.md) · [Search & favorites](docs/search-and-favorites.md) · [Reader](docs/reader.md) · [Series information](docs/series-information.md) · [Automatic matching](docs/automatic-matching.md) · [Metadata providers](docs/metadata-providers.md) · [Volumes view](docs/volumes.md) · [Covers](docs/covers.md) · [Ratings](docs/ratings.md) · [Recommendations](docs/recommendations.md) · [Tracker sync](docs/tracker-sync.md) · [API tokens](docs/api-tokens.md) · [Metadata export](docs/metadata-export.md)
- **Help:** [MangaPixer compared](docs/comparison.md) · [Troubleshooting](docs/troubleshooting.md) · [FAQ](docs/faq.md) · [Privacy & security](docs/privacy-and-security.md)

## Building from source and contributing

To build from source you need the .NET 10 SDK, Node.js 24, and PowerShell 7, or just Docker with the official SDK containers; see [CONTRIBUTING.md](CONTRIBUTING.md) for commands and repository layout. Issues and suggestions are welcome. Before opening a pull request, run `pwsh ./scripts/Verify-Quick.ps1` and keep to the invariants in [`AGENTS.md`](AGENTS.md): source media stays read-only, no personal data in tracked files, no default credentials, and every new service is wired and tested through its public surface. Agentic development is welcome, but know what you're doing.

## License

MangaPixer is released under the [MIT License](LICENSE). Copyright (c) 2026 Lifepixer LLC. Third-party components and their licenses are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
