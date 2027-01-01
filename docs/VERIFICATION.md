# Verification record

Date: **October 13, 2026**. This is verified source, **not a certified production release**.

## Environment

macOS on Apple Silicon (arm64), Node 24.21.0 (`.node-version` selects 26.11.1; `engines` accepts 22.12 or newer), npm 11.19.0, Rust and Cargo 1.99.0 (the `rust-toolchain.toml` pin), Python 3.11.17 and Playwright's Chromium headless shell. Dependencies were installed from the exact pins already declared in the manifests; `package-lock.json` and `src-tauri/Cargo.lock` were generated from those pins without running `make bootstrap`, so no version was upgraded.

## Executed checks

| Check | Result |
| --- | --- |
| `node scripts/project.mjs verify` (`make verify-source`) | Passed |
| `node scripts/project.mjs release` (`make verify-release`) | Passed: exact pins and both lockfiles |
| `npm run typecheck` (TypeScript 7.0.2, `tsc -b`) | Passed |
| Biome on all project sources (`src`, `tests`, `scripts`, root configs) | Passed, no diagnostics |
| `npm run lint` on the whole tree | Fails only on the vendored `public/flags/*.svg` (third-party assets); see open items |
| `npm test` | 11 frontend tests passed |
| `cargo fmt --all -- --check` | Passed |
| `cargo clippy --workspace --all-targets --locked -- -D warnings` | Passed |
| `cargo test --workspace --locked` | 14 Rust tests passed |
| `python3 -m unittest discover -s tests/sql` | 11 SQLite invariant tests passed |
| `python3 -m unittest discover -s tests/tools` | 7 build-tool tests passed |
| `npm run build:web` | Passed |
| `npm run test:e2e` (Playwright, Chromium) | 4 browser specifications passed |
| `npm run tauri -- build --no-bundle -- --locked` | Passed: macOS arm64 release binary |
| Launch smoke test of that binary | Started and stayed up; created a `0700` profile with `0600` database and lock files; the relay listened on `127.0.0.1` only |
| `npm audit` | 0 vulnerabilities |
| `cargo audit` | 0 vulnerabilities; 2 upstream warnings via Tauri's Linux GTK stack (`proc-macro-error` unmaintained, RUSTSEC-2024-0370; `glib` 0.18 `VariantStrIter` unsound, RUSTSEC-2024-0429) |

`verification-results.json` holds the same results in machine-readable form. The SQL suite executes the shipped migration and the actual query/matching SQL extracted from `db.rs`. The Rust suite exercises the parsers, vault, network policy, manifest rewriting and the database adapter. The browser specifications run against the read-only development preview, not the native application.

## iptv-org integration (October 13, 2026)

The same environment re-ran every suite after adding iptv-org sources (official playlists and the JSON catalogue selection) beside the unchanged own-M3U sources.

| Check | Result |
| --- | --- |
| `node scripts/project.mjs verify` | Passed; the new `iptv_org_catalog` command is declared in `build.rs` and the permission file |
| `npm run typecheck` | Passed |
| Biome on `src` and `tests` | Passed, no diagnostics |
| `npm run lint` (whole tree) | Still fails only on the vendored `public/flags/*.svg` diagnostics (pre-existing open item) |
| `npm test` | 16 frontend tests passed (5 new: code lists, aliases, official playlist paths, form-to-contract building) |
| `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets --locked -- -D warnings` | Passed |
| `cargo test --workspace --locked` | 21 Rust tests passed, 1 ignored (7 new: official URLs, streaming JSON limits, the origin/coverage/regions matrix, filters/aliases/options, serializer round trip through the M3U parser and database, aggregator network policy, version-1 database migration) |
| `cargo test -p iptv-core --test core -- --ignored live_` | Passed once against the live `iptv-org.github.io` data: 31,562 channels, 45,155 feeds and 17,968 streams parsed; 28 DE/TR news entries selected, serialized and re-parsed; 304 entries of `countries/uk.m3u` imported through the ordinary parser. Needs network; not part of `make check` |
| `python3 -m unittest discover -s tests/sql` | 12 SQLite invariant tests passed (migration 002 applied; version-1 upgrade covered) |
| `python3 -m unittest discover -s tests/tools` | 7 passed |
| `npm run build:web` | Passed |
| `npm run test:e2e` | 5 browser specifications passed (new: the source-type toggle renders the iptv-org form in the preview with imports still disabled) |
| Preview of the Sources page (`make dev-web`, built-in browser) | Source-type toggle, both selection methods and the pickers render; no console errors |

Not executed for this change: a native build, an iptv-org import inside the running native application (vault, job, activation) and playback of iptv-org streams. The live test covers download, parsing, selection and serialization with the production network policy, not the SQLite activation path inside a Tauri process.

## Playback network fixes and channel artwork (October 13, 2026)

Playing iptv-org streams in the native application produced policy, network, cancellation and player errors, and channel logos were never shown. The stream clients now send a browser-like default User-Agent, speak HTTP/1.1, keep one cookie jar per playback session, probe with a plain GET instead of a Range request, follow up to ten re-checked redirects and may accept unverified certificates per source consent; official-playlist imports skip streams the source policy cannot fetch; closing a finished session no longer cancels the next one; playback errors are reported as stream errors; and artwork is served through a new relay route from a bounded private cache.

| Check | Result |
| --- | --- |
| `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets --locked -- -D warnings` | Passed (reqwest gained the `cookies` feature; `Cargo.lock` updated) |
| `cargo test --workspace --locked` | 22 passed, 3 ignored (new: artwork sniffing, cache format, image policy, `channel_logo` through the vault) |
| `cargo test -p iptv-core --test core -- --ignored live_` | 3 live checks passed once: the dataset selection check as before; a real HLS stream from a public host relayed through the loopback relay (manifest rewritten, first segment fetched; one host answered 403 upstream); `countries/de.m3u` imported inside a running `Core` (288 channels) with a PNG logo served by the `/logo` route, then from the cache, and a wrong token rejected |
| `npm run typecheck`, Biome on `src` and `tests`, `npm test` | Passed, 16 tests |
| `python3 -m unittest discover -s tests/sql` | 12 passed (migration 003 applied) |
| `node scripts/project.mjs verify`, `npm run build:web`, `npm run test:e2e` | Passed, 5 specifications |

Not executed: launching the native application against these changes, artwork rendering inside the WebView under the updated CSP, Android, and playback of streams that need cookies or unverified certificates (covered by code and unit tests only).

## Player controls and engine fallbacks (October 13, 2026)

The player page was rebuilt with an icon toolbar that auto-hides over the video, fullscreen that shows only the picture, automatic fallback to the next stream variant when a stream fails before its first frame, distinct messages for codec, format and connection failures, and mpegts.js (pinned 1.8.2) for raw MPEG-TS/FLV streams that WebKit's `<video>` rejects; the relay probe now reports `mpegts` and `flv` containers.

| Check | Result |
| --- | --- |
| `cargo fmt --all -- --check`, clippy `-D warnings`, `cargo test --workspace --locked` | Passed, 22 tests, 3 ignored |
| `npm run typecheck`, Biome on `src` and `tests`, `npm test` | Passed, 16 tests |
| `npm run build:web`, `npm run test:e2e` | Passed, 6 specifications (new: player toolbar, error card and Back action in the preview) |
| Preview of the player page (built-in browser) | Top chrome, icon toolbar, volume slider and error card render |

Not executed: live playback with the rebuilt controls inside the native application, raw MPEG-TS playback through mpegts.js, and the variant fallback against a real failing stream.

## Focus styling, artwork centring and Fire OS measures (October 13, 2026)

Channel artwork is centred in its card; text fields and selects draw an accent border on focus instead of the WebView's light-blue ring while buttons and cards keep the strong ring; own styles no longer use `:has()`, `inset` or `backdrop-filter`, `Array.prototype.at` is gone, and the build lowers syntax to Chromium 84 / Safari 14. Remote behaviour: entering a page on a screen without hover no longer focuses the search field, Back first leaves a text field, the desktop player maps rewind, fast-forward and stop media keys, and the Android Media3 dialog handles the same keys (compiled only by `make build-android`).

| Check | Result |
| --- | --- |
| `npm run typecheck`, Biome on `src` and `tests`, `npm test` | Passed, 16 tests |
| `npm run build:web` with the lowered target | Passed |
| `npm run test:e2e` | Passed, 7 specifications (new: Back leaves the search field before the close dialog) |
| Preview (built-in browser) | Search field and Source select show the accent focus border |

Not executed: the Kotlin change (no local Android toolchain), any Fire OS device, and the hover-less focus behaviour on a real remote.

## Stream audit: "format not supported" on iptv-org streams (October 13, 2026)

A new ignored audit test (`live_relay_audit_of_public_streams`) drives the relay the way a native player does for 36 streams from the German, Turkish and US official playlists: plain, ranged (`Range: bytes=0-1`) and HEAD requests for the root playlist, then the first variant playlist and media segment, plus the advertised `CODECS`. An ffprobe pass over the same upstream streams showed H.264/AAC everywhere except one MPEG-2/MP2 stream that no browser can decode; codecs were not the cause.

| Finding | Before | After |
| --- | --- | --- |
| Ranged root playlist request through the relay | 21 of 30 reachable streams answered 502: the host honoured the range with a two-byte 206 and the relay tried to parse it as a manifest | 30 of 30 answer 200 |
| HEAD root playlist request through the relay | 4 of 30 answered 502 (hosts rejecting HEAD) | 30 of 30 answer 200 |
| Unreachable upstream hosts (offline, 403, timeouts) | 6 of 36 | 6 of 36, reported as a stream error and subject to variant fallback |

WebKit's native HLS player sends exactly those probes and reports any failure of the main resource as "format not supported", which produced the reported message. The relay now fetches playlist-like resources whole, re-fetches a ranged response that turns out to be a playlist, and answers HEAD from a GET. The desktop player uses hls.js first with native HLS as the fallback and maps relay and upstream failures to distinct messages. Checks: clippy, 23 Rust tests, 16 unit tests, typecheck, Biome, web build and 7 browser specifications pass; the audit and the other three live checks were run once more against the live hosts. Not executed: the native application against the rebuilt engine order.

## Passphrase vault removed (October 13, 2026)

The unlock screen, the Lock button, the `unlock`/`lock` commands, the `unlocked`/`vaultExists` status fields, `Error::Locked`, the Argon2 dependency and the vault page styles are gone. Secrets stay sealed with XChaCha20-Poly1305 under a random per-profile key (`credentials.key`, `0600`) that `Core::open` creates on first start; a profile still holding the former `credentials.vault` is reset once. Checks: clippy, Rust tests (new: key persistence, context binding, zeroization, damaged-key rejection, legacy-profile reset through `Core::open`), unit, SQL, tooling, typecheck, Biome, web build and browser specifications pass; `make check` passes.

## Label filters on both iptv-org methods (October 13, 2026)

Live `streams.json` carries exactly two labels, `Not 24/7` (1,805 streams) and `Geo-blocked` (1,202), which the catalogue selection already matched; the gap was that official playlists mark the same labels in channel names (`[Geo-blocked]`, `[Not 24/7]`) and were never filtered, and the toggles were hidden for that method. Both exclusions now default to on, apply to official playlists through the name markers (`Filters::excludes_official_name`) and are offered for both methods. Checks: clippy, Rust tests (defaults, name markers, catalogue exclusion), unit, typecheck, Biome, web build and browser specifications pass.

## Release workflow repair (October 13, 2026)

Release run 38437449018 (tag `v1.0.0`) passed the prepare, verify, Linux and Windows jobs and failed in two places, both fixed in `releases.yml`:

| Finding | Cause | Fix |
| --- | --- | --- |
| macOS universal: `lipo: unknown architecture` after the `.dmg` and `.app` had been built | `-verify_arch` received the binary after the architecture list, and Xcode 27's lipo rejects the documented order as well (`-verify_arch requires exactly one input file`) | The step reads `lipo -archs` and requires exactly the `arm64` and `x86_64` slices |
| Android armv7 and aarch64: `Failed to find package 'platforms;android-37'` | The Tauri CLI 2.12.2 host template declares `compileSdk = 37`, and Google publishes API 37 only as minor-versioned platforms (`platforms;android-37.0`, `37.1`, `37.2`); no channel offers `platforms;android-37` | The host step resolves every declared level to `platforms;android-N` or `platforms;android-N.0` from the stable listing and fails with that listing when neither exists; the SDK step installs only the NDK and build tools and no longer reinstalls `cmdline-tools;latest` into a second directory |

Reproducing the Android job on this machine (Tauri CLI 2.12.2 host, AGP 9.3.1, Gradle 9.6.1, Kotlin 2.2.10, JDK 21, NDK 30.0.16138531, platforms `android-37.0` and `android-36`) exposed a third defect the run had not reached: the player plugin imports `androidx.activity.ComponentActivity` and `OnBackPressedCallback`, but `tauri-android` keeps appcompat as an `implementation` dependency, so `compileReleaseKotlin` failed with unresolved references. The plugin now declares `androidx.activity:activity:1.13.0` (minimum compileSdk 36, AGP 8.9.1).

| Check | Result |
| --- | --- |
| `npm run tauri -- android init --ci`, `scripts/android-configure.mjs` and `--check` | Passed; the generated host declares `compileSdk = 37` / `targetSdk = 37` and compiled against the installed `android-37.0` platform (no `android-37` directory exists) |
| `npm run tauri -- android build --ci --target aarch64 --apk -- --locked` (macOS host) | Passed: `app-universal-release-unsigned.apk` (16.4 MB) containing only `lib/arm64-v8a/libiptv_lib.so`, which is what the ABI check of the collect step expects |
| `lipo -archs` slice check | Accepted a freshly linked arm64+x86_64 test binary and rejected a system binary carrying `arm64e` slices |
| `ruby -ryaml` parse of `releases.yml`, `node scripts/project.mjs verify` and `release`, `python3 -m unittest discover -s tests/tools` | Passed |
| `make check`, `make test-sql test-tools` after the change (the plugin's Gradle output is now gitignored, which Biome honours) | Passed: 24 Rust tests, 12 SQL and 7 tooling tests |

Not executed: the armv7 build, AAB packaging, APK signing, the GitHub Actions re-run of the release workflow and installation on a device.

## Streaming gaps (October 16, 2026)

An audit of the playback path (relay, manifest rewriting, network clients, desktop engines and the Android plugin) found these defects; each is fixed and, where a local test can reach it, covered:

| Defect | Effect | Fix |
| --- | --- | --- |
| The relay removed DASH `UTCTiming`; dash.js then tried its default clock server, which the CSP blocks, and the manifest `Date` header was not exposed through CORS | dash.js reported `TIME_SYNC_FAILED` (16) and the player stopped **every live DASH stream** with "cannot decode" | HTTP clock sources are relayed under the source policy, `direct` sources kept; upstream `Date` is forwarded and exposed; dash.js errors are mapped by code and clock, subtitle and buffer-pruning errors are not fatal |
| Relay error responses carried no CORS headers | The WebView saw every refusal as status 0, so the 403 (policy) and 415 (format) messages were unreachable | CORS headers on every media response, errors included, for the application's origins only (Rust test) |
| Resources expired 300 s after registration whenever another playlist was registered, under a hard cap of 8,192 with an O(n) prune per registration | On-demand HLS segments answered 410 after five minutes once a level, audio or subtitle playlist loaded; long DVR windows hit 413; large playlists rewrote in quadratic time | Resources live with their session under a 16,384 least-recently-used bound (Rust test) |
| The probe response was discarded and the player opened a second upstream connection | Slower start (second handshake); single-connection providers and one-time addresses refused the player | The probe response is parked for 20 s and serves the player's first plain request for the root |
| MPEG-TS was recognised only at offset 0; `video/mp2t` and `.ts` were ignored; `.m3u8` addresses were always parsed as playlists | Live TS starting mid-packet went through the failing `<video>` path first; a `.m3u8` address serving TS failed | `detect_kind` (playlist text, TS sync at any packet offset, FLV, content type, address) used by the probe and every relay response (Rust test) |
| One policy-rejected variant or rendition failed a whole HLS multivariant playlist; `$` in an HLS address was parsed as a DASH template | Streams with a plain-HTTP or off-host alternative failed; such addresses answered 415 | Rejected variants, renditions and hints are dropped, the playlist fails only when no variant remains; placeholders are parsed only in `SegmentTemplate` (Rust tests) |
| `METHOD=SAMPLE-AES` with the identity key format was rejected; key checks matched substrings | Clear sample-encrypted streams answered 415 | Attribute-exact key checks: AES-128 and identity SAMPLE-AES relayed, other key formats and `SAMPLE-AES-CTR` rejected (Rust test) |
| URL fragments in stream or redirect addresses failed the address policy | Such streams were reported as policy blocks | Fragments are dropped before the check |
| The HTTP client cache held its lock across DNS resolution | One slow lookup stalled every request of the session | Resolution happens outside the lock |
| Desktop player: a network failure after playback started was final, a live stream whose connection ended froze on its last frame, and the "Press Play" prompt stayed in the loading overlay | Live channels stopped on transient outages | Bounded reconnection through a fresh relay session (three per two minutes), `ended` handling, `capLevelToPlayerSize` (unit tests for the error mapping and budget) |
| Android Media3: falling behind the live window showed an error panel, a dropped live stream stayed ended, errors showed only the code name, playback started after 0.5 s of buffer | Stalled live channels required manual retries; frequent rebuffering | Rejoin the live edge on `ERROR_CODE_BEHIND_LIVE_WINDOW`, bounded reconnection on IO errors and live end, readable messages, 1.5 s / 3 s start thresholds |

| Check | Result |
| --- | --- |
| `make check` (verify-source, typecheck, Biome, unit tests, rustfmt, clippy `-D warnings`, cargo test) | Passed: 21 unit tests, 31 Rust tests (2 relay unit tests, 29 integration) |
| `make test-sql test-tools` | Passed |
| `make test-e2e` | 7 browser specifications passed |
| `./gradlew --offline :tauri-plugin-iptv-player:compileReleaseKotlin` (JDK 21, generated Android host) | Passed; the changed plugin compiled against Media3 |
| `live_relay_audit_of_public_streams` (three runs) and `live_relay_serves_a_public_iptv_org_stream` | 30 of 36 streams relay with root, ranged and HEAD requests answering 200, as before; the same 6 hosts are offline or refuse; one run saw a single transient HEAD 502 from a redirecting host that answered 200 in the other two. The live check relayed an HLS stream; its first candidate answered 403 because every variant of that playlist is plain HTTP on another host, which the policy correctly rejects |

Not executed: the native desktop application, a live DASH stream in the WebView, playback on an Android or Fire TV device and the full Android APK build.

## Workflow update (October 16, 2026)

Release run 38444833311 (tag `v1.0.0`, commit `750808b`) completed every job and attached eleven packages (Linux AppImage/deb/rpm, Windows NSIS/MSI, macOS universal `.dmg` and `.app.tar.gz`, unsigned Android APK/AAB for armv7 and aarch64), `SHA256SUMS` and a Sigstore bundle per file to the release. Those packages predate the streaming fixes; commits after `750808b` have no release packages until the workflow runs again (`workflow_dispatch` produces Actions artifacts only). Annotations on the latest verify and release runs contain only GitHub's macOS capacity notice.

Changes: every action stays pinned to the commit of its latest release, checked on October 16, 2026 through the GitHub API: `actions/checkout` v7.0.1, `actions/setup-node` v7.1.0, `actions/upload-artifact` v7.0.2, `actions/download-artifact` v8.0.2, `Swatinem/rust-cache` v2.9.2 and `sigstore/cosign-installer` v4.1.2 were current; `actions/setup-java` moved from v6.0.1 to v6.1.0 (no interface change for Temurin 21); Cosign's latest release is v3.1.3, inside the workflow's v3 gate. `verify.yml` gains `workflow_dispatch`, the npm download cache for jobs that run `npm ci` (the release workflow stays cache-free) and an `android` job that builds a debug aarch64 APK, so the Media3 plugin is compiled on every push instead of only at release time. The README documents installing releases, including the mandatory `xattr -cr /Applications/IPTV.app` step for the ad-hoc-signed macOS app; `docs/BUILDING.md` names the four Android signing secrets.

| Check | Result |
| --- | --- |
| Ruby YAML parse of both workflows | Passed |
| `node scripts/project.mjs verify`, Biome, `python3 -m unittest discover -s tests/tools` | Passed |
| Verify run 38907639373 (commit `af17b9d`, the streaming fixes and agent guides) | Passed: source, frontend and native checks on Ubuntu 24.04, macOS 15 and Windows 2025 |
| Verify run 38916981621 (commit `1bc9a83`, this change) | Passed all six jobs: source policy (under 1 min), frontend and browser tests (3 min), native checks on Ubuntu 24.04 (3 min), macOS 15 (3 min) and Windows 2025 (10 min), and the new Android debug build (aarch64, 6 min) |

Not executed: a run of `releases.yml` with setup-java v6.1.0 (the verify `android` job already uses that pin).

## Version 1.1.0 (October 16, 2026)

The version moves from `1.0.0` to `1.1.0` in every pinned place (`package.json` and the root entries of `package-lock.json`, `tauri.conf.json`, the three `Cargo.toml` files and their `Cargo.lock` entries, `AppStatus`, `statusSchema`, the preview status, the bootstrap User-Agent) and in both gates that hard-code it: `scripts/project.mjs verify` and the identity check of `releases.yml`, which accepts only the tags `1.1.0` or `v1.1.0`. Tauri derives the Android `versionCode` (1001000) from it. Release `v1.1.0` contains the streaming fixes, the workflow changes and the documentation since `v1.0.0`.

| Check | Result |
| --- | --- |
| `cargo metadata --locked --offline` | Passed: `Cargo.lock` matches the bumped manifests |
| `make verify-release` | Passed |
| `make check` | Passed: 21 unit tests, 31 Rust tests |
| `make test-sql test-tools` | Passed |
| `make test-e2e` | 7 browser specifications passed |

The packaging, signing and asset upload of `v1.1.0` run in the release workflow on GitHub; their result is shown on the release page and in the workflow run, not here.

## Application icon (November 4, 2026)

The red television with unreadable "IPTV" lettering was replaced by a text-free symbol in the application's blue on its navy, generated with Higgsfield (`public/ASSET_PROVENANCE.txt`). `scripts/icons.mjs` builds every size from `src-tauri/icons/source`. Android never showed the old icon: `tauri android init` writes the Tauri logo as the launcher on every host, only the TV banner was replaced, and `android-configure.mjs --check` passed regardless. The script now installs `src-tauri/icons/android` and `--check` fails without it.

| Check | Result |
| --- | --- |
| `make check` | Passed: source verification, typecheck, Biome, 21 unit tests, rustfmt, clippy `-D warnings`, 31 Rust tests with 4 ignored. This host resolves `rustc` to Homebrew 1.99.1 ahead of the rustup pin, so these ran on 1.99.1, not 1.99.0 |
| `make test-sql test-tools` | Passed, 12 and 8 tests (new: `--check` rejects stock launcher icons and accepts them after configuring) |
| Playwright, 7 specifications | Passed through a temporary configuration on port 1431, because another project held 1420 and `reuseExistingServer` would have tested it. The served `/icon.png` hash matched this checkout. `make test-e2e` itself did not run |
| `npm run tauri -- android init --ci`, `android-configure.mjs`, `--check` | `--check` failed on the stock logo, passed after configuring |
| `npm run tauri -- android build --ci --debug --target aarch64 --apk -- --locked` | Passed with rustup's 1.99.0 first on `PATH`; Homebrew's rustc has no Android standard library |
| `aapt2 dump badging` on that APK | Icon resolves to `res/mipmap-anydpi-v26/ic_launcher.xml` with foreground, background and monochrome layers; banner present; the launcher PNGs compared at mdpi and xxxhdpi show 0 differing pixels against `src-tauri/icons/android` |
| Android safe zone | 0 foreground pixels outside the 66dp circle at xxxhdpi |
| Extracted `.icns` and `.ico`, preview header (built-in browser) | 1024 master on Apple's 824 grid; `.ico` holds 16 to 256; header shows the 256 icon at 35 CSS pixels |

Not executed: the icon on any Android, Fire TV or Google TV launcher (no device or emulator image was available, so launcher shapes and themed colours were simulated), a release APK, and a packaged desktop build (`.app`, `.dmg`, installer) in the macOS Dock, Finder or Windows taskbar.

## Dependency upgrade (November 13, 2026)

`make bootstrap` moved every pin to its current stable release and regenerated both lockfiles (`Cargo.lock`: 501 packages resolved for Rust 1.100.0). Environment: macOS arm64, Node 24.22.2, npm 11.19.1, Rust and Cargo 1.100.0 through rustup (the `rust-toolchain.toml` pin; Homebrew's own `cargo` on `PATH` ignores the pin), Python 3.11.18, Playwright 1.65.0 with its Chromium headless shell. The version stays `1.1.0`.

| Area | Moved |
| --- | --- |
| npm runtime | `@ionic/react` 9.0.7 → 9.0.11, `@tanstack/react-virtual` 3.14.17 → 3.14.26, `@tauri-apps/api` 2.12.3 → 2.12.4, `dashjs` 5.2.1 → 5.3.0, `hls.js` 1.7.3 → 1.7.4, `react`/`react-dom` 19.3.0 → 19.3.1, `react-router` 8.4.0 → 8.5.1, `zustand` 5.0.15 → 5.1.0 |
| npm tooling | `@biomejs/biome` 2.5.15 → 2.6.7, `@playwright/test` 1.64.0 → 1.65.0, `tailwindcss`/`@tailwindcss/vite` 4.3.3 → 4.3.5, `@tauri-apps/cli` 2.12.2 → 2.12.4, `@types/node` 26.6.5 → 26.6.6, `@vitejs/plugin-react` 6.1.2 → 6.3.0, `vite` 8.3.4 → 8.3.8 |
| Crates | `tauri` 2.12.3 → 2.12.5, `tauri-build` 2.7.2 → 2.7.4, `tauri-plugin` 2.7.1 → 2.7.2, `tokio` 1.53.2 → 1.54.1, `rusqlite` 0.40.2 → 0.42.0 (bundled SQLite 3.54.1), `uuid` 1.28.0 → 1.29.2, `flate2` 1.1.10 → 1.1.11 |
| Toolchains | Rust 1.99.0 → 1.100.0, `.node-version` 26.11.1 → 26.13.1 (the 26 LTS line) |
| Already current | `mpegts.js`, `zod`, `typescript`, the React typings, the remaining crates, Media3 1.11.1, AndroidX Activity 1.13.0 |

Changelog review and resulting changes:

- Biome 2.6: `biome migrate` changed only the `$schema` URL. Biome 2.6 also formats and lints Markdown and YAML, which would have rewritten every table in `docs/` and both workflows; `biome.json` disables both languages so Biome keeps its 2.5 scope. The rules promoted to the recommended set report nothing in the sources.
- rusqlite 0.41 checks PRAGMA names against `pragma_list`; the code uses only `journal_mode` and `user_version`. No other listed change touches the APIs in use.
- dash.js 5.3.0: the numeric error codes in the 5.3.0 typings are identical to 5.2.1, so the mapping in `src/lib/playback.ts` (16, 21 and 33 not fatal) is unchanged; the settings and calls in `usePlayer.ts` are unchanged as well.
- react-router 8.5 deprecates its view-transition API; the application uses none of it. Ionic 9.0.8 to 9.0.11, zustand 5.1.0 (middleware only), React 19.3.1 (Server Components only), hls.js 1.7.4, TanStack Virtual, Vite and Tailwind are fixes without interface changes for this code.
- Tauri 2.12.4/2.12.5: fixes only (a mobile plugin late-response panic, an empty-path IPC panic); no capability, CSP, `generate_handler!` or Android template change.
- Playwright 1.65: the specifications use no page-object classes, CSS imports or aria snapshots, the parts its breaking changes touch.
- Rust 1.100 adds the Clippy lints `option_zip_none` and `needless_nonzero_get` and Cargo's `unused_dependencies` lint; none fires. tokio 1.54 raises its MSRV to 1.85.
- WebView floor: dash.js 5.3.0 adds two `??=` operators; the `chrome84` build target lowers them and the built bundle contains no logical assignment operator. Its only `Array.prototype.at` call (content steering) is unchanged from 5.2.1; the other `.at(` calls in the bundle are the application's own `CataloguePager.at`.

| Check | Result |
| --- | --- |
| `make check` | Passed, before and after rebasing onto the icon change: source policy, typecheck, Biome, 21 unit tests, rustfmt, Clippy `-D warnings` with no warning, 31 Rust tests (4 live checks ignored) |
| `make test-sql test-tools` | Passed on the rebased tree: 12 SQLite and 8 build-tool tests |
| Playwright, 7 specifications | `make test-e2e` passed before the rebase. On the rebased tree another project's dev server held port 1420, so the same specifications ran through a temporary configuration that starts this checkout's server on port 1431; all passed |
| `make verify-release`, `npm run build:web` | Passed |
| `npm run tauri -- android init --ci`, `android-configure.mjs`, `--check` | Passed (Tauri CLI 2.12.4 host) |
| `npm run tauri -- android build --ci --debug --target aarch64 --apk -- --locked` | Passed with JDK 21, NDK 30.0.16138531 and Rust 1.100.0; produced `app-universal-debug.apk` |
| `./gradlew --offline :tauri-plugin-iptv-player:compileReleaseKotlin` | Passed. It needs `tauri.settings.gradle`, which `tauri android build` or `dev` writes, not `init`. The plugin's only warning is AGP 9's deprecation of the `android { }` accessor in its `build.gradle.kts` |
| `npm audit` | 5 moderate entries for one advisory: `minimatch` 10.2.6 (GHSA-g3hv-75wg-m249) under `@ionic/react` → `@stencil/react-output-target` → `ts-morph`. The previous lock had the same version; the advisory postdates the October 13 audit. `ts-morph` belongs to Stencil's build-time code generator, which the application never loads. `npm audit fix --force` would downgrade Ionic to 8 and was not applied |
| `cargo audit` | 0 vulnerabilities; the same 2 upstream warnings as before |

Not executed: the APK on a device or emulator, a release APK, Node 26.13.1 locally, the native desktop build and launch, the `live_relay` checks (`relay.rs` is unchanged) and any playback.

## Workflow actions (November 13, 2026)

Three pinned actions were behind their latest release, checked through the GitHub API: `actions/setup-java` v6.1.0 → v6.2.0 (Liberica and Corretto version resolution, Maven mirrors), `Swatinem/rust-cache` v2.9.2 → v2.9.3 (cache cleanup pruning fix) and `sigstore/cosign-installer` v4.1.2 → v4.1.3 (its default Cosign moves to v3.1.4; the release workflow still passes its own `cosign-release`). Each stays pinned to the commit of its release tag, and no input changed. `actions/checkout` v7.0.1, `actions/setup-node` v7.1.0, `actions/upload-artifact` v7.0.2 and `actions/download-artifact` v8.0.2 were current.

| Check | Result |
| --- | --- |
| Ruby YAML parse of both workflows | Passed |
| `make verify-source`, `make test-tools` | Passed |

Not executed: a workflow run with the new pins; the verify workflow starts with the push.

## Android compile instructions (November 13, 2026)

`AGENTS.md` said the player plugin compiles alone after `make android-init`. On a fresh host that fails: `settings.gradle` reads `tauri.settings.gradle`, which `tauri_build::build` writes only in an Android build started by the Tauri CLI (it needs `TAURI_ANDROID_PROJECT_PATH` and the plugins' `DEP_*_ANDROID_LIBRARY_PATH`). The testing notes now list the debug APK build of the `android` job first and the plugin compile after it.

| Check, on a host without `src-tauri/gen/android` | Result |
| --- | --- |
| `make android-init` | Passed without prompts; no `tauri.settings.gradle` written |
| `./gradlew --offline :tauri-plugin-iptv-player:compileReleaseKotlin` right after `init` | Failed: `tauri.settings.gradle` does not exist (run after the first of two fresh `init`s; after the second the file was confirmed absent) |
| `npm run tauri -- android build --ci --debug --target aarch64 --apk -- --locked` | Passed; wrote `tauri.settings.gradle` and `app/tauri.build.gradle.kts` |
| The same Gradle compile afterwards | Passed |

## Local CI (December 4, 2026)

GitHub Actions now only packages releases. `verify.yml`, which ran on every push and pull request, is removed: its checks moved to `make ci` and `make build-android-debug`, and the security scans to `make security` and `make audit`. `.pre-commit-config.yaml` adds the git gates (before a commit: gitleaks, Biome, rustfmt, the source policy, actionlint and zizmor; before a push: `make check test-sql test-tools test-e2e` and `make trivy`), and `make schedule-audit` can install a weekly launchd audit. `releases.yml` keeps its `workflow_dispatch` and `release: published` triggers; it only gains a `shellcheck disable=SC2016` directive for the literal Markdown backticks in its step summary, which actionlint reported. There was no Dependabot configuration.

Environment: macOS on Apple M4, Node 24.23.0, npm 11.21.3, Python 3.11.18, gitleaks 8.30.1, trivy 0.76.2, actionlint 1.7.12, zizmor 1.33.1, pre-commit 4.7.0, cargo-audit 0.22.1, act 0.2.99. Homebrew's `cargo` 1.100.1 came first on `PATH`, so the Rust steps ran on it rather than the `rust-toolchain.toml` pin 1.100.0.

| Check | Result |
| --- | --- |
| `make install` | Passed (`npm ci`, `cargo fetch --locked`) |
| `make check` | Passed: source policy, typecheck, Biome, 21 unit tests, rustfmt, Clippy `-D warnings`, 31 Rust tests (4 live checks ignored) |
| `make test-sql test-tools` | 12 SQLite and 8 build-tool tests passed |
| `make build-web` | Passed |
| Playwright, 7 specifications | Passed through a temporary configuration on port 1431: another project's Vite server held port 1420, and the project configuration reuses an existing server outside CI |
| `make build-native` | Passed: macOS arm64 release binary |
| `make security` | Passed: gitleaks found no leak in 23 commits; trivy found no HIGH or CRITICAL vulnerability in either lockfile and no secret; actionlint and zizmor reported nothing. zizmor also passed with its online audits (`GH_TOKEN` set) |
| `pre-commit validate-config`; `pre-commit run --all-files` | Passed: all six pre-commit hooks |
| `pre-commit run trivy --hook-stage pre-push --all-files` | Passed |
| `make schedule-audit` template | The generated plist passed `plutil -lint`; `make -n schedule-audit` checked. The agent was not installed |
| `make audit` | Failed on two RustSec advisories published after the last upgrade: `cookie` 0.18.2 (RUSTSEC-2026-0594, fixed in 0.18.3) and `url` 2.5.8 (RUSTSEC-2026-0592, fixed in 2.5.9). Warnings: `chrono` unmaintained (RUSTSEC-2026-0543), `pin-project-lite` 0.2.17 yanked, and the two GTK-stack warnings. `npm audit --audit-level=high`, run alone because `make` stops at the first failure, passed with 2 moderate `minimatch` entries |

Not executed: the pre-push `test-suites` hook itself (its `make` targets ran above; with port 1420 taken it would test the other server); `make hooks`, so no hook is installed in this clone; `make act`, because the Docker daemon was not running (act also cannot read this repository's `extensions.worktreeConfig`, so the release `prepare` job would see no commit); `make build-android-debug`; a run of `releases.yml`.

## Dependency and runtime upgrade (December 4, 2026)

The working tree was emptied first: `node_modules/`, `dist/`, `src-tauri/target/`, `src-tauri/gen/`, the generated permission files and both lockfiles were removed. `make bootstrap` then resolved every pin from the live registries and regenerated `package-lock.json` and `src-tauri/Cargo.lock` (486 packages for Rust 1.100.1). Pins stay exact and the version stays `1.1.0`. Environment: macOS on Apple M4, Rust and Cargo 1.100.1 (Homebrew's `cargo` now matches the pin), Node 24.23.0 (`.node-version` 26.14.0 is not installed locally), npm 11.21.3.

| Area | Moved |
| --- | --- |
| npm runtime | `@ionic/react` 9.0.11 → 9.0.15, `@tanstack/react-virtual` 3.14.26 → 3.14.32, `@tauri-apps/api` 2.12.4 → 2.13.0, `react-router` 8.5.1 → 8.5.3 |
| npm tooling | `@biomejs/biome` 2.6.7 → 2.6.10, `@playwright/test` 1.65.0 → 1.65.2, `@tauri-apps/cli` 2.12.4 → 2.13.0, `@types/node` 26.6.6 → 26.6.11, `@types/react` 19.3.0 → 19.3.3, `@vitejs/plugin-react` 6.3.0 → 6.3.1, `vite` 8.3.8 → 8.4.1 |
| Crates | `tauri` 2.12.5 → 2.13.0, `tauri-build` 2.7.4 → 2.8.0, `tauri-plugin` 2.7.2 → 2.8.0, `rusqlite` 0.42.0 → 0.43.0, `url` 2.5.8 → 2.5.9, `uuid` 1.29.2 → 1.29.3, `zeroize` 1.9.1 → 1.9.2; in the lockfile `cookie` 0.18.2 → 0.18.3 |
| Toolchains and floors | Rust 1.100.0 → 1.100.1, now also `rust-version = "1.100.1"` with `edition` in `[workspace.package]`; `.node-version` 26.13.1 → 26.14.0 (the current LTS); `engines.node` `>=22.12.0` → `>=24.0.0`, `engines.npm` `>=10.9.0` → `>=11.0.0` |
| Already current | Media3 and the other npm packages and crates |

Release notes and resulting changes:

- rusqlite 0.43: preparing empty or comment-only SQL now fails with the new `Error::Empty`; three use-after-free fixes. The code prepares only non-empty literals and runs migrations through `execute_batch`, which skips an empty tail; it compiles unchanged.
- Tauri 2.13 (crate, CLI and API; `tauri-build` and `tauri-plugin` 2.8): on Linux it moves to gtk 0.19, webkit2gtk 3, wry 0.58 and tao 0.38 and no longer uses libxdo, so `releases.yml` stops installing `libxdo-dev` (no xdo crate remains in the lockfile). The CLI adds `pacman` to `"targets": "all"`; release builds pass explicit `--bundles`. The page URL on macOS and Linux becomes `tauri://localhost/`; the relay's CORS check compares the `Origin` header, which has no path. On Android, Tauri's own back callback is now enabled only while the WebView can go back; the player plugin registers its own always-enabled callback that forwards Back to the UI (`iptv-native-back`), which needs a device check. The new `asset://` media plugin applies only with the asset protocol enabled, and it is not.
- The other moves are patch releases or non-breaking minors (Vite 8.4); the suites below cover them.
- Code: `split_unquoted` uses `bool::toggle`. The `strip_prefix(..).unwrap_or_default()` in `m3u.rs` stays, because `str::trim_prefix` would return the line unchanged when the prefix is missing. There is no `Infallible` to replace with `!`. `[workspace.lints.cargo]` enables `unused_dependencies` for every member and reports nothing. `npm test` runs plain `node --test`, without the `--experimental-strip-types` flag Node 24 no longer needs. No script or test reads Cargo's internal `target/` layout; `releases.yml` reads only Tauri's `release/bundle` output.

| Check | Result |
| --- | --- |
| `make install` (fresh) | Passed: `npm ci` installed 111 packages; `cargo fetch --locked` |
| `make check` (cold `target/`) | Passed: source policy, typecheck, Biome, 21 unit tests, rustfmt, Clippy `-D warnings`, 31 Rust tests (4 live checks ignored); no Cargo lint or deprecation warning |
| `make test-sql test-tools` | 12 SQLite and 8 build-tool tests passed |
| `make build-web` | Passed |
| Playwright, 7 specifications | Passed on port 1431; another project's server still held port 1420 |
| `make build-native` | Passed: macOS arm64 release binary |
| `make security` | Passed: no leak in 25 commits, no HIGH or CRITICAL trivy finding, actionlint and zizmor clean |
| `make audit` | Passed: `cargo audit` reports 0 vulnerabilities in 486 crates and one warning (`chrono` unmaintained, RUSTSEC-2026-0543); the GTK-stack warnings and the yanked `pin-project-lite` left with Tauri 2.13. `npm audit` reports 0 vulnerabilities; the `minimatch` advisory no longer appears |
| `make verify-release` | Passed |

Not executed: `make build-android-debug` (Tauri 2.13 changes the Android host and back handling, so it is due before the next release), Android Back on a device, the Linux and Windows builds on the new gtk/webkit2gtk stack (the release workflow runs them), `make act`, any playback.

## Python baseline and linters (December 4, 2026)

The suites in `tests/sql` and `tests/tools` are the only Python code and use only the standard library. `pyproject.toml` declares `requires-python = ">=3.12"`, the interpreter of the release runner's Ubuntu 24.04, and a uv dev group with `ruff==0.17.6` and `mypy==2.4.1`, the latest PyPI releases; `uv.lock` pins them. `.python-version` selects 3.12, and the Makefile now runs the suites with `python3.12` instead of the first `python3` on `PATH` (3.11 on this host). `make lint-python`, part of `make ci` and of the pre-commit hooks, runs ruff and mypy. ruff sorted the imports and reformatted both files. mypy found two unchecked optionals: the `CHANNEL_FILTER` extraction now stops with a clear message when the constant is no longer a single literal, and `NODE` is an empty string rather than `None` when Node.js is absent. The suites stay on `unittest`, so no pytest dependency is added.

| Check | Result |
| --- | --- |
| `uv lock`, `make lint-python` | Passed: ruff check and format, mypy (no issues in 2 files) |
| `make test-sql test-tools` with `python3.12` | 12 and 8 tests passed |
| `make security` | trivy scanned `uv.lock`: no finding |
| `pre-commit run --all-files` | All eight pre-commit hooks passed |

## Release signing and workflow update (December 4, 2026)

`releases.yml` now applies operating-system signatures when their credentials exist and keeps keyless Sigstore as the signature of every package in every run. The Apple, Windows and Android secrets are read only by the desktop and Android build jobs, which run in the new `signing` deployment environment; each set is all-or-nothing, and an empty set falls back to the previous output (ad-hoc macOS, unsigned Windows, `unsigned` Android) with the Sigstore bundle as its only signature. With Apple credentials the macOS job imports the Developer ID certificate into a temporary keychain, Tauri signs with it by certificate hash, the job signs the disk image if Tauri did not, submits the disk image to `notarytool` once, staples the disk image and the application and requires `stapler validate` and `spctl` to accept both. With a Windows `.pfx` the job imports it into the user store and passes Tauri a `certificateThumbprint` configuration (SHA-256, RFC 3161 timestamp, `WINDOWS_TIMESTAMP_URL` or DigiCert), then requires `Get-AuthenticodeSignature` to report both installers valid. The secret names are the ones Tauri 2.13 documents (`APPLE_CERTIFICATE`, `APPLE_ID`, `APPLE_API_KEY`, ...), plus `APPLE_API_PRIVATE_KEY` for the `.p8` contents and `WINDOWS_CERTIFICATE` for the `.pfx`.

Other changes: `actions/setup-node` v7.1.0 → v7.2.0, `actions/setup-java` v6.2.0 → v6.3.0 (its Java problem matcher is now opt-in; this workflow does not use it) and `sigstore/cosign-installer` v4.1.3 → v4.1.4, each pinned to the commit of its tag as read through the GitHub API; `actions/checkout` v7.0.1, `actions/upload-artifact` v7.0.2 and `actions/download-artifact` v8.0.2 were current. `prepare` still resolves Cosign itself: the latest release is v3.1.6, which fixes four advisories, while cosign-installer v4.1.4 defaults to v3.1.5. The verify job adds `actions/setup-python` v7.1.0 (from `.python-version`) and `astral-sh/setup-uv` v10.4.2 (uv 0.13.13, cache disabled) and runs `make lint-python`, which `make ci` already ran but the release did not. macOS builds move from `macos-15` to `macos-26`, whose image lists the same bash 3.2 and Python tool cache. Every Ubuntu job stays on 24.04: `ubuntu-latest` is now 26.04, but Linux packages built there would require its newer glibc. The two permissions that grant write access carry the comments zizmor's pedantic audit asks for.

Environment: macOS on Apple M4, actionlint 1.7.12 with shellcheck 0.12.0, zizmor 1.33.1, uv 0.13.12, `/bin/bash` 3.2.57 (the macOS runner's shell).

| Check | Result |
| --- | --- |
| actionlint (with shellcheck) | No findings |
| zizmor, default and `--persona=auditor`, online (`GH_TOKEN` set) | No findings; `secrets-outside-env` (four findings for the Android secrets before) and `undocumented-permissions` (two) are resolved |
| The macOS signing step under `/bin/bash` 3.2 | No credentials: `mode=adhoc`, identity `-`; a certificate alone, an identity alone, a notarization set alone and both notarization sets each fail with the partial-configuration error |
| The notarization result parser | `Accepted` and `Invalid` JSON and non-JSON output parsed as expected |
| Ruby YAML parse of `releases.yml` | Passed |
| `make check` | Passed: source policy, typecheck, Biome, 21 unit tests, rustfmt, Clippy `-D warnings`, 31 Rust tests (4 live checks ignored) |
| `make test-sql test-tools`, `make lint-python` | 12 SQLite and 8 build-tool tests passed; ruff and mypy clean |
| `make security` | Passed: no leak in 28 commits, no HIGH or CRITICAL trivy finding, actionlint and zizmor clean |

Not executed: a run of `releases.yml`, so none of the new steps has run on GitHub-hosted runners; the PowerShell steps (no PowerShell on this host); Developer ID signing, notarization and stapling, and Authenticode signing, because no certificate is available here and none is configured in the repository; the `macos-26` image.

## Dependency refresh (December 11, 2026)

Following the dependency skill, `node_modules/`, `dist/`, `src-tauri/target/`, `src-tauri/gen/`, the generated permission files, `.venv/` and the three lockfiles were removed. `make bootstrap` then resolved every pin from the live registries and regenerated `package-lock.json` and `src-tauri/Cargo.lock` (486 crates); `uv lock` regenerated `uv.lock`. Pins stay exact and the version stays `1.1.0`. Environment: macOS on Apple M4, Rust and Cargo 1.100.1, Node 24.24.0 (`.node-version` 26.15.0 is not installed locally), npm 11.21.3, Python 3.12.16, uv 0.13.14.

| Area | Moved |
| --- | --- |
| npm runtime | `@ionic/react` 9.0.15 → 9.1.0, `@tanstack/react-virtual` 3.14.32 → 3.14.34, `hls.js` 1.7.4 → 1.7.5, `react-router` 8.5.3 → 8.5.4 |
| npm tooling | `@playwright/test` 1.65.2 → 1.66.0 (Chromium 160), `@types/node` 26.6.11 → 26.6.12, `vite` 8.4.1 → 8.4.2 (with `rolldown` 1.3.4 → 1.4.0 in the lockfile) |
| Crates | `rusqlite` 0.43.0 → 0.44.0 (with `libsqlite3-sys` 0.40 → 0.41, bundled SQLite 3.55.0), `serde` 1.0.229 → 1.0.230, `serde_json` 1.0.154 → 1.0.157, `chrono` 0.4.45 → 0.4.46, `getrandom` 0.4.3 → 0.4.4; 24 further lockfile entries moved by a patch release or, for `cc` and `unicode-segmentation` (both to 1.14), a non-breaking minor, plus `r-efi` 6 → 7 and `sqlite-wasm-rs` 0.6 → 0.7, which only UEFI and wasm targets build |
| Runtimes and tools | `.node-version` 26.14.0 → 26.15.0 (the current LTS, a security release); `ruff` 0.17.6 → 0.17.7; the release workflow's uv 0.13.13 → 0.13.14; `biome.json` `$schema` 2.6.7 → 2.6.10 through `biome migrate`, matching the installed Biome |
| Already current | Rust 1.100.1, Media3, Tauri 2.13, mypy 2.4.1, Cosign v3.1.6 and every pinned workflow action |

Release notes and resulting changes:

- rusqlite 0.44 (a breaking `0.x` minor): it refactors `ToSql`, deprecates its `chrono` integration, removes the virtual-table lifetime and bumps the bundled SQLite. The project enables only `bundled`, implements neither `ToSql` nor `FromSql`, uses no virtual tables and passes `chrono` timestamps as `i64`, so the code compiles unchanged with Clippy `-D warnings` and no deprecation warning.
- Playwright 1.66: its breaking changes cover `locator.waitForFunction()` with async predicates, aria snapshots and the default path of cookies added with a `url`; the specifications use none of them.
- Ionic 9.1 adds features only. The other moves are patch releases.
- WebView floor: the bundle rolldown 1.4 builds for `chrome84`/`safari14` contains no logical assignment operator (`??=`, `||=`, `&&=`).

| Check | Result |
| --- | --- |
| `npx playwright install chromium` | Installed the Chromium build for Playwright 1.66 |
| `make ci` (fresh `make install`, cold `target/`) | Passed: source policy, typecheck, Biome, 21 unit tests, rustfmt, Clippy `-D warnings`, 31 Rust tests (4 live checks ignored), ruff and mypy, 12 SQLite and 8 build-tool tests, web build, 7 Playwright specifications, macOS arm64 release binary |
| `make security` | Passed: no leak in 30 commits, no HIGH or CRITICAL trivy finding, actionlint and zizmor clean |
| `make audit` | Passed: `cargo audit` reports 0 vulnerabilities in 486 crates and the known `chrono` unmaintained warning (RUSTSEC-2026-0543); `npm audit` reports 0 vulnerabilities |
| `make verify-release` | Passed |

`npm ci` warns that `fsevents` 2.3.3, already in the previous lockfile as an optional dependency of Playwright, has an install script not covered by npm's `allowScripts`; the warning does not fail the install.

Not executed: `make build-android-debug` (Tauri, Media3 and the player plugin did not move), the Linux and Windows builds, a run of `releases.yml`, any playback.

## Version 1.1.1 (December 11, 2026)

The version moves from `1.1.0` to `1.1.1` in every pinned place (`package.json` and the root entries of `package-lock.json`, `tauri.conf.json`, the three `Cargo.toml` files and their `Cargo.lock` entries, `pyproject.toml` and its `uv.lock` entry, `AppStatus`, `statusSchema`, the preview status, the bootstrap User-Agent) and in both gates that hard-code it: `scripts/project.mjs verify` and the identity check of `releases.yml`, which now accepts only the tags `1.1.1` or `v1.1.1`. The lockfile entries were rewritten by `npm install --package-lock-only`, `cargo update --workspace --offline` and `uv lock`; no third-party entry moved. Tauri derives the Android `versionCode` (1001001) from it. Release `v1.1.1` contains the new application icon, the dependency and toolchain upgrades, the local CI and the release signing workflow since `v1.1.0`.

| Check | Result |
| --- | --- |
| `cargo metadata --locked --offline` | Passed: `Cargo.lock` matches the bumped manifests |
| `make verify-release` | Passed |
| `make check` | Passed: 21 unit tests, 31 Rust tests (4 live checks ignored) |
| `make test-sql test-tools` | Passed: 12 SQLite and 8 build-tool tests |
| `make lint-python` | Passed: ruff and mypy |
| `make test-e2e` | 7 browser specifications passed |
| `make security` | Passed: no leak in 31 commits, trivy, actionlint and zizmor clean |

No signing credentials are configured in the repository or a `signing` environment, so the release packages take the documented fallback: ad-hoc signed macOS without notarization, Windows installers without Authenticode, Android outputs named `unsigned`, and a Sigstore bundle for every package. The packaging, signing and asset upload of `v1.1.1` run in the release workflow on GitHub; their result is shown on the release page and in the workflow run, not here.

## Release trial run and signing retry (December 11, 2026)

Before publishing `v1.1.1`, `releases.yml` was dispatched on `main` at the version commit (run 48781880052). It was the first GitHub run of the signing environment steps and the `macos-26` image.

| Attempt | Result |
| --- | --- |
| 1 | Identity, verification and the Linux, Windows, macOS and Android armv7 builds passed. Android aarch64 failed: Maven Central answered the Gradle plugin downloads with `429 Too Many Requests`. |
| 2 (failed jobs) | Android aarch64 passed. Signing failed on the first file: `rekor.sigstore.dev` returned `500 unexpected result from transparency log`. |
| 3 (failed jobs) | Nine of the twelve files were signed and passed `cosign verify-blob` with the exact workflow identity and commit; the tenth upload got the same 500. |

The macOS and Windows steps took the documented fallback because no credentials are configured: ad-hoc signature without notarization, and no Authenticode. Sigstore's status page reported the cause as an incident in Rekor v1: intermittent upload errors from a storage limit in the log's database, with the advice that a retry may succeed.

A single rejected upload failed the whole release, so the `sign` job now retries each `cosign sign-blob` up to five times with a growing pause (15 to 60 s). It removes a partial bundle between attempts. Every bundle still has to pass the same identity verification, and the job timeout rises from 20 to 30 minutes to cover the pauses. A local test with a stub `cosign` showed the expected behaviour: an always-successful file is signed once, a file that fails twice succeeds on the third attempt, and one that always fails stops after five attempts with no bundle left and a non-zero exit.

A second trial on the retry commit (run 48795389476) built all seven packages. Its signing job made all five attempts on the first file; Rekor answered every one with `502 Server Error`. After Sigstore marked the incident resolved (14:31 UTC), re-running that job signed and verified every package and `SHA256SUMS` on the first attempt. Release `v1.1.1` was then published on the same commit. Its run (48803995576) passed all nine jobs and attached 24 assets: the 11 packages, `SHA256SUMS` and one Sigstore bundle each. The packages were not downloaded or installed here.

## Repository cleanup (December 15, 2026)

| Check | Result |
| --- | --- |
| `make clean-all` | Passed twice in a temporary fixture. Removed local dependencies and generated output while preserving the lockfile. |
| `make test-sql test-tools` | Passed all 12 SQLite tests and 10 build-tool tests, including cleanup scope and symlink refusal. |
| `make check` | Passed with loopback access for the Rust relay tests. Biome reported eight existing CSS specificity warnings. |
| `UV_NO_CACHE=1 make lint-python` | Passed Ruff and mypy. |
| `make ci` | Passed, including all seven browser tests and the unbundled macOS build. |

## MIT license notice (December 22, 2026)

The project was already under the MIT License, but the notice named a year and a person, the crates and `pyproject.toml` declared no license, and no installer contained the text. `LICENSE` now carries `Copyright (c) DevSolux (www.devsolux.com)`, the crates inherit `license = "MIT"` from `[workspace.package]`, and Tauri ships `LICENSE` as a bundled resource. `bundle.licenseFile` stays unset because it adds a license prompt to the installers. Application artwork and flags are not covered; see `public/ASSET_PROVENANCE.txt`.

| Check | Result |
| --- | --- |
| MIT body against the SPDX `MIT.txt` and the OSI page | Identical apart from line breaks and quote style |
| `cargo metadata --no-deps --locked` | All three crates report `MIT`; `Cargo.lock`, `package-lock.json` and `uv.lock` unchanged |
| `npm pack --dry-run --ignore-scripts` | Contains `LICENSE` |
| `cargo package --list` | The crates do not contain `LICENSE`; they are `publish = false` and ship only inside the application |
| `make verify-release`, `make typecheck`, `npm run lint`, `npm test`, rustfmt | Passed: 21 unit tests |
| `make lint-python`, `make test-sql test-tools` | Passed: 12 SQLite and 10 build-tool tests |
| `make test-e2e` | 7 browser specifications passed |
| `make security` | Passed |
| `cargo clippy ... -D warnings`, `cargo test --workspace --locked` | Passed: 31 Rust tests (4 live checks ignored) |
| `tauri build` and, with `CI=true` and the ad-hoc identity `releases.yml` uses, `tauri bundle --bundles app,dmg` on macOS arm64 | The app and the disk image contain a byte-identical `LICENSE`, show the notice as the application copyright, pass `codesign --verify --deep --strict` and have no license prompt |
| `tauri android init`, `make build-android-debug` | Passed with the rustup toolchain first on `PATH`: the debug aarch64 APK contains a byte-identical `assets/LICENSE` |

Without `CI=true` the disk image step failed here because the terminal may not control Finder, which only arranges the image window. Not executed: the Linux and Windows packages; their `LICENSE` paths come from Tauri's bundler source. The published `v1.1.1` packages predate this change and do not contain `LICENSE`.

## Dependency upgrade (December 22, 2026)

`make bootstrap` resolved every pin from the live registries and regenerated `package-lock.json` and `src-tauri/Cargo.lock` (467 crates); `uv lock` regenerated `uv.lock`. AndroidX Activity, the Python tools, `.node-version` and the release workflow's uv were compared with their registries by hand, because bootstrap does not cover them. Pins stay exact and the version stays `1.1.1`. Environment: macOS on Apple M4, Rust and Cargo 1.100.1, Node 24.24.0, npm 11.21.3, Python 3.12.16, uv 0.14.0.

| Area | Moved |
| --- | --- |
| npm runtime | `@ionic/react` 9.1.0 → 9.1.1, `@tanstack/react-virtual` 3.14.34 → 3.15.4, `react-router` 8.5.4 → 8.5.5, `zustand` 5.1.0 → 5.1.1 |
| npm tooling | `@biomejs/biome` 2.6.10 → 2.6.12, `@playwright/test` 1.66.0 → 1.66.1, `@tauri-apps/cli` 2.13.0 → 2.13.1, `@types/react` 19.3.3 → 19.3.4, `@vitejs/plugin-react` 6.3.1 → 6.4.0, `typescript` 7.0.2 → 7.1.2, `vite` 8.4.2 → 8.4.5 |
| npm override | new: `html-react-parser` 6.1.13, see below |
| Crates | `tauri` 2.13.0 → 2.13.1, `tauri-build` and `tauri-plugin` 2.8.0 → 2.8.1, `tokio` 1.54.1 → 1.55.0, `quick-xml` 0.42.0 → 0.43.0; about 40 further lockfile entries |
| Android | Media3 1.11.1 → 1.11.2, `androidx.activity` 1.13.0 → 1.13.1 |
| Runtimes and tools | `.node-version` 26.15.0 → 26.15.1 (the current LTS); `mypy` 2.4.1 → 2.5.0, `ruff` 0.17.7 → 0.17.8; the release workflow's uv 0.13.14 → 0.14.0 |
| Already current | Rust 1.100.1, every pinned workflow action and Cosign |

Release notes and resulting changes:

- quick-xml 0.43 (a breaking `0.x` minor): the breaks are in serde serialization, `Writer` and a new parameter of `normalize_attribute_value()`, none of which the project calls. The parsers gain a 10 MB entity-expansion limit, an error for recursive entities and the rejection of `&#xFFFE;` and `&#xFFFF;`.
- tokio 1.55: the `full` feature no longer enables `parking_lot`; the project selects its features one by one.
- Tauri 2.13.1, Media3 1.11.2 and Ionic 9.1.1 are fixes. TypeScript 7.1 changes no default the project relies on. TanStack Virtual 3.15 changes `scrollToIndex` and the initial offset; the browser specifications cover the grid position.
- `npm audit` reported six high findings after the upgrade: a `domutils` 3 advisory that reaches `@ionic/react` through `@stencil/react-output-target` and `html-react-parser` 5. Only Stencil's server rendering loads that package, so the shipped bundle does not contain it. The exact override to `html-react-parser` 6.1.13 clears the findings; the dependency skill says when to remove it.
- Biome 2.6.12 formats one type alias differently (`src/lib/iptv-org.ts`).

| Check | Result |
| --- | --- |
| `make verify-release`, `make typecheck`, `npm run lint`, `npm test` | Passed; 21 unit tests |
| Clippy `-D warnings`, `cargo test --workspace --locked` | Passed; 31 Rust tests, 4 live checks ignored |
| `make lint-python`, `make test-sql`, `make test-tools` | Passed; 12 SQLite and 10 build-tool tests |
| Web build, `make test-e2e` | Passed; 7 Playwright specifications |
| `npm run tauri -- build --no-bundle -- --locked` | Passed: macOS arm64 release binary |
| `make android-init build-android-debug` | Passed: debug aarch64 APK with the Media3 1.11.2 player plugin |
| `make security` | Passed: no leak in 37 commits, no HIGH or CRITICAL trivy finding, actionlint and zizmor clean |
| `make audit` | Passed: `cargo audit` reports 0 vulnerabilities in 467 crates and the known `chrono` unmaintained warning (RUSTSEC-2026-0543); `npm audit` reports 0 vulnerabilities |

Not executed: the Linux and Windows builds, a run of `releases.yml`, installing the APK on a device, any playback.

## Source audit (December 23, 2026)

The Rust core, the Tauri host, the Android plugin and the React UI were read against the vulnerability classes of the bughunter skills that fit a local application (server-side request forgery, race conditions, resource exhaustion, mishandled exceptional input, business logic). Every defect below has a regression test that fails without its fix, except the one marked *, which was established from the code and whose test covers the new helper only. No provider or other external system was probed beyond the project's own live relay checks.

| Defect | Effect | Fix |
| --- | --- | --- |
| Favorites, manual guide mappings and source removal read before they wrote in one deferred transaction | SQLite does not wait in that case: the action failed at once with a storage error while an import wrote a batch | Every writing transaction takes the write lock first |
| Search folded case for ASCII only | "özel" did not find "ÖZEL"; Cyrillic and Greek names matched only in the exact case | Search uses the stored normalized name |
| LAN consent applied to every artwork address | A playlist could make the application request any private address on the network, contrary to `SECURITY.md` | Artwork reaches private addresses only on the hosts the source names |
| Channels sharing one logo address wrote the same temporary file | A truncated image could be cached, or the write failed | One temporary file per writer |
| Only the headers of an artwork download had a deadline * | A host that trickles bytes could hold one of four download slots for hours | The body has its own 20 second deadline |
| A blank `http-user-agent` replaced the default agent | Providers that require an agent refused the stream | Blank header values are ignored |
| HLS advertising metadata with an address outside the source | The whole playlist was refused although players skip such tags | Only segments, parts, keys and maps are required |
| HLS blocking reloads were advertised but not relayed | Media3 polls the provider several times per second on Low-Latency streams | The attributes are removed |
| DASH segment templates inherited across a lower `BaseURL` | Segments were requested from the wrong address | Segment information moves down before it is rewritten, within a 32 MiB bound |
| DASH representation IDs such as `video=401000` | Every segment was refused with 403 | Characters that cannot change the path or host are accepted |
| Manifests with legacy-encoded titles or unrequested gzip | The stream was refused as unsupported | Both are read within the manifest limit |
| A refused source removal | The error appeared behind the open dialog, and removing one source cleared a filter on another | The dialog shows the error; the other filter stays |

`chrono`, unmaintained since RUSTSEC-2026-0543, was replaced by `time`, which the dependency tree already contained; three crates left the lockfile with it. The accepted XMLTV timestamp forms are pinned by a test that passed on both implementations.

| Check | Result |
| --- | --- |
| Every core commit on its own: rustfmt, `cargo test -p iptv-core`, Clippy `-D warnings` | Passed for all 12 |
| `npm ci`, `make typecheck`, `npm run lint`, `npm test` | Passed; 21 unit tests |
| Clippy `-D warnings`, `cargo test --workspace --locked` | Passed; 43 Rust tests, 4 live checks ignored |
| `make verify-source verify-release lint-python test-sql test-tools` | Passed; 12 SQLite and 10 build-tool tests |
| `make test-e2e` | Passed; 8 Playwright specifications |
| `cargo test ... -- --ignored live_relay` | Passed: 28 of 36 public iptv-org streams relayed down to a segment, 6 did not respond, 2 answer with an HTML "404 Not Found" page declared as a playlist |
| `make build-native`, `make build-android-debug` | Passed: macOS arm64 release binary, debug aarch64 APK |
| `make security` | Passed: no leak in 51 commits, no HIGH or CRITICAL trivy finding, actionlint and zizmor clean |
| `make audit` | Passed: `cargo audit` reports 0 vulnerabilities and no warning in 463 crates; `npm audit` reports 0 vulnerabilities |

Not executed: playback of a Low-Latency HLS, Unified Streaming DASH or gzip-encoded stream, artwork from a LAN host, the Linux and Windows builds, any device.

## Three signing cases and the SoluxHub package (December 24, 2026)

SoluxHub, the DevSolux launcher for the Mac, installs IPTV and its updates from `IPTV-<version>-macos-universal.app.tar.gz` and its Sigstore bundle. The release workflow follows its contract:

- `prepare` decides from the five Apple secrets how the Mac app is signed: with the Apple ID and the certificate notarized, with the certificate alone signed by the Developer ID but not notarized (refused before), without a certificate ad-hoc. Half a set stops the run before anything is built. The App Store Connect key and `APPLE_SIGNING_IDENTITY` are no longer read; the identity comes from the certificate, which must belong to the team `BJN7MCFNM8`.
- `codesign --verify --deep --strict` checks the application in every run, not only before a notarization. With a certificate the team, the hardened runtime and the timestamp are checked too.
- The package is made with `COPYFILE_DISABLE=1`, so macOS adds no hidden `._` files.
- Cosign is pinned to v3.1.7 instead of being resolved in each run. All other action pins were already the latest releases, checked through the GitHub API.
- Only the tag `v<version>` is accepted, no longer the bare version. On the release, bundles are uploaded before the packages they belong to.

The application contained no updater: no plugin, command, permission, key or endpoint names one.

Environment: macOS on Apple silicon, Node 24.24.0, Rust 1.100.1, `/bin/bash` 3.2.57 (the macOS runner's shell).

| Check | Result |
| --- | --- |
| The decision step with all 32 combinations of set and empty secrets | As in the table of [releasing](RELEASING.md#signing); 28 half sets fail and name the secrets |
| The certificate step under bash 3.2 with a stand-in for `security` | One Developer ID of the team is used; another team, no, two or a development identity and a broken file fail; without a certificate no keychain is touched |
| The signature step with a stand-in for `codesign` | Another team, no hardened runtime, no timestamp, a broken signature and a second application fail |
| The notarization step with stand-ins for `xcrun`, `codesign` and `spctl` | Accepted: image and application stapled and checked; a refusal, no answer and a refusal by Gatekeeper fail the step |
| `tauri build --target aarch64-apple-darwin --bundles app,dmg`, ad-hoc | Passed; the signature is intact and has the hardened runtime |
| The workflow's own signature and collect steps on that build, then SoluxHub's package check | Accepted: bundle ID, version, one `IPTV.app`, no hidden files |
| `make ci` | Passed: source policy, typecheck, Biome, 21 unit tests, rustfmt, Clippy, 43 Rust tests (4 live checks ignored), ruff and mypy, 12 SQLite and 10 build-tool tests, web build, 8 Playwright specifications, macOS arm64 release binary |
| `make security`, and zizmor with its online audits | Passed: no leak, no HIGH or CRITICAL trivy finding, actionlint and zizmor clean |

Not executed: a run of `releases.yml`; Developer ID signing and notarization with real credentials; a universal build, because the `x86_64-apple-darwin` target is not installed here (`lipo` was replaced by a stand-in for the collect step); the Linux, Windows and Android builds.

## Release contract, version 5 (December 24, 2026)

One workflow, `release.yml`, replaces `releases.yml`. It builds six native targets, signs every file with Sigstore and publishes in one step. All other checks run locally, once before a release ([releasing](RELEASING.md)). The universal Mac app, the `.deb`, `.rpm` and `.msi` packages, the Android job and the pre-push hook are gone.

Where the checks of the old workflow and hooks are now:

| Before | Now |
| --- | --- |
| `releases.yml`, exact pins and lockfiles | `make verify-release`, part of `make ci`; also before each build of a release |
| `releases.yml` job `verify`: project checks, Python linters, SQL and tool suites, browser tests | `make ci` |
| `releases.yml`, identity and version | `make verify-source`, `make release-check` and the job `prepare` |
| `releases.yml`, architecture, signature and names of the desktop packages | `scripts/release-macos.mjs`, `release-windows.mjs`, `release-linux.mjs` and `release.mjs files` |
| `releases.yml`, Android packages | `make build-android`, by hand |
| pre-push hook `test-suites` | `make ci` |
| pre-push hook `trivy` | `make security`. Its search for secrets in the working tree is left to gitleaks |

Environment: macOS on Apple silicon, Node 24.24.0, Rust 1.100.1, Python 3.12.16, Docker with linux/arm64 containers. Other builds kept the computer busy (load average 50 to 90 on 10 cores), so the times are upper limits.

| Check | Result |
| --- | --- |
| `make security` | Passed: no leak in the history, no HIGH or CRITICAL trivy finding, actionlint and zizmor clean |
| `make audit` | Passed: no known vulnerability in the npm, Cargo and Python packages. It lists four newer versions: `@ionic/react`, `vite`, `uuid`, `thiserror` |
| Pre-commit hook on 14 changed files | Passed in 6.9 s |
| `make act`: the job `prepare` as a dry run, without secrets | Passed |
| Steps of `sign` and `publish`, signing plan, Apple's tools, Azure and `gh` with stand-ins (`tests/tools/test_release*.py`) | Passed: every signing case, every failure listed in the contract, and no release after a manual start |
| Mac app for Apple silicon: `tauri build`, `tauri bundle`, then `release-macos.mjs sign`, `pack` and `check` without secrets | Passed on the unpacked copy: archive, bundle ID, version, minimum macOS, architecture and signature. It started with a temporary home folder and ended cleanly. The list of keychains did not change |
| Windows installer: Tauri's NSIS script with `hooks.nsh` around an empty program, compiled in Linux | Compiles; the installer asks for no administrator rights. It was not run |
| SoluxHub's own check `a_finished_package_is_accepted` on that Mac package, with a stand-in for Sigstore | Accepted and installed into a temporary folder |
| `make release-check` in a temporary copy with version 1.1.2 | Passed. `make ci` took 33 minutes with an empty build cache on the busy computer: exact pins, source rules, types, Biome, unit tests, rustfmt, Clippy, 43 Rust tests (4 live checks ignored), ruff, mypy, 12 SQLite and 59 tool tests, web build, 8 browser tests, native build |
| `make release-tag` in that copy | Creates `v1.1.2` on the checked commit. Refuses without a passed check, after a failed one, with an uncommitted file, on a later commit and a second time |

The first `make release-check` found a regression of this change: a missing lockfile was reported as a raw file error. The version check now looks for the lockfiles first.

The Linux arm64 AppImage was built and packed with the commands of the workflow in a linux/arm64 Ubuntu 24.04 container, then started with `scripts/start-appimage.sh`. This found four defects, now fixed:

- linuxdeploy leaves out libraries that it expects on every computer. On Debian 13 and AlmaLinux 10 the app did not start at all (`libgpg-error.so.0`), on Fedora 45 it opened no window (`libGLESv2.so.2`). `release-linux.mjs` adds these libraries now.
- The GStreamer plugin for FFmpeg (`libgstlibav.so`) did not load without `libasound.so.2`, which is included as well now.
- The window had the class `iptv` instead of `com.devsolux.iptv`, so a desktop could not match it to the menu entry of SoluxHub.
- The app showed the fixed text `1.0` as its version. It now takes the version from `package.json`.

| Check | Result |
| --- | --- |
| `release-linux.mjs bundle` and `check`, `release.mjs files` for linux-aarch64 | Passed, 161,253,896 bytes |
| `start-appimage.sh` on Debian 13, Fedora 45 and AlmaLinux 10, arm64, with nothing installed but graphics drivers, `libX11-xcb` and a font | On all three the window with the ID `com.devsolux.iptv` opened, the page process ran, and closing the window ended the app with code 0. 68 s for all three |
| `cargo clippy -p iptv` on Linux, for the code that only Linux compiles | Passed |
| Picture of the window on Debian 13 and Fedora 45 | Text, icons and layout are complete. This package still showed `1.0` |

One packing attempt stopped with `failed to run linuxdeploy` without a reason in its output; the next six passed. The cause is not known. The script now runs the bundler with `--verbose`, so a failure shows its reason. The bundled fontconfig is older than the font rules of Fedora 45 and prints warnings about the ones it does not know. The MIDI plugin does not load without JACK; the app does not use it.

Not executed: a run of `release.yml` on GitHub, and with it Developer ID signing, notarization, Azure signing, Sigstore, the Intel Mac app, the x86_64 AppImage and both Windows installers. Playback in the AppImage was not tried, and neither was a Linux computer with a real desktop or with Wayland.

## Interface in six languages (December 25, 2026)

The interface speaks English, German, Turkish, Spanish, French and Arabic, follows the languages of the system and keeps a choice made in Settings ([design](ARCHITECTURE.md#interface-language)). New crate: `sys-locale` 0.3.2 (MIT or Apache-2.0), because WebKit names only the first language of the system. Migration 004 adds the table `preferences`; an older version of the application refuses a profile that has it.

| Check | Result |
| --- | --- |
| `npm run typecheck`, `npm run lint` | Passed; the 8 style warnings existed before |
| `npm test` | 33 passed. New: the language rule, restarts, a refused save, complete catalogs, placeholders, plural forms, forms of address, unused keys, the error texts of the Rust sources. Nine deliberate defects in a copy were each reported |
| Playwright suite in Chromium | 26 passed, 18 of them new. It ran with the settings of the repository on port 1437, because another project's server used 1420 |
| `cargo fmt`, Clippy, `cargo test --workspace --locked` | Passed; 44 tests, 4 live checks ignored |
| `make verify-source verify-release test-sql lint-python`, `cargo audit` | Passed; 12 SQLite tests |
| `make build-native` on macOS arm64 | Passed |
| `make build-android-debug`, then `compileReleaseKotlin` of the player plugin | Passed with the rustup toolchain 1.100.1. Homebrew's `rustc` has no Android target |
| The application in WKWebView with a hidden window and its own identifier, from a scratch copy with added output | Turkish from `tr-TR, de-DE`; Arabic after a click in Settings, right to left; Arabic after a restart with French as the system language; French at once after Automatic; Spanish after a restart with `es-MX`. The menu bar followed each time |
| Menu bar of macOS | All 20 labels translated in every language |
| English screens before and after, compared pixel by pixel at 390 and 1280 px | Equal except for the entry Settings and the clock |
| Screens in Chromium in all languages at 390 and 1280 px | Looked at: channels, guide, countries, sources, player, dialogs, refused fields |

Not executed: a check of the translations by native speakers; the window on Windows and Linux; a phone or Fire TV, and with it the texts of the Android player; a screen reader; a change of the system language while the application runs (tested with a simulated event). The Windows installer is not translated.

## Dependency upgrade (December 25, 2026)

`make bootstrap` resolved every pin from the live registries and regenerated `package-lock.json` and `src-tauri/Cargo.lock` (464 crates). `uv lock --upgrade` changed nothing. AndroidX Activity, Node LTS, the Python tools, Cosign and the actions were compared with their registries: all are current. The version stays `1.1.1`.

| Area | Moved |
| --- | --- |
| npm | `@ionic/react` 9.1.1 → 9.1.2, `vite` 8.4.5 → 8.4.6 (with Rolldown 1.5.1 → 1.6.0) |
| Crates | `uuid` 1.29.3 → 1.30.0, `thiserror` 2.0.21 → 2.0.24, and 10 further lockfile entries |
| Toolchain | Rust 1.100.1 → 1.101.0 in `rust-toolchain.toml`. The floor (`rust-version`) stays 1.100.1: the code needs nothing newer, and Homebrew still delivers 1.100.1 |

Release notes, none of which needed a change in the code:

- uuid 1.30 changes which source of random numbers wins when several features are on. The project enables none of them, so `getrandom` stays.
- Rust 1.101 rejects some `#[cfg]` attributes on expressions and some assignments in match guards. Clippy and the builds find neither here.
- Rolldown 1.6 changes `export *` of external modules in CJS, IIFE and UMD output; this project builds ES modules. Ionic 9.1.2, Vite 8.4.6 and thiserror 2.0.24 are fixes.
- The override of `html-react-parser` 6.1.13 stays: without it `npm audit` still reports the `domutils` advisory.

Environment: macOS on Apple silicon, Rust 1.101.0 through rustup for every Rust and Android row unless the row names another version.

| Check | Result |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm test`, `npm run build:web` | Passed; 33 unit tests. Biome reports the 8 warnings and 1 info that existed before |
| Playwright against the `dev:web` preview | Passed after the test fix below; 26 specifications, run twice |
| rustfmt, Clippy `-D warnings`, `cargo test --workspace --locked` | Passed; 44 Rust tests, 4 live checks ignored |
| `make build-native` | Passed: macOS arm64 release binary |
| `make android-init build-android-debug`, `compileReleaseKotlin` of the plugin | Passed: debug aarch64 APK |
| `cargo check --workspace --locked` with Rust 1.100.1 | Passed: the floor still compiles |
| `make test-sql`, `make test-tools`, `make lint-python`, `make lint-workflows` | Passed; 12 SQLite and 59 tool tests |
| `make verify-source`, `make verify-release` | Passed |
| `npm audit`, `uv audit --frozen`, `cargo audit` | No known vulnerabilities; 464 crates scanned |

The first run of the browser suite failed in `arrow keys follow the reading direction in Arabic`. The upgrade was not the cause: the test sometimes pressed the key while the guide still showed its placeholder. It now waits for the programmes and passed 25 times in a row.

Not executed: the Linux and Windows builds, a run of `release.yml`, installing the APK on a device, any playback.

## New design (December 25, 2026)

The interface follows Apple's Human Interface Guidelines: dark system colors, the font of the system, surfaces that differ in lightness instead of borders, no text below 11 px. `src/styles/app.css` was rewritten; 18 texts that only decorated were removed and three for a search without a result were added in all six languages. The window is black with a title bar in the same color. The player ignores a seekable range without an end, which Chromium reports for continuous live streams.

| Check | Result |
| --- | --- |
| `npm run typecheck`, `npm run lint` | Passed. Biome reports 1 info that existed before; the 8 style warnings are gone |
| `npm test` | 34 passed, 1 of them new: streams without an end |
| Playwright suite in Chromium | 29 passed, 3 of them new: clearing filters, the right click, phones. It ran with a scratch configuration (4 workers, no retries) on port 1437 |
| rustfmt, Clippy `-D warnings`, `cargo test --workspace --locked` with Rust 1.101.0 | Passed; 44 tests, 4 live checks ignored |
| `make build-native` on macOS arm64 | Passed: release binary with version 1.0.0 |
| `make verify-source`, `make verify-release` | Passed |
| Screens in Chromium at 390, 960, 1280 and 1920 px and in Arabic | Looked at: channels, guide, countries, favorites, sources, dialogs, no result, player |
| Dark, light and colored logos on the channel tile | Looked at with drawn stand-ins, not with real artwork |
| Player with a recorded and an endless WebM test clip in Chromium | Played; controls, sliders and stream choice looked at |
| Six screens in WKWebView of macOS, in German | Looked at. They showed that a scrollbar that takes room moved the guide away from its time axis; the lists now allow for it |

Not executed: the application window itself with its new title bar; Windows and Linux; a phone or Fire TV; Chromium 84; a screen reader; playback of real channels. `docs/iptv.png` shows the preview with made-up channels.

## Version 1.0.0 (December 25, 2026)

The owner asked for version `1.0.0`; `make version VERSION=1.0.0` set it everywhere. This is lower than the published 1.1.1. The tag and the release `v1.0.0` of October 13, 2026 exist and stay as they are, so this state cannot be released under that number, and an installed 1.1.1 does not count it as an update. `make verify-source` and `make verify-release` passed; nothing was tagged or released.

## New start at 1.0.0 (December 26, 2026)

The owner decided that every app begins again with 1.0.0 and that the releases and tags from before are removed ([releasing](RELEASING.md#new-start-at-100)). This replaces the statement above that the old `v1.0.0` stays. This change prepares the source: one section in the changelog, texts that name the download by hand first, no reference to an old version outside this record, and no search for the old universal Mac app. It deletes nothing on GitHub.

- Android would have received a lower number: Tauri makes 1000000 from 1.0.0, and the published packages of 1.1.1 have 1001001. `versionCode` is now 1001002 in `tauri.conf.json`, `make version` raises it, and `make verify-source` refuses a lower one.
- A failed test showed that the password for Apple's notary service could appear in the log: the terminal echoed it when the answer came before the program had turned the echo off. No run on GitHub has used this step. The terminal now never echoes, and the test always creates this case.
- An older profile still opens: nothing in it contains the version of the app, migrations 001 to 003 are the same as in 1.1.1, and the key file has not changed. The tests for the upgrade of a profile exist already.
- The old uninstallers keep the data of the user. Checked in Tauri's templates for the versions 2.12.2 and 2.13.0 that built them: the `.msi` never names the folder, and the `.exe` removes it only if its box is ticked.

| Check | Result |
| --- | --- |
| `test-tools` in three parts at the same time | 62 passed, 3 of them new: the first release without any other, its publication, the number for Android |
| `npm run lint`, `make lint-python`, `make verify-source`, `make verify-release` | Passed |
| `cargo check -p iptv --locked` with Rust 1.101.0 | Passed: Tauri accepts the changed configuration |
| `make android-init` and the start of a debug build | `tauri.properties` has `versionCode=1001002`. The build was stopped after that, so there is no new APK |
| Text of the release for an ad-hoc signed and a notarized Mac app | Read |
| `https://devsolux.com/release?repo=devsolux/iptv` | 404, so no text uses this address yet |

Not executed: a run of `release.yml` on GitHub; removing an old copy on Windows or Linux; opening a profile that a real 1.1.1 wrote.

## About dialog (December 27, 2026)

**About IPTV** shows the version and the release notes of exactly this version ([design](ARCHITECTURE.md#about-dialog)). It replaces the panel of macOS, and Settings no longer shows a version. The changelog has the introduction and the categories of Keep a Changelog. New crate: `pulldown-cmark` 0.13.6 (MIT) with `unicase`, without its default features. It reads Markdown while the app is built and is not part of the app.

| Check | Result |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm test` | Passed; 34 unit tests. Biome reports the 1 info that existed before |
| rustfmt, Clippy `-D warnings`, `cargo test --workspace --locked` | Passed; 55 tests, 11 of them new: the choice of the section and the bundled notes |
| Playwright suite in Chromium | 46 passed, 17 of them new: 450 px and one dialog size for short, missing and 1,000 entries, scrolling, focus, a low window, large text, two far time zones, five languages, no outside request. It ran with a scratch configuration (4 workers, no retries) on port 1437 |
| `test-tools`, `make verify-source`, `make verify-release` | Passed; 62 tool tests |
| `cargo audit --file src-tauri/Cargo.lock` | No known vulnerabilities; 466 crates scanned |
| A copy without `.git` or tokens, built with `cargo check --offline` | Each version got its own section, also after a change of only the version or only the changelog. 1.7.0, which has none, got a warning and no notes |
| Release build of `IPTV.app` on macOS arm64, started outside the source tree with all but local connections blocked | Started; its only socket was the local relay, and it opened no file of the source tree |
| The same app with a debug build that chose the menu item itself, in German and Arabic | Menu label, title, version once, date, 450 px in WKWebView; the menu keeps an open dialog and its position, and a new one starts at the top. Looked at in German |

The two app builds are from before the last change to the interface, which only narrowed what a component reads from the store; the browser suite and `npm run build:web` ran after it.

Not executed: a click in the menu bar by hand, because this session may not control other programs; Windows and Linux; Android and a remote; a screen reader.

## Dependency upgrade (January 1, 2027)

`make bootstrap` resolved every pin from the live registries; then `make clean-all` and `make install` started from nothing. The version stays `1.0.0`. Node LTS, npm, Rust, AndroidX Activity, Media3, the Python tools, Cosign and the actions are current and did not move.

| Area | Moved |
| --- | --- |
| npm | `@tanstack/react-virtual` 3.15.4 → 3.15.7; the override of `html-react-parser` 6.1.13 → 6.1.16. Without it `npm audit` still reports the `domutils` advisory |
| Crates | `reqwest` 0.13.5 → 0.13.6, `tokio` 1.55.0 → 1.55.1, `flate2` 1.1.11 → 1.2.0, `serde_json` 1.0.157 → 1.0.158, `uuid` 1.30.0 → 1.30.1, `thiserror` 2.0.24 → 2.0.30; in the lockfile among others `tao` 0.38.1 and `wry` 0.58.3 |
| Configuration | The schema in `biome.json` names the installed Biome 2.6.12 |

Release notes, none of which needed a change in the code: reqwest no longer counts a pause between two reads of a body as a read timeout, which suits a paused stream; flate2 gets a new engine that has to be switched on and is not; tokio 1.55.1 and wry 0.58.3 are fixes. The notes of the other patch releases were not read.

| Check | Result |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm test`, `npm run build:web` | Passed; 34 unit tests |
| Clippy `-D warnings`, `cargo test --workspace --locked` | Passed; 55 tests, 4 live checks ignored |
| `make test-sql`, `make test-tools`, `make lint-python`, `make verify-release` | Passed; 12 SQLite and 62 tool tests |
| `npm audit`, `uv audit --frozen`, `cargo audit` | No known vulnerabilities; 463 crates scanned |

The browser suite, the Mac build and the Android build ran after the fixes of the next section, with the same versions.

## Source review and fixes (January 1, 2027)

A review of the whole source, core and interface, for defects and security gaps. No server of anybody else was tested. Every defect below was reproduced or followed through the code, the larger ones with a test that fails without the fix.

| Defect | Now |
| --- | --- |
| **Android:** the first HTTPS connection stopped with "Expect rustls-platform-verifier to be initialized". No list, guide, logo or stream over HTTPS could load | The clients use Mozilla's certificate authorities there ([security](SECURITY.md#upstream-network-policy)). New crate: `webpki-root-certs` 1.0.12 (data under CDLA-Permissive-2.0), only for Android |
| With more than four sources the others were refused with "Another import is running", a new source stayed empty, and the automatic refresh never reached the last ones | Every source waits for its turn; a waiting import can be cancelled at once |
| A gzip file of several parts was read only up to the end of the first one, so channels or programmes were missing without a message | All parts are read |
| Networks without IPv4 (NAT64), common on mobile connections, were refused as private | The IPv4 address inside decides |
| A raw transport stream with the name of a playlist was recognized when it was opened but not when it was requested again | Both read the same 4 KiB |
| A source name or search in Arabic or Turkish was refused below the 128 or 256 characters that the form allows | The core counts as the form does |
| A sum with a number from foreign data could overflow while a logo is chosen | The sum is limited |
| Player: of several variants some were skipped; all three reconnections were used up within a moment; one damaged segment ended a stream | Every variant gets its turn; reconnection at once, after 3 and after 9 seconds; a damaged segment counts as an interruption |
| Player: the wrong audio track was shown as selected, "Go live" went past the position the engine aims for, the timeline offered parts that are gone, unmuting after the volume was at zero stayed silent | The engine tells its tracks and its live position; the last volume returns |
| Remote control: the focus got lost in the player and its error message, after a refresh, after another time window in the guide, after opening a page from another one, after saving or removing a source; "Clear filters" and, from the sources, the sidebar could not be reached | The focus stays or goes to the next sensible control |
| Back from the guide went through every channel that had been watched | One step back per page |
| Chromium 84 and 85 showed no focus at all, because they do not know `:focus-visible` | They get the same rules with `:focus` |
| The flag was missing for `UK`, the code iptv-org uses; a value in the hidden field for hours blocked the form; a failed request stayed on the sources page after the next one had worked | Fixed |

| Check | Result |
| --- | --- |
| rustfmt, Clippy `-D warnings`, `cargo test --workspace --locked` | Passed; 58 tests, 3 of them new |
| Core tests on an emulator with Android 11 (arm64), with and without the fixes | 47 passed with them. Without them four tests failed (addresses, waiting imports, gzip, recognizing streams), and a live import over HTTPS panicked |
| Three live checks over HTTPS on the same emulator | Passed: datasets and official playlists, an import with artwork, a relayed stream |
| A self-signed certificate on the same emulator | Refused; accepted only when the source allows it |
| `make android-init build-android-debug`, the APK on the same emulator (WebView 83, below the floor) | Started. Imported 224 channels of iptv-org, showed logos and the focus ring, played one channel in Media3, and Back returned to its card |
| `live_relay` checks on macOS | Passed; of 36 public streams 29 were relayed and 7 did not answer |
| Playwright suite in Chromium | 59 passed, 13 of them new. The new ones failed with the interface from before, and passed several times in a row on a busy computer |
| A local live stream from ffmpeg, HLS with two audio tracks and DASH, in Google Chrome | Played with the real hls.js and dash.js: track, "0:10 behind live" after one step back, and "Go live" are right |
| `npm run typecheck`, `npm run lint`, `npm test`, `make test-sql`, `make test-tools`, `make verify-source`, `make verify-release` | Passed; 34 unit, 12 SQLite and 62 tool tests |
| `make build-native` on macOS arm64 | Passed: release binary with version 1.0.0 |
| `cargo audit` | No known vulnerabilities; 463 crates scanned |

Left as it is: a guide with a DOCTYPE is refused, because the XML parser accepts no DTD; a guide that fails stops the whole import of its source; a channel with more than 32 variants stops it too.

Not executed: a real phone, Fire TV or other device; Windows and Linux; the started Mac app; a screen reader.

## Release 1.0.0 (January 1, 2027)

The first runs of `release.yml` on GitHub. Three dry runs on `main` came first. Each of them failed, none for a defect of the app:

| Found by a dry run | Now |
| --- | --- |
| Both Windows builds stopped at once: Git for Windows had written CRLF, and the version check found no version in `Cargo.lock` | `.gitattributes` gives every system the same bytes; a test checks out a file the Windows way |
| The start test on Fedora: quay.io no longer had the pinned image | The image comes from the official Docker images |
| The start test on Arm: the registry refused downloads with "too many requests" | The images load one after the other, with up to three more attempts |

The tag was set before a dry run had passed completely. The last fix had run only on macOS, in Docker, where the finished Arm AppImage started on all three distributions. The run of the tag was the first one that reached `collect`, `sign` and `publish`.

| Check | Result |
| --- | --- |
| `make release-check` on the commit of the tag, `e6cd231` | Passed; 58 Rust, 34 unit, 59 browser, 12 SQLite and 63 tool tests, no finding of the scanners and audits, no outdated dependency |
| Release run 53156518696 (tag `v1.0.0`) | Every job passed: six builds; both packed Mac apps started; both Windows installers installed, updated, started and removed the app; both AppImages started on Debian, Fedora and AlmaLinux; signing and publishing |
| The published files, downloaded again: `release.mjs files --signed`, `SHA256SUMS` | 18 files are complete, every checksum is right |
| `cosign verify-blob` with the workflow, the tag and the commit | Passed for the 8 packages and `SHA256SUMS` |

The Mac app has an ad-hoc signature and is not notarized, and the Windows installers have no Authenticode signature, because `signing` holds no certificate. The release text says so.

Not executed: Developer ID signing, notarization and Azure signing; installing through SoluxHub; playback in the published packages; Android, which is built by hand and not part of this release.

## Defects found by this verification

Running the real toolchain for the first time exposed defects that are now fixed and covered:

- The Rust core did not compile against its declared quick-xml 0.42 (changed text, name and attribute APIs).
- A cancelled import reported `ErrorKind::Interrupted`, which std and quick-xml retry: a cancelled XMLTV import spun forever and held the single import permit (regression test in `tests/core.rs`).
- An import held a SQLite write transaction while the parser waited on the network, so toggling a favorite or editing sources during a refresh failed with a storage error (regression test in `tests/core.rs`).
- Every catalogue change reset the channel pager to an empty result, collapsing the virtual grid and returning to the top (unit and browser regression tests).
- XMLTV guide URLs containing commas were split into invalid URLs when a source was added.
- Programme titles with characters outside the Basic Multilingual Plane could exceed the UI contract's UTF-16 bound and break the guide window.
- `scripts/project.mjs` silently skipped every task, exiting 0, when the checkout path contained a symlink (for example macOS temporary directories), so the release gate could pass without running.

## Not executed / not established

Signed Android packages and installing them on a device; macOS Developer ID signing and notarization and Windows Authenticode (the `signing` environment holds no credentials); real streaming, decoder and hardware-acceleration behavior; Fire OS 6/7/8 devices, 60 fps, memory, thermal and long-session behavior; dependency license review.

## Open items

- Resolved on October 13, 2026: `public/flags` is excluded in `biome.json` and the configuration was migrated to `rules.preset`, so `npm run lint` and `make check` pass; the `web` job of the verification workflow, which had failed on exactly this step since the first push, is green again. `verify.yml` now pins runner images (Ubuntu 24.04, macOS 15, Windows 2025, ahead of the announced `ubuntu-latest` move to Ubuntu 26), caches Cargo builds and keeps Playwright traces of failed specifications. `releases.yml` builds from the committed lockfiles instead of re-resolving dependencies with `make bootstrap` in CI, no longer depends on the uncommitted `docs/dependencies-resolved.json`, uses Temurin JDK 21 for the Android host and signs eleven platform packages.
- Release run 38437449018 (`v1.0.0`) failed on the macOS `lipo` check and the Android `platforms;android-37` install; fixed on October 13, 2026 (see "Release workflow repair"). Resolved: release run 38444833311 for `v1.0.0` completed green the same day (see "Workflow update").
- Resolved on December 4, 2026: `npm audit` no longer reports the `minimatch` advisory GHSA-g3hv-75wg-m249, and `make audit` passes since `cookie` 0.18.3 and `url` 2.5.9 fixed RUSTSEC-2026-0594 and RUSTSEC-2026-0592 (see "Dependency and runtime upgrade").
- Tauri 2.13 changed Android back handling; check Back on a device and run `make build-android-debug` before the next release.
- Resolved on December 25, 2026: on screens below 720 px the search field of the Countries page was as high as the screen (see "New design").
- `make test-e2e` on its own reuses any server already listening on port 1420, even another project's. `make ci` starts its own and fails if the port is taken.

## Release acceptance checklist

1. Keep dependencies pinned and both locks committed; review API changes, vulnerability and license reports after any `make bootstrap`. Run `make fmt`, `make check`, `make test-sql`, `make test-tools` and `make test-e2e` without weakening tests.
2. Build each native target on the correct OS, inspect merged Android release network/backup/TV configuration, verify macOS ATS and all platform media transports.
3. Test authorized HLS/DASH/progressive streams, provider headers, redirects, byte ranges, extensionless manifests, session cancellation, wrong credentials and unsupported formats. Test external-manifest references against the network policy.
4. Test fresh installs (key file creation), the one-time reset of legacy passphrase profiles, database migrations, interrupted/empty imports, stable favorites, EPG timezone/matching ambiguity and input size limits.
5. Verify physical Fire TV 6/7/8 launch, actual WebView versions, remote input, memory, frame timing, decode behavior, background/resume and prolonged playback. Do not label an unsupported device supported merely because an APK builds.
6. Review signing, identifiers, artwork rights and store rules. Release only after these owner-controlled gates are satisfied.
