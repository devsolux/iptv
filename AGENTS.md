# AGENTS.md

Guidance for AI coding agents (and people) changing this repository. Read it before editing; read
[ARCHITECTURE](docs/ARCHITECTURE.md) and [SECURITY](docs/SECURITY.md) before moving a boundary.

## Project

IPTV `1.1.1` (`com.devsolux.iptv`) is an Ionic React + Tauri 2 application for user-supplied M3U
playlists, iptv-org selections and XMLTV guides, built for desktop and Android/Fire TV remotes. **Rust owns** ingestion,
persistence, secrets, network policy and playback authorization. **The UI owns** presentation,
routing and D-pad focus. Media bytes never cross JSON IPC; the UI only receives loopback relay URLs.

| Path | Responsibility |
| --- | --- |
| `src/` | React UI: `pages/`, `components/`, `hooks/` (focus, paging, player with hls.js / dash.js / mpegts.js engines), `lib/` (bridge, contracts, pager, `playback.ts` failure messages and reconnection budget, iptv-org forms, preview data), `store/` (Zustand UI state) |
| `src-tauri/src/lib.rs` | Tauri commands, app state, lifecycle |
| `src-tauri/crates/iptv-core/` | M3U/XMLTV parsers, SQLite generations (`db.rs`), sealed key store (`vault.rs`), network policy (`network.rs`), loopback relay (`relay.rs`) and HLS/DASH rewriting (`manifest.rs`), artwork cache (`logos.rs`), iptv-org integration (`iptv_org.rs`) |
| `src-tauri/plugins/player/` | Android Media3 player plugin (Kotlin) |
| `scripts/` | `project.mjs` (verify/clean/doctor), `bootstrap.mjs` (dependency upgrades), `android-configure.mjs`, `icons.mjs` (rebuilds every icon) |
| `tests/` | `unit/` (Node), `e2e/` (Playwright), `sql/` and `tools/` (Python `unittest`) |
| `docs/` | Architecture, security, compatibility, building, verification record |
| `.agents/skills/` | Agent skills, the one copy every client uses; `.claude/skills/` only links to them (see Conventions) |

## Fixed identity: do not change

- Version is `1.1.1` everywhere: `package.json` and the two root entries of `package-lock.json`,
  `src-tauri/tauri.conf.json`, the three `Cargo.toml` files and their `Cargo.lock` entries,
  `pyproject.toml` and its `uv.lock` entry, `AppStatus` in `src-tauri/src/lib.rs`, `statusSchema` in
  `src/lib/contracts.ts`, `src/lib/preview.ts` and the bootstrap User-Agent.
  `scripts/project.mjs verify` and the identity check of `.github/workflows/releases.yml`
  hard-code it, so a version change updates them in the same commit.
- Product `IPTV`, identifier `com.devsolux.iptv`, package name `iptv`. Tauri stays on major 2.
- Do not bump versions, rename the identity or create release tags unless asked.

## Git workflow: `main` only, one commit per logical change

- `main` is the only branch, locally and on `origin`. Work, commit and push directly on `main`.
- One commit per logical change. A commit holds one change with the tests and docs that belong to
  it and passes the checks under Commands on its own. Split unrelated work into separate commits,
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

## CI runs locally; GitHub Actions only releases

- `.github/workflows/` holds `releases.yml` alone, triggered by `workflow_dispatch` and
  `release: published`. Never add `push`, `pull_request`, `pull_request_target` or `schedule`
  triggers, a CI-only workflow or Dependabot. A new check goes into the `Makefile` and, when it
  belongs on every commit or push, into `.pre-commit-config.yaml`.
- Keep the release workflow hardened: top-level `permissions: contents: read`, write permissions
  only on the job that needs them, every action pinned to a full commit SHA, one concurrency
  group.
- Signing secrets (Apple, Windows, Android) are read only by the build jobs that run in the
  `signing` environment; `prepare` sees only which Apple secrets are set. Each set is
  all-or-nothing, and an empty set falls back to the unsigned or ad-hoc package. For Apple there
  are five names and three cases, and no others (`docs/BUILDING.md`, Release ownership). Keyless
  Cosign signs every package in every run and is never made conditional: it is the only signature
  for Linux and for that fallback.
- SoluxHub installs and updates the Mac app from `IPTV-<version>-macos-universal.app.tar.gz` and
  its Sigstore bundle. Keep that name, exactly one `IPTV.app` at the top and the release tag
  `v<version>`. The application contains no updater on any platform; do not add one.
- `make hooks` installs the pre-commit and pre-push gates once per clone; never bypass them with
  `--no-verify`. Pushing is the only gate before `origin`, so run `make ci` before a push that
  touches code.

## Commands

```sh
make install      # npm ci + cargo fetch --locked (committed lockfiles)
make dev-web      # browser preview with 50,000 synthetic channels (no native features)
make dev          # native desktop app
make check        # verify-source, typecheck, Biome, unit tests, rustfmt, clippy -D warnings, cargo test
make test-sql test-tools   # SQLite invariants and build-tool safety (Python 3)
make test-e2e     # Playwright; run `npx playwright install chromium` once
make fmt          # Biome --write + cargo fmt
make verify-release        # exact pins + lockfile gate (metadata only, not a certification)
make android-init build-android   # generated Android host and APK (needs the Android SDK, JDK 21)
make icons        # rebuild every icon from src-tauri/icons/source (needs ImageMagick 7)
make ci           # full local CI: check, SQL/tool suites, web build, e2e, unbundled native build
make security     # gitleaks over history, trivy (HIGH/CRITICAL), actionlint + zizmor on workflows
make audit        # cargo audit + npm audit against current advisories (network)
make hooks        # install the pre-commit and pre-push gates (pre-commit)
make lint-python  # ruff and mypy on tests/ through uv (pinned in pyproject.toml / uv.lock)
```

Every build and test target has an npm/cargo equivalent (see `docs/BUILDING.md`). Before committing,
and before reporting work as done, run `make check` and `make test-sql test-tools`, plus the checks
for what changed:

- UI behavior: `make test-e2e`.
- `src-tauri/plugins/player/android`: the plugin Gradle compile (Testing notes).
- `relay.rs` `dispatch`: the `live_relay` checks (Testing notes).
- `.github/workflows/` or `.pre-commit-config.yaml`: `make security` (actionlint and zizmor among
  them).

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
    per two minutes). The Android plugin rejoins the live edge on `ERROR_CODE_BEHIND_LIVE_WINDOW`
    and reconnects within the same bound.
21. **WebView floor.** Keep the frontend within Chromium 84: no `:has()`, `inset`, `backdrop-filter`
    or `Array.prototype.at` in own code, and keep `build.target` in `vite.config.ts` at
    `chrome84`/`safari14`. See `docs/COMPATIBILITY.md` before using a newer platform feature.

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
  conservatively. No hosted job builds it before a release, so build a debug aarch64 APK locally
  with JDK 21 in `JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME` and the `aarch64-linux-android` Rust
  target: `make android-init`, then `make build-android-debug` (which runs
  `npm run tauri -- android build --ci --debug --target aarch64 --apk -- --locked`). `init` does not
  write `gen/android/tauri.settings.gradle`; the app's build script writes it during that Android
  build, so only afterwards does the plugin compile alone: `cd src-tauri/gen/android && ./gradlew
  --offline :tauri-plugin-iptv-player:compileReleaseKotlin`. Device playback still needs
  `make build-android`.
- Record what actually ran in `docs/VERIFICATION.md`. Never claim device, signing or playback results
  that were not executed, and never fabricate lockfiles.

## Never commit

Keystores, signing certificates, `.env*` files, key stores or databases (all gitignored), and generated
output (`dist/`, `src-tauri/target/`, `src-tauri/gen/`, `src-tauri/permissions/autogenerated/`).
