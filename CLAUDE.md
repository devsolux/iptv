# CLAUDE.md

@AGENTS.md

`AGENTS.md` (imported above) is the single source of truth for every coding agent. Put project rules
there; this file only adds what is specific to Claude Code.

## Claude Code

- **Stay in this checkout on `main`.** Do not use worktree isolation (`isolation: "worktree"`,
  `EnterWorktree`) or start sessions that would work on another branch. Delegated agents work in
  this checkout and commit nothing themselves.
- **Commit messages** end with the co-author line the session supplies.
- **Skills** load from `.claude/skills/`, where each entry is a relative symlink to its canonical
  skill in `.agents/skills/` (`AGENTS.md`, Conventions). Edit the files under `.agents/skills/`.
  On Windows, clone with `core.symlinks` enabled (Developer Mode); otherwise Git checks the links
  out as text files and Claude Code loads no project skills.
- **Nested instructions.** Because this `CLAUDE.md` exists, Claude Code reads `CLAUDE.md` files and
  not `AGENTS.md` by default. A nested `AGENTS.md` therefore needs a `CLAUDE.md` beside it that
  imports it with `@AGENTS.md`.
