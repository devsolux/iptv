# Building and dependency maintenance

Snapshot reviewed on **December 22, 2026**. Product: **IPTV**, identifier **com.devsolux.iptv**. Native packages must be produced on appropriate build hosts; this source archive contains no compiled binaries.

## Prerequisites

Use Node 24 or newer; `.node-version` selects 26.15.1, the current LTS. npm 11 or newer is accepted. `rust-toolchain.toml` selects Rust 1.101.0 with Rustfmt and Clippy. The Cargo workspace accepts Rust 1.100.1 or newer (`rust-version`), because a `cargo` from outside rustup, such as Homebrew's, ignores that file. The SQL and tooling suites need Python 3.12 or newer: the Makefile runs them with the interpreter `.python-version` names (`python3.12`), and `make lint-python` runs ruff and mypy through [uv](https://docs.astral.sh/uv/) from `pyproject.toml` and `uv.lock`. Version rules and the upgrade workflow are in [the dependency skill](../.agents/skills/dependency-and-runtime-standards/SKILL.md). Install platform prerequisites from the [Tauri documentation](https://v2.tauri.app/start/prerequisites/). No project task performs global package installation.

macOS needs Xcode command-line tools; the configured application minimum is macOS 13.3. Windows requires the MSVC build tools and WebView2. Linux needs the GTK/WebKitGTK development packages and the appropriate GStreamer codecs for actual media playback. System codec availability must be tested separately from compilation.

Android needs JDK 17 or 21 (Temurin 21 is known to work), the SDK platforms declared by the generated host and the player plugin (API 37 with the Tauri 2.13 template, which Google publishes as `platforms;android-37.0`; API 36 for the plugin) and an NDK/toolchain compatible with the selected Tauri CLI. Configure `JAVA_HOME`, `ANDROID_HOME` and `NDK_HOME`. Media3 1.11 requires Kotlin 2.2 or newer; inspect the generated host's Kotlin/AGP/Gradle versions against the [Media3 release requirements](https://developer.android.com/jetpack/androidx/releases/media3). The local plugin does not create a second conflicting AGP version authority.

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

Bootstrap obtains all version metadata before writing manifests. It rejects prereleases and a Tauri major outside 2. It does not force incompatible peers or use `--legacy-peer-deps`. It does not move the npm `overrides`, AndroidX Activity, the Python tools, `.node-version`, the actions of the release workflow or the tools in `scripts/release-tools.mjs`; [the dependency skill](../.agents/skills/dependency-and-runtime-standards/SKILL.md) lists how to check each. If installation fails after manifests are written, inspect the changes before retrying. A newer library API may require an implementation change; updating versions is not a compatibility test.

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

## Which checks run when

`make install` sets up a clone and installs the pre-commit hook (`make hooks` does only that). The hook needs `brew install gitleaks actionlint zizmor pre-commit uv` and uses no network.

| When | What runs |
| --- | --- |
| While working | The formatter, linter and tests of the part you changed. [AGENTS.md](../AGENTS.md#commands) lists them |
| Commit | The hook from `.pre-commit-config.yaml`, a few seconds: gitleaks on the staged change, Biome, rustfmt, ruff and mypy for changed files, the source rules, and actionlint and zizmor if a workflow changed. If it formats a file, stage it and commit again |
| Push | Nothing |
| Release | `make release-check`: `make ci`, `make security` and `make audit`, once |

GitHub Actions only releases. [RELEASING.md](RELEASING.md) describes the full checks, the tools they need and the workflow. No check runs on GitHub for a push or a pull request, and there is no Dependabot. A Mac covers only the macOS part of the native code, so Linux and Windows are compiled for the first time by a dry run or a release.

`make schedule-audit` is optional. It runs `make audit` every Monday at 09:00 through launchd and writes to `~/Library/Logs/iptv-audit.log`. `make unschedule-audit` removes it.

Code from another person's pull request is read first. It then runs only in a container without secrets, home folder or network.

## Local packages

`make build` packs the app for this computer without a named signature: `.app` and `.dmg` on macOS, an AppImage on Linux, an NSIS installer on Windows. The Linux package needs the GStreamer plugins that the workflow installs, because the AppImage contains them. `make build-android-debug` builds a debug APK for aarch64 that compiles the Rust core, the Tauri host and the Media3 player plugin. It needs JDK 21, `ANDROID_HOME`, `NDK_HOME`, the `aarch64-linux-android` target and `make android-init`. The Android release is signed and published by hand.

Every package contains the root `LICENSE` through `bundle.resources` in `tauri.conf.json`. The license identifier in package metadata comes from `[workspace.package]` in `src-tauri/Cargo.toml`. Signing certificates, Android keystores and passwords stay outside the repository. Do not place them in `VITE_*` variables or frontend code.

No OS release, code-signing, package audit, store acceptance or device-performance claim is implied by the presence of a build target. Follow [VERIFICATION.md](VERIFICATION.md).

Primary references: [Ionic 9 migration](https://ionicframework.com/docs/updating/9-0), [React Router releases](https://github.com/remix-run/react-router/releases), [Tauri releases](https://github.com/tauri-apps/tauri/releases), [Vite releases](https://github.com/vitejs/vite/releases), [Rust stable documentation](https://doc.rust-lang.org/stable/std/), [Tauri CLI](https://v2.tauri.app/reference/cli/).
