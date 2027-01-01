# AGENTS.md

Guidance for AI coding agents (and people) changing this repository. Read it before editing; read
[ARCHITECTURE](docs/ARCHITECTURE.md) and [SECURITY](docs/SECURITY.md) before moving a boundary.

## Project

IPTV (`com.devsolux.iptv`) is an Ionic React + Tauri 2 application for user-supplied M3U
playlists, iptv-org selections and XMLTV guides, built for desktop and Android/Fire TV remotes. **Rust owns** ingestion,
persistence, secrets, network policy and playback authorization. **The UI owns** presentation,
routing and D-pad focus. Media bytes never cross JSON IPC; the UI only receives loopback relay URLs.

| Path | Responsibility |
| --- | --- |
| `src/` | React UI: `pages/`, `components/`, `hooks/` (focus, paging, player with hls.js / dash.js / mpegts.js engines), `lib/` (bridge, contracts, pager, `playback.ts` failure messages and reconnection budget, iptv-org forms, preview data), `lib/i18n/` (language rule and the six message catalogs), `store/` (Zustand UI state) |
| `src-tauri/src/lib.rs` | Tauri commands, app state, lifecycle; `about.rs` (release notes of the running version), `menu.rs` (macOS menu bar) |
| `src-tauri/build.rs`, `src-tauri/build/changelog.rs` | Command list; takes the notes of the built version out of `CHANGELOG.md` |
| `src-tauri/crates/iptv-core/` | M3U/XMLTV parsers, SQLite generations (`db.rs`), sealed key store (`vault.rs`), network policy (`network.rs`), loopback relay (`relay.rs`) and HLS/DASH rewriting (`manifest.rs`), artwork cache (`logos.rs`), iptv-org integration (`iptv_org.rs`) |
| `src-tauri/plugins/player/` | Android Media3 player plugin (Kotlin) |
| `scripts/` | `project.mjs` (verify/clean/doctor), `bootstrap.mjs` (dependency upgrades), `outdated.mjs` (report), `release*.mjs` and `start-appimage.sh` (every step of a release), `android-configure.mjs`, `icons.mjs` (rebuilds every icon) |
| `tests/` | `unit/` (Node), `e2e/` (Playwright), `sql/` and `tools/` (Python `unittest`) |
| `docs/` | Architecture, security, compatibility, building, releasing, verification record |
| `.agents/skills/` | Agent skills, the one copy every client uses; `.claude/skills/` only links to them (see Conventions) |

## Fixed identity: do not change

- `package.json` is the source of the version. `scripts/project.mjs` lists every file that
  repeats it (`versionCopies`, `lockCopies`), and `make verify-source` compares them. Never edit it
  by hand: `make version VERSION=X.Y.Z` sets it everywhere, only for a release the owner asked for.
  It also raises Android's `versionCode`, which never goes back.
- Product `IPTV`, identifier `com.devsolux.iptv`, package name `iptv`. Tauri stays on major 2.
- Do not rename the identity or create release tags unless asked.

## Git workflow: `main` only, one commit per logical change

- `main` is the only branch, locally and on `origin`. Work, commit and push directly on `main`.
- One commit per logical change. A commit holds one change with the tests and docs that belong to
  it and passes the checks for its part (Commands) on its own. Split unrelated work into separate commits,
  even when it was done in one session, and never fold a fix for one change into another's commit.
- Do not create feature branches, worktrees, forks or pull requests, and do not push any other
  branch. If a tool or session starts on another branch or worktree, move the change to `main`
  instead of opening a PR.
- Commit only when asked; push only when asked, with `git push origin main`. Never force-push,
  rewrite published history or delete `origin/main`.
- Before pushing, `git fetch origin main`; if `origin/main` moved, update with `make github-pull`
  (fast-forward only) and stop on divergence rather than merging or rebasing on your own.
- Stage files by name. `make github-push` stages everything with `git add -A` and a timestamp
  message; it is for the owner, not for agents.

## Checks and releases

- Do not run `make ci`, `make security`, `make audit` or `make release-check` for a commit, a push or at the end of a task. Run them only when the owner asks for a release or asks for one of them by name. The only exception: after you changed one of these commands, run it once.
- While working, run only the formatter, linter and tests of the part you changed. Report exactly which ones ran.
- The pre-commit hook checks format and secrets in seconds. Never skip it with `--no-verify`. There is no pre-push hook.
- Release, only when the owner asks for it: set version and changelog, commit, `make release-check`, `make release-tag`, push the branch, push only this tag. Stop if a check fails.
- GitHub Actions is only for releases and deployments. Never add a trigger for branches, pull requests or a schedule.

## Installation and updates

- Only SoluxHub installs and updates this app. It gets versions and downloads from DevSolux Studio, and the files are in this repository's GitHub releases.
- The app has no update logic of its own. Add none: no updater, no check for new versions, no update key, no `latest.json`.
- SoluxHub accepts a file only with its exact name, its Sigstore bundle from this repository's release workflow, the app ID and the version of the tag. Never change these without a new contract.

## Release workflow

[RELEASING](docs/RELEASING.md) describes it. These rules are easy to break:

- `.github/workflows/release.yml` is the only workflow. Its triggers are tags `v*` and
  `workflow_dispatch`, a dry run that never touches a release. A new check goes into the `Makefile`,
  not into the workflow.
- `sign` and `publish` check out nothing and run no code from the repository. Write permissions
  exist only in the job that needs them. Every action is pinned to a full commit SHA, every
  downloaded tool to a version and SHA-256 value (`scripts/release-tools.mjs`).
- SoluxHub also relies on the name `IPTV.app` and the registry key in `src-tauri/windows/hooks.nsh`.
  `scripts/release.mjs files` refuses a missing, additional or wrongly named file.
- Sigstore signs every file without a key, also when Apple or Azure signed it. In this repository
  there is no fallback: without it nothing is published.
- Android is built and published by hand. No Android or iOS job belongs into a workflow.
- `tests/tools/test_release*.py` tries every step with stand-ins, the inline steps of `sign` and
  `publish` included. Run `make test-tools` after a change to the workflow or a release script.

## Commands

```sh
make install      # npm ci, cargo fetch --locked, uv sync --frozen, pre-commit hook
make dev-web      # browser preview with 50,000 synthetic channels (no native features)
make dev          # native desktop app
make fmt          # Biome --write + cargo fmt
make check        # verify-source, typecheck, Biome, unit tests, rustfmt, clippy -D warnings, cargo test
make test-sql test-tools   # SQLite invariants; build and release tools (Python 3)
make test-e2e     # Playwright; run `npx playwright install chromium` once
make lint-python  # ruff and mypy on tests/ through uv (pinned in pyproject.toml / uv.lock)
make verify-release        # exact pins + lockfile gate (metadata only, not a certification)
make android-init build-android   # generated Android host and APK (needs the Android SDK, JDK 21)
make icons        # rebuild every icon from src-tauri/icons/source (needs ImageMagick 7)
make hooks        # install the pre-commit hook

# Only for a release or when the owner names one of them:
make ci           # exact pins, check, Python linters, SQL/tool suites, web build, e2e, unbundled native build
make security     # gitleaks over history, trivy (HIGH/CRITICAL), actionlint + zizmor on workflows
make audit        # cargo, npm and uv advisories; reports outdated dependencies and actions (network)
make release-check release-tag
```

Every build and test target has an npm/cargo equivalent (see `docs/BUILDING.md`). While working, run
the checks of the part you changed:

| Changed | Run |
| --- | --- |
| `src/` | `npm run typecheck`, `npm run lint`, `npm test`; for behavior `make test-e2e` |
| `src-tauri/` | `cargo fmt`, `cargo clippy` and `cargo test` for the crate, as `make check` calls them |
| `db.rs`, migrations | `make test-sql` as well |
| `relay.rs` `dispatch` | the `live_relay` checks as well (Testing notes) |
| `src-tauri/plugins/player/android` | the plugin Gradle compile (Testing notes) |
| `scripts/` | `npm run lint`, `make test-tools` |
| `tests/**/*.py` | `make lint-python` and the suite |
| `.github/workflows/` | `make lint-workflows test-tools` |
| `Makefile`, `.pre-commit-config.yaml` | the changed command or hook, once |

## Conventions

- TypeScript is strict (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`). Biome formats
  with 2 spaces, single quotes, 100 columns. Rust is edition 2024, default rustfmt, clippy with
  `-D warnings`. Keep comments sparse and about *why*.
- Skills follow the [Agent Skills specification](https://agentskills.io/specification) and live
  only in `.agents/skills/<name>/SKILL.md`, where Codex finds them; `name` equals the directory
  name, and the frontmatter keeps to the specification's fields so every client reads the same
  skill. Claude Code loads skills only from `.claude/skills/`, so each skill gets a relative
  directory symlink there: `ln -s ../../.agents/skills/<name> .claude/skills/<name>`. Never copy
  a skill into a second location.
- Suppress a lint rule only with a `biome-ignore` comment that states the reason.
- `public/flags/*.svg` are vendored third-party assets: keep them byte-identical. Asset rights are
  recorded in `public/ASSET_PROVENANCE.txt`; the MIT license covers the source code and documentation.
- The license notice is `Copyright (c) DevSolux (www.devsolux.com)`, without a year, in `LICENSE` and
  `bundle.copyright`. Crates inherit `license` from `[workspace.package]`. `bundle.resources`
  ships `LICENSE` in every package; `bundle.licenseFile` would add a license prompt instead.
- Icons are outputs of `make icons`: change `src-tauri/icons/source`, never the sized files.
  `tauri android init` writes the Tauri logo as the launcher on every host, so
  `android-configure.mjs` installs `src-tauri/icons/android` over it and `--check` fails without it.

## Dependency and runtime standards

Before touching a manifest, lockfile, toolchain or runtime version file, follow the
`dependency-and-runtime-standards` skill
([SKILL.md](.agents/skills/dependency-and-runtime-standards/SKILL.md)): where each pin lives, the
upgrade workflow and how to verify and record it. Every change keeps these rules:

- Runtime floors: Rust 1.100.1 with edition 2024, Node.js 24, Python 3.12. Code may use what they
  provide; no shims or polyfills for older runtimes. The Chromium 84 WebView target
  (invariant 21) is a device floor, not a runtime floor.
- Exact versions only: `"X.Y.Z"` in npm (`.npmrc` sets `save-exact`), `"=X.Y.Z"` in
  `[workspace.dependencies]`, `==` for the Python dev tools. Ranges or `latest` fail
  `make verify-release`; this overrides generic caret or range conventions.
- Upgrades are a deliberate `make bootstrap` run that moves every dependency. `package-lock.json`,
  `src-tauri/Cargo.lock` and `uv.lock` are committed with their manifests and regenerated only by
  the tool that owns them.

## Invariants that are easy to break

1. **Command allowlist (four places).** A native command must appear in `src-tauri/build.rs`,
   `src-tauri/permissions/application.toml` and `tauri::generate_handler!` in `src-tauri/src/lib.rs`,
   and be wrapped in `src/lib/bridge.ts` with a zod schema in `src/lib/contracts.ts`.
   `make verify-source` checks that `build.rs` and the permission file agree.
2. **Native authority.** `capabilities/main.json` grants no shell, SQL, HTTP or filesystem plugin and
   no remote URLs. Never disable the CSP in `tauri.conf.json`.
3. **Secrets.** Provider URLs, headers and stream tokens are sealed by `vault.rs` under the per-profile
   key (`credentials.key`, created on first start; there is no passphrase or unlock flow). Never put them
   in routes, logs, UI DTOs, error messages or `VITE_*` variables. UI errors go through `Error::public()`.
4. **Network.** Every upstream request goes through `NetworkPolicy` / `MediaNetwork` (host allowlist,
   DNS pinning, loopback/link-local/metadata blocks, redirect re-checks). Do not add a bypassing client.
   On Android every client needs `trusted_roots()`: without it the first HTTPS connection panics,
   because Tauri does not set up rustls' platform verifier there.
5. **SQL.** Parameterized queries only. Schema changes need a new migration and `user_version`;
   `Database::open` rejects unknown versions. `tests/sql/test_catalogue.py` extracts `CHANNEL_FILTER`
   and the `match_epg` statements from `db.rs` source, so keep them as single string literals.
6. **Imports.** `Import` queues rows and writes 256-row batches in short transactions. Never hold a
   SQLite write transaction while the parser waits on the network: concurrent favorites fail.
   Every transaction that writes starts through `write()` in `db.rs` (`BEGIN IMMEDIATE`): one that
   reads first cannot wait for an import's batch and fails at once.
7. **Cancellation.** `LimitedRead` must never report `io::ErrorKind::Interrupted`; std and quick-xml
   retry that kind, so a cancelled import would spin forever and keep the single import permit.
8. **quick-xml 0.43.** Names and content are `str`: use `normalized_value(XmlVersion::Implicit1_0)` and
   `xml10_content()`. DTDs and external entities stay rejected.
9. **Catalogue paging.** `CataloguePager.reset()` is for new filters; `refresh()` is for catalogue
   changes and keeps the total and scroll position. Caches stay bounded (6 pages of 80, at most two
   requests in flight). Never load the whole catalogue into React state.
10. **Contracts.** zod lengths count UTF-16 units while Rust limits bytes or chars; keep bounds
    compatible (a 512-char title can be 1,024 units).
11. **Remote focus.** Arrow keys are handled by containers (`useDpadFocus`, `dpadScope`). Scrollable
    regions keep `tabIndex={0}`; key-handling containers are labelled `<section>`s or
    `role="toolbar"`. Back/Escape flows through `NavigationLifecycle` in `src/App.tsx`.
12. **Preview data.** `src/lib/preview.ts` runs only when `import.meta.env.DEV && !isTauri()`. It is
    never a production fallback.
13. **Two source kinds.** `SourceInput.iptv_org` is `None` for own M3U playlists, whose import path
    (`Core::import_playlist`, `m3u::parse`) must keep its behaviour. iptv-org sources go through
    `iptv_org.rs`: official playlist URLs are built only by `official_path`, catalogue selections run
    through the single `select` policy and are serialized with `serialize` into M3U that the same
    parser ingests. Keep `select` deterministic and covered by the matrix in `tests/core.rs`.
14. **Aggregator network policy.** Only sources with `iptv_org` set get `open_hosts`; the IP, scheme,
    redirect and DNS checks still apply, LAN access and CDN lists are rejected, and
    `NetworkPolicy::public` (single host, HTTPS) is the only policy for the catalogue command.
15. **Migrations.** `db::MIGRATIONS` is ordered; each file ends with `PRAGMA user_version = N`.
    `tests/sql/test_catalogue.py` runs them all, so a new migration must also keep that suite green.
16. **Artwork.** Logos reach the UI only through `/logo/{token}/{channel}` on the relay
    (`Core::logo`, `logos.rs`, `NetworkPolicy::images`). Never put upstream image URLs in DTOs or
    widen the CSP `img-src` beyond `'self' data: http://127.0.0.1:*`. LAN consent lets artwork
    reach only the hosts the source names, never any address a playlist mentions.
17. **Stream clients.** `MediaNetwork` and `get_blocking` send `DEFAULT_USER_AGENT`, speak
    HTTP/1.1, keep a per-session cookie jar and honour `accept_invalid_certs` only when the source
    consented. Playback errors surface as `Error::Stream` / `Error::StreamPolicy`, never raw text.
    The relay never forwards `Range` or HEAD upstream for playlist resources (`playlist_like`,
    `manifest_prefix` in `relay.rs`); `live_relay_audit_of_public_streams` is the audit to re-run
    after touching `dispatch`.
18. **Relay sessions.** The probe and every relay response classify streams with the single
    `detect_kind` rule (playlist text, MPEG-TS sync at any packet offset, FLV, content type, address).
    The probe's open response is parked (`Parked`, 20 s) for the player's first plain GET of the
    root; never reintroduce a second upstream connection for it. Registered resources live for the
    session under `MAX_RESOURCES` with least-recently-used eviction, never a time-to-live: on-demand
    playlists are fetched once. Every media response, errors included, goes through `finish` so the
    WebView gets CORS headers and can read 403/413/415. Only `SegmentTemplate` addresses carry
    `$Identifier$` placeholders (`register(.., template)`).
19. **Manifests.** `manifest::hls` drops variants and tags whose address the policy rejects
    (renditions, hints, session data, `EXT-X-DATERANGE` advertising, unknown tags) and fails when
    no variant remains; segments, parts, keys and maps (`required`) are never skipped. Keys pass
    only for `METHOD` NONE, AES-128 or SAMPLE-AES with the `identity` key format.
    `EXT-X-SERVER-CONTROL` keeps only its hold-back distances, because the relay does not forward
    `_HLS_*` reload parameters. DASH segment information moves down (`push_down`, bounded) to the
    levels below which another `BaseURL` applies before its addresses are rewritten. DASH
    `UTCTiming` HTTP sources are relayed under the source policy and the upstream `Date` header
    stays forwarded and CORS-exposed: without a clock source dash.js stops every live DASH stream.
20. **Player recovery.** Failure messages and engine error mapping live in `src/lib/playback.ts`
    (dependency-free, unit tested). dash.js clock, subtitle and pruning errors (16, 33, 21) are not
    fatal. A stream that never played fails so `PlayerPage` can try the next variant; one that
    played and dropped reconnects through a fresh relay session within `ReconnectBudget` (three
    per two minutes, after 0, 3 and 9 seconds). The Android plugin rejoins the live edge on
    `ERROR_CODE_BEHIND_LIVE_WINDOW` and reconnects within the same bound.
21. **WebView floor.** Keep the frontend within Chromium 84: no `:has()`, `inset`, `backdrop-filter`
    or `Array.prototype.at` in own code, and keep `build.target` in `vite.config.ts` at
    `chrome84`/`safari14`. `:focus-visible` is the exception: `visibleFocus` there adds `:focus` for
    Chromium 84 and 85. See `docs/COMPATIBILITY.md` before using a newer platform feature.

22. **Languages.** Every text the application shows is a key in `src/lib/i18n/en.ts` with a translation
    in all five other catalogs; `tests/unit/i18n.test.ts` fails for a missing or unused key, other
    placeholders or plural forms, and a wrong form of address (German du, Turkish sen, Spanish tú,
    French vous). Never assemble a sentence in code. A new `Error::Invalid` or `#[error]` text of the
    core also goes into `native.ts` and the catalogs. Only `resolveLanguage` decides the language, and
    a detected language is never saved. Layout uses logical properties that Chromium 84 knows
    (`margin-inline-start`, not `margin-inline`), and Left/Right handlers read `readingKey(event)`.
23. **About dialog.** `CHANGELOG.md` keeps the Keep a Changelog form (`## [X.Y.Z] - YYYY-MM-DD`,
    third-level categories). `build/changelog.rs` bundles only the section of the built version, and
    `about.rs` shows it only for the same running version: never another section, a link
    destination, a remote source or a second Markdown parser. Settings shows no version. The notes
    panel stays 450 px high (`tests/e2e/about.spec.ts`).

## Testing notes

- `npm test` runs `tests/unit/*.test.ts` with Node type stripping: import sources with explicit `.ts`
  extensions and keep cross-file imports type-only or dependency-free.
- Rust integration tests live in `src-tauri/crates/iptv-core/tests/core.rs`, including the iptv-org
  selection matrix (origin versus coverage, regions, subdivisions, cities, blocklist, labels,
  aliases, deduplication), the serializer round trip through the M3U parser and database, manifest
  rewriting and relay CORS. Private relay internals (registry eviction, placeholders) are tested
  in the `#[cfg(test)]` module of `relay.rs`.
- The network policy blocks loopback, so the relay cannot be tested against a local upstream.
  Live checks are `#[ignore]`d: `cargo test -p iptv-core --test core -- --ignored --nocapture
  live_relay` (run from `src-tauri/`, without a `timeout` wrapper).
- macOS has no `timeout` command, and its default shell, zsh, has no `PIPESTATUS`. Capture an exit
  code with `$?` right after the command, not through a pipe.
- E2E specs run against the `dev:web` preview, not the native app.
- The Android plugin (`src-tauri/plugins/player/android`) is not covered by `make check`; change it
  conservatively. GitHub never builds it, so build a debug aarch64 APK locally
  with JDK 21 in `JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME` and the `aarch64-linux-android` Rust
  target: `make android-init`, then `make build-android-debug` (which runs
  `npm run tauri -- android build --ci --debug --target aarch64 --apk -- --locked`). `init` does not
  write `gen/android/tauri.settings.gradle`; the app's build script writes it during that Android
  build, so only afterwards does the plugin compile alone: `cd src-tauri/gen/android && ./gradlew
  --offline :tauri-plugin-iptv-player:compileReleaseKotlin`. Device playback still needs
  `make build-android`.
- HTTPS on Android differs from every other system, and `make check` does not see it. After a change
  to the clients in `network.rs` or an upgrade of `reqwest` or `rustls`, build the core tests with
  `cargo test -p iptv-core --target aarch64-linux-android --no-run` (the NDK's clang as linker), push
  them to `/data/local/tmp` of an emulator and run them there with a writable `TMPDIR`, the
  `live_core_imports` test with `--ignored` included.
- Record what actually ran in `docs/VERIFICATION.md`. Never claim device, signing or playback results
  that were not executed, and never fabricate lockfiles.

## Never commit

Keystores, signing certificates, `.env*` files, key stores or databases (all gitignored), and generated
output (`dist/`, `src-tauri/target/`, `src-tauri/gen/`, `src-tauri/permissions/autogenerated/`).
