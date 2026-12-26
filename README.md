# IPTV

![IPTV: Live TV library with sample channels](docs/iptv.png)

A unified Ionic React / Tauri 2 application for live TV: bring your own M3U playlists and XMLTV guides, or build a library from the public [iptv-org](https://github.com/iptv-org/iptv) datasets. Catalogue processing, persistence, credentials, network policy, artwork and playback authorization belong to Rust; the UI owns presentation and remote interaction. Desktop and Android/Fire TV share one code base.

> **Delivery status:** verified source, not a certified release. The dependency graph is committed and pinned; type checking, linting, the Rust, frontend, SQL, tooling and browser suites, native builds and the live relay checks pass. Releases for Linux, macOS and Windows are built and signed by the [release workflow](docs/RELEASING.md). Apple's notarization, Authenticode, installation on Fire OS devices and native playback of every stream type have not been verified. Read [verification](docs/VERIFICATION.md) and [compatibility](docs/COMPATIBILITY.md) before release.

## What it does

- **Two source kinds.** An own M3U playlist, optionally with up to four XMLTV guides, a default country and an exact CDN host allowlist. Or an iptv-org source: either the official prebuilt playlists (countries with `GB` mapped to the published `UK`, categories, languages, regions, subdivisions, cities, upstream sources and master indexes) or a custom selection computed locally from the public datasets with origin, direct-coverage or regional country modes, category and language filters, and blocklist, NSFW, closed-channel and label exclusions. Both kinds share the catalogue, countries, groups, favorites, guide and player.
- **Local library.** Imports stream through bounded parsers into staged SQLite generations that activate atomically; a failed refresh keeps the last good catalogue. Channel artwork is fetched through a bounded image policy, cached privately and served to the UI over the loopback relay, so no remote image URL reaches the WebView.
- **Playback.** Rust authorizes one session at a time and relays HLS, DASH, MPEG-TS, FLV and progressive streams over loopback with rewritten manifests; media bytes and provider headers never cross the WebView. Desktop plays through native HLS, hls.js, dash.js or mpegts.js; Android uses a native Media3 player. A stream that fails before its first frame falls back to the next variant automatically, and failures are reported as codec, format or connection problems rather than one generic message.
- **Built for the remote.** D-pad navigation with logical focus, an icon toolbar over the video that hides itself after a few seconds, fullscreen that shows only the picture, media keys, and Back that leaves a text field before it navigates.
- **Six languages.** English, Deutsch, Türkçe, Español (España), Français and العربية, with a right-to-left layout for Arabic. The application follows the language of the device until you choose one in Settings.

## Security in one paragraph

Source URLs, headers and stream secrets are sealed with XChaCha20-Poly1305 under a random per-profile key that Rust creates on first start and keeps in a private file beside the data; there is no passphrase and nothing to unlock. Every upstream request passes the Rust network policy: HTTPS unless the source consents to HTTP, DNS pinning, loopback, private, link-local and metadata address blocks, re-checked redirects, and an exact host allowlist for own playlists (public hosts only for aggregator sources). Unverified certificates are an explicit per-source consent, treated like cleartext. The WebView receives loopback URLs only and no shell, filesystem, SQL or HTTP plugin authority. Details are in [SECURITY.md](docs/SECURITY.md).

## Installing a release

Download the file for your computer from the [release page](https://github.com/devsolux/iptv/releases/latest). IPTV does not look for new versions itself, so download a newer one there as well and install it over the old one. SoluxHub, the launcher from DevSolux, installs and updates IPTV on macOS, Linux and Windows too, but it is not available to the public yet.

| System | File |
| --- | --- |
| macOS 13.3 or newer | `.dmg`, `aarch64` for Apple silicon or `x86_64` for Intel. Open it and drag **IPTV** to Applications |
| Windows 10 or newer | `.exe`, `x64` for Intel and AMD or `arm64`. It installs for the current user and needs no administrator rights |
| Linux with glibc 2.39 or newer | `.AppImage`, `x86_64` or `aarch64`. Make it executable (`chmod +x`) and start it |

The text of each release says how its files are signed and how to open them for the first time. Every file has a Sigstore signature. It proves that the release workflow of this repository made the file. Check it with [cosign](https://docs.sigstore.dev/cosign/system_config/installation/) 3, here for version 1.2.3:

```sh
cosign verify-blob --bundle IPTV-1.2.3-macos-aarch64.dmg.sigstore.json \
  --certificate-identity https://github.com/devsolux/iptv/.github/workflows/release.yml@refs/tags/v1.2.3 \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  IPTV-1.2.3-macos-aarch64.dmg
```

A Mac app that is not notarized is blocked by macOS after a download. Check the file as above, move the app to Applications and run this once:

```sh
xattr -cr /Applications/IPTV.app
```

The version numbers of IPTV started again at 1.0.0. If you have a copy from before that, [remove it once](docs/RELEASING.md#new-start-at-100). Your sources and settings stay. Packages for Android and Fire TV are not part of the releases on GitHub.

## First build

Install the native prerequisites for your operating system, Node 24 or newer, Rust 1.100.1 or newer (`rust-toolchain.toml` pins 1.101.0) and Python 3.12 or newer, then:

```sh
make doctor
make install
make check
make dev
```

`package-lock.json` and `src-tauri/Cargo.lock` are committed, and every direct dependency is pinned to an exact version, so most machines only need `make install` (`npm ci` plus `cargo fetch --locked`). Ordinary builds never update packages. `make bootstrap` is the **explicit dependency-maintenance step**: it moves every npm, Cargo, Rust and Media3 pin to the current stable release and regenerates both lockfiles; run it deliberately, review the resulting changes, then commit the locks. Equivalent npm scripts work without Make; see [building](docs/BUILDING.md).

`make dev-web` provides a read-only, 50,000-channel synthetic preview. It is not a web-hosted production player and does not expose credentials or native operations.

## Application flow

The application opens straight into the library. On the Sources page choose **Own M3U playlist** or **iptv-org public catalogue**: for iptv-org pick official playlists by country, category, language, region, subdivision, city or master index, or a custom selection with a country mode, categories, languages and exclusions; the pickers are filled from the live iptv-org lists and codes can always be typed. Imports run in the background and refresh while the application is open and unlocked (every six hours for own playlists, configurable for iptv-org). Browse Live TV, Countries, Favorites and the TV guide; press Enter to watch. No sample subscription, cloud account or published channel database is bundled.

## Workspace

| Location | Responsibility |
| --- | --- |
| `src/` | Ionic UI, routes, components, bounded state, focus, the player hook with its hls.js / dash.js / mpegts.js engines and the iptv-org source form |
| `src-tauri/src/` | Tauri commands and application lifecycle |
| `src-tauri/crates/iptv-core/` | Streaming parsers, iptv-org selection and serializer, SQLite generations, sealed key store, network policy, artwork cache and the media relay |
| `src-tauri/plugins/player/` | Android Media3 bridge and native TV player |
| `scripts/`, `Makefile` | Explicit dependency/bootstrap, platform configuration, safe build/cleanup tasks and the steps of a release |
| `tests/` | Frontend unit tests, SQL invariants, Rust integration tests (including ignored live network checks) and browser specifications |
| `docs/` | Architecture, security, building, releasing, compatibility, migration and verification status |
| `.github/workflows/` | `release.yml` only: it builds, signs and publishes a release from a tag |

## Common commands

```sh
make build                  # Current-host desktop build
make android-init           # Generate/configure the Android host once
make dev-android            # Connected Android development device
make build-android          # ARMv7 and ARM64 Android packages
make test                   # Dependency-free frontend unit tests
make test-sql               # SQLite invariant tests, Python 3.12+ required
make test-tools             # Build-tool safety tests, Python 3.12+ required
make test-e2e               # Requires installed Playwright browser
make hooks                  # Install the pre-commit hook
make clean                  # Known generated outputs only
```

The live network checks (iptv-org datasets, a relayed public stream, an imported official playlist with artwork) are ignored by default:

```sh
cargo test --manifest-path src-tauri/Cargo.toml -p iptv-core --test core -- --ignored live_
```

`make release-check` runs all checks once before a release. No command deploys, publishes, creates signing keys or erases application user data. `clean` retains source, dependency locks, credentials and native source configuration.

## Checks and releases

While working, run the checks of the part you changed. The pre-commit hook formats, lints and looks for secrets in seconds; `make install` installs it. All checks together, `make release-check`, run once before a release. GitHub Actions only builds, signs and publishes releases. See [building](docs/BUILDING.md#which-checks-run-when) and [releasing](docs/RELEASING.md). [CHANGELOG.md](CHANGELOG.md) lists what changed.

## Important compatibility boundary

This project follows the requested latest-stable dependency direction. The frontend build lowers syntax to Chromium 84 / Safari 14, own styles avoid features newer than flex `gap`, and Tailwind 4 is only a layered theme import, but Ionic components keep their own browser floors and Amazon publishes no WebView version per Fire OS release. **Fire OS 6/7/8 and 60 fps are acceptance targets, not verified support claims**; see [compatibility](docs/COMPATIBILITY.md) for the measures taken and the device tests that remain.

[Architecture](docs/ARCHITECTURE.md) · [Building](docs/BUILDING.md) · [Releasing](docs/RELEASING.md) · [Security](docs/SECURITY.md) · [Compatibility and gaps](docs/COMPATIBILITY.md) · [Verification](docs/VERIFICATION.md) · [Migration](docs/MIGRATION.md) · [Agent guide](AGENTS.md)

The source code and documentation are released under the [MIT License](LICENSE), Copyright (c) DevSolux (www.devsolux.com). Packages built from this source carry the license text. The supplied application artwork and flags retain their existing rights; their provenance is recorded in [`public/ASSET_PROVENANCE.txt`](public/ASSET_PROVENANCE.txt), and redistribution rights must be confirmed before a public release. Channel artwork and streams fetched at run time belong to their broadcasters; using a source does not grant redistribution rights.
