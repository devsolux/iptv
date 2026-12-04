# CLAUDE.md

@AGENTS.md

`AGENTS.md` (imported above) is the single source of truth for every coding agent. Put project rules
there; this file only adds how Claude Code applies them.

## Claude Code

- **`main` only.** Edit, commit and push on `main` in this checkout. Do not use worktrees
  (`isolation: "worktree"`, `EnterWorktree`), feature branches or pull requests, and do not start
  sessions that would. Delegated agents work in this checkout and commit nothing themselves.
- **Commit and push only when asked**, one commit per logical change: when a session holds several,
  commit them separately, staging files by name, ending each message with the co-author line the
  session supplies, and pushing with `git push origin main`.
- **Before reporting done**: `make check` and `make test-sql test-tools`; add `make test-e2e` for UI
  changes, the plugin Gradle compile for `src-tauri/plugins/player/android` changes, the
  `live_relay` checks after touching `relay.rs` `dispatch` (commands in `AGENTS.md`, Testing notes)
  and `make security` after touching `.github/workflows/` or `.pre-commit-config.yaml`. No CI runs on
  GitHub, so these local runs are the only checks before a push.
  Record what ran in `docs/VERIFICATION.md`; never claim device or playback results that did not run.
- **Shell**: macOS zsh has no `timeout` command and no `PIPESTATUS`; capture exit codes with `$?`
  right after the command instead of through a pipe.
