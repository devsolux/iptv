# Building and dependency maintenance

Snapshot reviewed on **December 22, 2026**. Product: **IPTV**, identifier **com.devsolux.iptv**. Native packages must be produced on appropriate build hosts; this source archive contains no compiled binaries.

## Prerequisites

Use Node 24 or newer; `.node-version` selects 26.15.1, the current LTS. npm 11 or newer is accepted. `rust-toolchain.toml` selects Rust 1.100.1 with Rustfmt and Clippy, and the Cargo workspace declares `rust-version = "1.100.1"`. The SQL and tooling suites need Python 3.12 or newer: the Makefile runs them with the interpreter `.python-version` names (`python3.12`), and `make lint-python` runs ruff and mypy through [uv](https://docs.astral.sh/uv/) from `pyproject.toml` and `uv.lock`. Version rules and the upgrade workflow are in [the dependency skill](../.agents/skills/dependency-and-runtime-standards/SKILL.md). Install platform prerequisites from the [Tauri documentation](https://v2.tauri.app/start/prerequisites/). No project task performs global package installation.

macOS needs Xcode command-line tools; the configured application minimum is macOS 13.3. Universal builds need the `aarch64-apple-darwin` and `x86_64-apple-darwin` Rust targets. Windows requires the MSVC build tools and WebView2. Linux needs the GTK/WebKitGTK development packages and the appropriate GStreamer codecs for actual media playback. System codec availability must be tested separately from compilation.

Android needs JDK 17 or 21 (the release workflow uses Temurin 21), the SDK platforms declared by the generated host and the player plugin (API 37 with the Tauri 2.13 template, which Google publishes as `platforms;android-37.0`; API 36 for the plugin) and an NDK/toolchain compatible with the selected Tauri CLI. Configure `JAVA_HOME`, `ANDROID_HOME` and `NDK_HOME`. Media3 1.11 requires Kotlin 2.2 or newer; inspect the generated host's Kotlin/AGP/Gradle versions against the [Media3 release requirements](https://developer.android.com/jetpack/androidx/releases/media3). The local plugin does not create a second conflicting AGP version authority.

## Declared main package versions

| Package | Source-delivery version |
| --- | --- |
| Ionic React | 9.1.1 |
| React / React DOM | 19.3.1 |
| React Router | 8.5.5, used without Ionic's router adapter |
| Vite / TypeScript | 8.4.5 / 7.1.2 |
| Tailwind CSS | 4.3.5 |
| Tauri Rust / JavaScript API | 2.13.1 / 2.13.0 |
| Tauri CLI | 2.13.1 |
| React typings (`@types/react`, `@types/react-dom`) | 19.3.4 / 19.3.0 |
| TanStack React Virtual / Zustand | 3.15.4 / 5.1.1 |
| hls.js / dash.js / mpegts.js | 1.7.5 / 5.3.0 / 1.8.2 |
| Android Media3 | 1.11.2 |
| AndroidX Activity (player plugin back-press dispatcher) | 1.13.1 |

All direct declarations are in `package.json`, the Cargo workspace and the player Gradle file. Upstream release information is not proof that the combined graph compiles. Every direct npm dependency is an exact version, and the resolved graphs are committed as `package-lock.json` and `src-tauri/Cargo.lock`; see [VERIFICATION.md](VERIFICATION.md) for what was built and tested against them.

## Normal installation versus dependency upgrades

Day-to-day work uses `make install` (`npm ci` and `cargo fetch --locked`). The sequence below is only for a deliberate upgrade: `make bootstrap` moves every pin to the current stable release and regenerates both lockfiles.

```sh
make doctor
make bootstrap
make fmt
make check
make test-sql
```

Bootstrap obtains all version metadata before writing manifests. It rejects prereleases and a Tauri major outside 2. It does not force incompatible peers or use `--legacy-peer-deps`. It does not move the npm `overrides`, AndroidX Activity, the Python tools, `.node-version` or the release workflow; [the dependency skill](../.agents/skills/dependency-and-runtime-standards/SKILL.md) lists how to check each. If installation fails after manifests are written, inspect the changes before retrying. A newer library API may require an implementation change; updating versions is not a compatibility test.

Review `docs/dependencies-resolved.json`, `package-lock.json`, `src-tauri/Cargo.lock`, manifests and the Rust toolchain, then commit them. Future installations use `make install` (`npm ci` and `cargo fetch --locked`). Desktop/Android release build targets fail rather than silently manufacture a different dependency graph.

## Development and packaging

`make dev` runs the desktop native application and starts Vite through Tauri's hook. `make build` builds the frontend once through Tauri, then the current platform. `make build-web` produces only application frontend assets; these require native IPC in production and are not a standalone hosted application.

`make dev-web` enables a development-only read-only preview. The production branch never silently substitutes synthetic data for a native failure.

For Android run `make android-init`, review the generated host, then `make dev-android` or `make build-android`. The configure script adds the TV launcher/banner, replaces the Tauri logo that `tauri android init` writes with the launcher icons from `src-tauri/icons/android`, makes touch and Leanback optional, disables Android backup and permits Java cleartext only for `127.0.0.1` in release. Debug-only resources allow the Vite development server. Rust independently enforces upstream cleartext/LAN policy. Always inspect the merged **release** manifest and resources. The script refuses an existing custom network policy instead of overwriting it.

Android host generation is intentionally not represented by guessed Gradle boilerplate in this archive. Tauri generates it with the installed CLI, then the deterministic configuration script applies the IPTV-specific changes. Keep any deliberate native-host customizations under version control in your working repository; remove the corresponding ignore rule when doing so.

Every icon is built from `src-tauri/icons/source` (`symbol.png` and `wordmark.png`). When the artwork changes, run `make icons` (needs ImageMagick 7) and commit the results; builds never run it. It writes the desktop icons, the macOS `.icns` on Apple's 824-point grid, the Android adaptive, themed and legacy launcher set, the TV banner and `public/icon.png`. Keep the Android symbol inside the 66dp safe circle: launchers may crop anything outside it.

Windows users without GNU Make can use `npm run dev`, `npm run bootstrap`, `npm run build`, `npm run android:init`, `npm run build:android` and `npm run clean`. Rust checks are `cargo test --manifest-path src-tauri/Cargo.toml --workspace --locked` and `cargo clippy --manifest-path src-tauri/Cargo.toml --workspace --all-targets --locked -- -D warnings`. Run `npm run verify:release` before packaging via npm directly.

## Verification and cleanup

`make check` runs source checks, full TypeScript checks, Biome, frontend tests, Rustfmt, Clippy and Rust tests sequentially, even under parallel Make. SQL, tooling (`make test-tools`) and browser suites are separate explicit targets. Install Playwright's Chromium before `make test-e2e` using `npx playwright install chromium` after `npm ci`.

`make clean` and its `clean-web`, `clean-rust` and `clean-android` variants remove build outputs and test reports while keeping installed dependencies and the generated Android host.

`make clean-all` also removes `node_modules`, `.venv`, local Python caches, Tauri-generated files including the Android host, and Android plugin build output. Both cleanup levels use a fixed list of repository-local paths and refuse symlinks on those paths. Source files, lockfiles, app data and shared tool caches stay in place. `make install` restores npm dependencies and fetches the locked Rust dependencies, `make lint-python` recreates `.venv` on demand, and `make android-init` regenerates the Android host. Without Make, run `node scripts/project.mjs clean-all`.

## Local CI and security gates

GitHub Actions only packages releases. No workflow runs on push, pull request or a schedule, and there is no Dependabot; every check runs on the developer's machine before a push. The tools come from Homebrew and Cargo:

```sh
brew install gitleaks trivy actionlint zizmor pre-commit act uv
cargo install cargo-audit --locked
make hooks        # once per clone: installs the pre-commit and pre-push gates
```

| Command | Runs |
| --- | --- |
| `make ci` | `make install` (lockfile check, `npm ci`, `cargo fetch --locked`), `make check`, `make lint-python`, `make test-sql test-tools`, `make build-web`, `make test-e2e`, then an unbundled Tauri build for the current host (`make build-native`) |
| `make build-android-debug` | Debug aarch64 APK that compiles the Rust core, the Tauri host and the Media3 player plugin; needs JDK 21, `ANDROID_HOME`, `NDK_HOME`, the `aarch64-linux-android` target and `make android-init` |
| `make security` | `gitleaks git` over the whole history, `trivy fs` over the lockfiles and working tree (fails on HIGH or CRITICAL), `actionlint` and `zizmor` over `.github/workflows/` |
| `make audit` | `cargo audit` against `src-tauri/Cargo.lock` and `npm audit --audit-level=high`; both query advisory databases over the network |
| `make act` | Runs one `releases.yml` job (`ACT_JOB`, default `verify`) in Docker as `linux/amd64`; extra flags go in `ACT_ARGS` |
| `make schedule-audit` | Installs a launchd agent that runs `make -k audit security` every Monday at 09:00 and logs to `~/Library/Logs/iptv-audit.log`; `make unschedule-audit` removes it |

The git gates in `.pre-commit-config.yaml` call the installed tools directly, and ruff and mypy through the uv environment `uv.lock` pins; pre-commit itself downloads nothing. Before each commit they run gitleaks on the staged change, Biome on staged sources, rustfmt when Rust files change, ruff and mypy when Python files change, the source policy, and actionlint and zizmor when a workflow changes. Before each push they run `make check test-sql test-tools test-e2e` and `make trivy`. zizmor adds its online audits (impostor commits, known-vulnerable actions) when `GH_TOKEN` is set. The project builds no container image, so there is no `trivy image` step. A Mac covers only the macOS part of the former Ubuntu, macOS and Windows native matrix. `releases.yml` still verifies on Ubuntu and builds on all three before packaging, and `make act` reproduces its Ubuntu `verify` job locally when Docker is running.

## Release ownership

Every package contains the root `LICENSE` through `bundle.resources` in `tauri.conf.json`: in `Contents/Resources` on macOS, `/usr/lib/IPTV` in the Linux packages, the installation directory on Windows and `assets` on Android. The license identifier in package metadata comes from `[workspace.package]` in `src-tauri/Cargo.toml`.

`releases.yml` is the only workflow. It runs on `workflow_dispatch` or a published release, never on push, pull request or a schedule: it validates identity and pins, re-runs the checks (`make check`, `make lint-python`, the SQL and tooling suites and the browser specifications), builds desktop and Android packages from the committed lockfiles, applies the operating-system signatures whose credentials are configured, signs every package with keyless Sigstore and attaches them to the release. It keeps `contents: read` at the top level, grants `id-token: write` only to the Sigstore job and `contents: write` only to the publishing job, pins every action to a full commit SHA and serializes runs in one concurrency group. Linux packages and the verify job run on Ubuntu 24.04 so the AppImage, deb and rpm keep its glibc floor; macOS builds on `macos-26` and Windows on `windows-2025`. `make security` must pass after any change to it.

The release a person publishes has the tag `v<version>`, for example `v1.1.1`. Bundles are attached before the packages they belong to.

Platform signing credentials are secrets of the `signing` deployment environment, which only the desktop and Android build jobs read; the first job sees only which Apple secrets are set and decides from that how the Mac app is signed. GitHub creates the environment on the first run, and repository secrets of the same names also work. Restrict it to `main` and the release tags, and add required reviewers if releases should wait for approval. Each set below is all-or-nothing: a partial set fails the run instead of shipping a half-signed package, and a partial Apple set stops it before anything is built. An empty set is the fallback: the package keeps the signature state in the last column, and its Sigstore bundle, which the workflow creates in every run, is then its only proof of origin.

| Platform | Secrets | Without them |
| --- | --- | --- |
| macOS Developer ID | `APPLE_CERTIFICATE` (the Developer ID Application `.p12` with its private key, base64-encoded) and `APPLE_CERTIFICATE_PASSWORD` | Signed without a name (ad-hoc) and not notarized |
| macOS notarization | `APPLE_ID`, `APPLE_PASSWORD` (an app-specific password) and `APPLE_TEAM_ID` | Not notarized: after installing by hand users must run `xattr -cr /Applications/IPTV.app` before the first launch (see the README) |
| Windows Authenticode | `WINDOWS_CERTIFICATE` (a code-signing `.pfx` with its private key, base64-encoded) and `WINDOWS_CERTIFICATE_PASSWORD`; the repository variable `WINDOWS_TIMESTAMP_URL` replaces the default RFC 3161 server `http://timestamp.digicert.com` | Unsigned; SmartScreen asks for confirmation |
| Android release signing | `ANDROID_KEYSTORE_BASE64` (the keystore, base64-encoded), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` | Named `unsigned`; not installable |
| Linux | none | Sigstore only |

The Mac app is signed in one of three ways, and Sigstore signs every file in all of them:

| Order | Set | Result |
| --- | --- | --- |
| 1 | The Apple ID set and the certificate | Developer ID with the hardened runtime, notarized, ticket stapled |
| 2 | Only the certificate | Developer ID with the hardened runtime and a timestamp, not notarized |
| 3 | No certificate | Signed without a name. The run warns if the Apple ID set is there, because Apple notarizes only apps with a Developer ID |

With a certificate the macOS job imports it into a temporary keychain, requires exactly one Developer ID Application identity of the team `BJN7MCFNM8` and hands it to Tauri, which signs the application and the disk image. A certificate that cannot be used fails the job; it never falls back to the third way. `codesign --verify --deep --strict` must accept the application in every run. With a certificate its signature must also name that team and have the hardened runtime and a timestamp. For notarization one `notarytool` submission of the disk image covers the application inside it; the job staples both, and `stapler validate` and `spctl` must accept them before the packages are collected.

`IPTV-<version>-macos-universal.app.tar.gz` is the package SoluxHub installs and updates from. It is made from that finished application, contains only `IPTV.app` and no hidden `._` files (`COPYFILE_DISABLE=1`). The application itself contains no updater: on the Mac SoluxHub installs updates, elsewhere people download the new version from the release page.

With a Windows certificate Tauri signs the application, the NSIS installer and the MSI through `signtool` with SHA-256 and an RFC 3161 timestamp, and `Get-AuthenticodeSignature` must report both installers valid and signed by that certificate. Since June 2023 publicly trusted code-signing certificates are issued with keys on a hardware token or a cloud HSM, so a new certificate usually cannot be exported as a `.pfx`; such a certificate needs a Tauri `bundle.windows.signCommand` for the provider's signing tool, which this workflow does not configure. Each build job notes in the run summary which signature its packages received. The workflow never resolves or upgrades dependencies and does not publish by itself. Dependency-dependent jobs install the committed lockfiles with `npm ci` and Cargo `--locked`; a missing or stale lock fails them instead of resolving a different graph. Signing certificates, Android keystores, passwords and store uploads are owner-controlled release inputs outside the repository. Do not place them in `VITE_*` variables or frontend code.

No OS release, code-signing, package audit, store acceptance or device-performance claim is implied by the presence of a build target. Follow [VERIFICATION.md](VERIFICATION.md).

Primary references: [Ionic 9 migration](https://ionicframework.com/docs/updating/9-0), [React Router releases](https://github.com/remix-run/react-router/releases), [Tauri releases](https://github.com/tauri-apps/tauri/releases), [Vite releases](https://github.com/vitejs/vite/releases), [Rust stable documentation](https://doc.rust-lang.org/stable/std/), [Tauri CLI](https://v2.tauri.app/reference/cli/).
