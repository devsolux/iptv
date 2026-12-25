# Changelog

What changes for people who use IPTV, the newest version first. A release takes its text from the section of its version ([how](docs/RELEASING.md)).

## [Unreleased]

### Added

- IPTV speaks English, German, Turkish, Spanish, French and Arabic. It starts in the language of your device, and Settings lets you choose another one.
- A package for every computer: Linux, macOS and Windows, each for Intel or AMD and for Arm.
- SoluxHub installs and updates IPTV on macOS, Linux and Windows.
- The Linux file contains WebKit and the GStreamer codecs, so it needs neither extra packages nor libfuse2.

### Changed

- A new, calmer look after Apple's design guidelines: black background, larger text, a floating sidebar and large channel tiles that rise when you select them. Channels without artwork show their initials on a color of their own.
- On phones the menu is a bar at the bottom, channels stand in two columns, and the guide shows an hour and a half in readable cells.
- The guide marks the current time and the programmes that are on air.
- A right click on a channel opens its actions, and a dialog starts on its main choice instead of the close button.
- A search without a result says so and offers to clear the filters.
- The Mac app comes as one file for Apple silicon and one for Intel instead of a universal one.
- Windows has one installer. It installs only for the current user and needs no administrator rights. It replaces the `.msi`.
- Linux has only the `.AppImage`. The `.deb` and `.rpm` packages are gone.
- Android packages are no longer part of a release on GitHub.
- Updated libraries, among them Tauri 2.13.1, tokio 1.55 and Media3 1.11.2.

### Fixed

- On narrow windows the search field of the Countries page no longer fills the screen.
- Dark channel logos are visible.
- The player no longer shows a meaningless delay for live streams that report no end.
- HLS playlists whose advertising or metadata tags name other hosts play again.
- Players no longer poll low-latency HLS streams several times per second.
- DASH streams play when a representation ID contains punctuation or a `BaseURL` follows further down.
- Playlists with old text encodings and stored gzip files are read.
- A blank `http-user-agent` in a playlist no longer replaces the default one.
- Favorites, guide mappings and removing a source no longer fail while an import runs.
- The search finds names without regard to upper and lower case in every script, for example Turkish, Greek and Cyrillic.
- A refused source removal shows its reason inside the dialog.
- The app shows its real version instead of always 1.0.
- On Linux the window belongs to the menu entry of the app, so the desktop shows the right icon and name.
- Artwork downloads have a time limit, and simultaneous downloads no longer leave broken images.

### Security

- With consent for the local network, artwork can reach only the hosts that the source names.

## [1.1.1] - 2026-12-11

### Changed

- New app icon: a symbol in the app's blue on navy. Android shows it as the launcher icon as well.
- Updated libraries: Tauri 2.13, Ionic 9.1, React 19.3.1, hls.js 1.7.5, dash.js 5.3.0 and SQLite 3.55.0.
- Building from source needs at least Rust 1.100.1 and Node.js 24.

## [1.1.0] - 2026-10-16

### Added

- Desktop and Android reconnect a stream that was playing and then dropped, up to three times in two minutes.

### Changed

- The player takes over the first connection, so providers that allow only one work.
- Android buffers 1.5 seconds before it starts to play.

### Fixed

- Live DASH plays again.
- Failures name their reason: blocked by policy, playlist too large or format not supported.
- Long and on-demand playlists keep working after five minutes.
- MPEG-TS is recognized when a stream starts in the middle of a packet.
- A multivariant HLS playlist keeps its other variants when one is not allowed.

## [1.0.0] - 2026-10-13

First release.

[Unreleased]: https://github.com/devsolux/iptv/compare/v1.1.1...main
[1.1.1]: https://github.com/devsolux/iptv/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/devsolux/iptv/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/devsolux/iptv/releases/tag/v1.0.0
