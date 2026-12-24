.DEFAULT_GOAL := help
NPM ?= npm
NODE ?= node
CARGO ?= cargo
# The interpreter named by .python-version (python3.12), not whichever python3 is first on PATH.
PYTHON ?= python$(or $(strip $(shell cat .python-version 2>/dev/null)),3)
UV ?= uv
TAURI_MANIFEST := src-tauri/Cargo.toml
.PHONY: help doctor bootstrap install deps version dev dev-web dev-android android-init icons \
	build build-web build-android fmt lint typecheck check \
	test test-rust test-sql test-tools test-e2e clean clean-all clean-web clean-rust \
	clean-android verify-source verify-release

help:
	@$(NODE) scripts/project.mjs help
doctor:
	@$(NODE) scripts/project.mjs doctor
bootstrap:
	$(NPM) run bootstrap
# Sets up a clone: the committed dependency graphs and the pre-commit hook.
install: deps hooks
deps:
	$(call need,$(UV),brew install uv)
	$(NODE) scripts/project.mjs locks
	$(NPM) ci
	$(CARGO) fetch --manifest-path $(TAURI_MANIFEST) --locked
	$(UV) sync --frozen
# For a release only: make version VERSION=1.2.3
version:
	$(NODE) scripts/release.mjs set-version $(VERSION)
dev:
	$(NPM) run dev
dev-web:
	$(NPM) run dev:web
dev-android:
	$(NPM) run dev:android
android-init:
	$(NPM) run android:init
icons:
	$(NPM) run icons
build:
	$(NODE) scripts/project.mjs locks
	$(NPM) run build
build-web:
	$(NPM) run build:web
build-android:
	$(NODE) scripts/project.mjs locks
	$(NODE) scripts/android-configure.mjs --check
	$(NPM) run build:android
fmt:
	$(NPM) run fmt
	$(CARGO) fmt --manifest-path $(TAURI_MANIFEST) --all
lint:
	$(NPM) run lint
	$(CARGO) clippy --manifest-path $(TAURI_MANIFEST) --workspace --all-targets --locked -- -D warnings
typecheck:
	$(NPM) run typecheck
# Deliberately sequential: this stays predictable even under make -j.
check:
	$(NODE) scripts/project.mjs verify
	$(NPM) run typecheck
	$(NPM) run lint
	$(NPM) test
	$(CARGO) fmt --manifest-path $(TAURI_MANIFEST) --all -- --check
	$(CARGO) clippy --manifest-path $(TAURI_MANIFEST) --workspace --all-targets --locked -- -D warnings
	$(CARGO) test --manifest-path $(TAURI_MANIFEST) --workspace --locked
test:
	$(NPM) test
test-rust:
	$(CARGO) test --manifest-path $(TAURI_MANIFEST) --workspace --locked
test-sql:
	$(PYTHON) -m unittest discover -s tests/sql -v
test-tools:
	$(PYTHON) -m unittest discover -s tests/tools -v
test-e2e:
	$(NPM) run test:e2e
verify-source:
	$(NODE) scripts/project.mjs verify
verify-release:
	$(NODE) scripts/project.mjs release
clean clean-all clean-web clean-rust clean-android:
	$(NODE) scripts/project.mjs $@

# -----------------------------------------------------------------------------
# The full checks. They run once before a release (make release-check) or when the owner asks for
# them, not for a commit or a push. GitHub Actions only releases. See docs/RELEASING.md.
# -----------------------------------------------------------------------------

GITLEAKS ?= gitleaks
TRIVY ?= trivy
ACTIONLINT ?= actionlint
ZIZMOR ?= zizmor
PRE_COMMIT ?= pre-commit
ACT ?= act
ACT_IMAGE ?= catthehacker/ubuntu:act-24.04
ACT_EVENT ?= workflow_dispatch
ACT_JOB ?= prepare
ACT_ARGS ?=
# Generated folders that Git ignores; trivy would search them.
TRIVY_SKIP := --skip-dirs node_modules --skip-dirs dist --skip-dirs src-tauri/target --skip-dirs src-tauri/gen \
	--skip-dirs .venv
AUDIT_LABEL := com.devsolux.iptv.audit
AUDIT_PLIST := $(HOME)/Library/LaunchAgents/$(AUDIT_LABEL).plist
AUDIT_LOG ?= $(HOME)/Library/Logs/iptv-audit.log
# A missing tool stops the command instead of skipping the check.
need = @command -v $(1) >/dev/null 2>&1 || { echo "error: $(1) is missing: $(2)"; exit 1; }

.PHONY: ci lint-python build-native build-android-debug security secrets trivy lint-workflows audit \
	release-check release-tag hooks act schedule-audit unschedule-audit

# Formatting, linting, types, all tests and a build, from a clean install of the lockfiles. With CI
# the browser tests start their own server instead of testing whatever listens on port 1420.
ci:
	$(MAKE) verify-release
	$(MAKE) deps
	$(MAKE) check
	$(MAKE) lint-python
	$(MAKE) test-sql test-tools
	$(MAKE) build-web
	CI=1 $(MAKE) test-e2e
	$(MAKE) build-native
# ruff and mypy at the versions pinned in pyproject.toml and uv.lock.
lint-python:
	$(call need,$(UV),brew install uv)
	$(UV) run --frozen ruff check tests
	$(UV) run --frozen ruff format --check tests
	$(UV) run --frozen mypy
# Unbundled release build for the current host; Tauri runs the frontend build first.
build-native:
	$(NPM) run tauri -- build --no-bundle -- --locked
# Debug aarch64 APK: compiles the Rust core, the Tauri host and the Media3 player plugin.
# Needs JDK 21, ANDROID_HOME, NDK_HOME, the aarch64-linux-android target and make android-init.
build-android-debug:
	$(NODE) scripts/project.mjs locks
	$(NODE) scripts/android-configure.mjs --check
	$(NPM) run tauri -- android build --ci --debug --target aarch64 --apk -- --locked
security:
	$(MAKE) secrets
	$(MAKE) trivy
	$(MAKE) lint-workflows
# The whole Git history. It never shows the secret it found.
secrets:
	$(call need,$(GITLEAKS),brew install gitleaks)
	$(GITLEAKS) git --redact --no-banner .
# The project has no container image, so there is no trivy image.
trivy:
	$(call need,$(TRIVY),brew install trivy)
	$(TRIVY) fs --quiet --scanners vuln,misconfig $(TRIVY_SKIP) --severity HIGH,CRITICAL --exit-code 1 .
# zizmor adds its online audits (impostor commits, known-vulnerable actions) when GH_TOKEN is set.
lint-workflows:
	$(call need,$(ACTIONLINT),brew install actionlint)
	$(call need,$(ZIZMOR),brew install zizmor)
	$(ACTIONLINT)
	$(ZIZMOR) .github/workflows
# Fails for a known vulnerability. An outdated version alone is only reported.
audit:
	$(call need,cargo-audit,cargo install cargo-audit --locked)
	$(call need,$(UV),brew install uv)
	$(CARGO) audit --file src-tauri/Cargo.lock
	$(NPM) audit
	$(UV) audit --frozen
	$(NODE) scripts/outdated.mjs
# Everything once, for one commit. The result is kept in the Git folder for make release-tag.
release-check:
	$(NODE) scripts/release.mjs ready
	$(MAKE) ci
	$(MAKE) security
	$(MAKE) audit
	$(NODE) scripts/release.mjs passed
# Creates the tag of the version in package.json and pushes nothing.
release-tag:
	@$(NODE) scripts/release.mjs tag
hooks:
	$(call need,$(PRE_COMMIT),brew install pre-commit)
	$(PRE_COMMIT) install --install-hooks
# Tries one Linux job of a changed release.yml in Docker (amd64 under emulation). It gets no secret.
act:
	$(call need,$(ACT),brew install act)
	@case "$(ACT_JOB)" in sign|publish) echo "error: act never runs $(ACT_JOB)"; exit 1;; esac
	$(ACT) $(ACT_EVENT) -W .github/workflows/release.yml -j $(ACT_JOB) --secret-file /dev/null \
		--container-architecture linux/amd64 -P ubuntu-24.04=$(ACT_IMAGE) $(ACT_ARGS)
# Only if the owner wants it: a launchd job that runs make audit every Monday at 09:00.
schedule-audit:
	@test "$$(uname -s)" = Darwin || { echo "error: launchd scheduling needs macOS"; exit 1; }
	@mkdir -p "$(dir $(AUDIT_PLIST))" "$(dir $(AUDIT_LOG))"
	sed -e 's|@LABEL@|$(AUDIT_LABEL)|g' -e 's|@REPO@|$(CURDIR)|g' -e 's|@PATH@|$(PATH)|g' \
		-e 's|@LOG@|$(AUDIT_LOG)|g' scripts/launchd/audit.plist > "$(AUDIT_PLIST)"
	plutil -lint "$(AUDIT_PLIST)"
	-launchctl bootout gui/$$(id -u)/$(AUDIT_LABEL) 2>/dev/null
	launchctl bootstrap gui/$$(id -u) "$(AUDIT_PLIST)"
	@echo "Scheduled $(AUDIT_LABEL); output goes to $(AUDIT_LOG)."
unschedule-audit:
	-launchctl bootout gui/$$(id -u)/$(AUDIT_LABEL)
	rm -f "$(AUDIT_PLIST)"

# -----------------------------------------------------------------------------
# GitHub — CLI auth, local repo init, gh repo create, push (override as needed)
# -----------------------------------------------------------------------------

GITHUB_ORG  ?= devsolux
GITHUB_REPO ?= iptv
GITHUB_FULL ?= $(GITHUB_ORG)/$(GITHUB_REPO)
# Fallback if you add origin by hand instead of gh repo create:
GIT_REMOTE_SSH ?= git@github.com:$(GITHUB_FULL).git

.PHONY: git-check github-check github-auth git-init git-main github-initial-commit \
	github-repo-create github-remote-ssh github-verify github-pull github-push github-bootstrap \
	github-allow-action github-run-workflow

git-check:
	@command -v git >/dev/null 2>&1 || { echo "error: git is required"; exit 1; }

github-check: git-check
	@command -v gh >/dev/null 2>&1 || { echo "error: GitHub CLI (gh) is required — https://cli.github.com"; exit 1; }

# Interactive: authenticate gh with GitHub (run once per machine)
github-auth: github-check
	gh auth login

git-init:
	@if test -d .git; then \
		echo "Git repository already initialized (.git exists)."; \
	else \
		git init -b main; \
		echo "Initialized empty Git repository (branch: main)."; \
	fi

# Ensure current branch is named main (no-op if already main)
git-main:
	@git rev-parse --git-dir >/dev/null 2>&1 || { echo "error: not a git repository (run: make git-init)"; exit 1; }
	@BRANCH=$$(git symbolic-ref --short HEAD 2>/dev/null || true); \
	if [ -z "$$BRANCH" ]; then \
		git symbolic-ref HEAD refs/heads/main && echo "Default branch set to main (no commits yet)."; \
	elif [ "$$BRANCH" != "main" ]; then \
		git branch -M main && echo "Renamed branch to main."; \
	else \
		echo "Already on branch main."; \
	fi

# First commit only when there is no history yet
github-initial-commit:
	@git rev-parse --git-dir >/dev/null 2>&1 || { echo "error: not a git repository (run: make git-init)"; exit 1; }
	@if git rev-parse HEAD >/dev/null 2>&1; then \
		echo "Repository already has commits; skipping initial commit."; \
	else \
		git add -A && \
		if git diff --cached --quiet; then \
			echo "Nothing staged to commit; add files or adjust .gitignore, then commit manually."; \
			exit 1; \
		fi && \
		git commit -m "Initial commit" && \
		echo "Created initial commit."; \
	fi

# Create private repo on GitHub and set origin (skips if origin already exists)
github-repo-create: github-check
	@if git remote get-url origin >/dev/null 2>&1; then \
		echo "Remote origin already exists:"; \
		git remote -v; \
		echo "Skipping gh repo create. Run: make github-push"; \
	else \
		gh repo create $(GITHUB_FULL) --private --source=. --remote=origin --push; \
	fi

# Optional: add SSH remote by hand (only if origin is missing)
github-remote-ssh: github-check
	@if git remote get-url origin >/dev/null 2>&1; then \
		echo "Remote origin already set:"; git remote -v; exit 1; \
	fi
	git remote add origin "$(GIT_REMOTE_SSH)"
	@echo "Added origin $(GIT_REMOTE_SSH) — run: git push -u origin main"

github-verify:
	@echo "=== git remote -v ==="
	@git remote -v
	@echo ""
	@echo "=== git branch ==="
	@git branch -a

# Fetch origin/main and update the local main branch only when GitHub has a newer commit.
# - Same commit: no-op.
# - Local commits ahead of origin/main: no-op; use github-push when ready.
# - Remote commits ahead of local main: fast-forward only.
# - Diverged history or a dirty worktree during an update: stop without changing files.
github-pull: git-check
	@git rev-parse --git-dir >/dev/null 2>&1 || { echo "error: not a git repository"; exit 1; }
	@git remote get-url origin >/dev/null 2>&1 || { echo "error: no origin remote (run: make github-repo-create or github-remote-ssh)"; exit 1; }
	@BRANCH=$$(git symbolic-ref --quiet --short HEAD 2>/dev/null || true); \
	if [ "$$BRANCH" != "main" ]; then \
		echo "error: github-pull expects branch main (current: $${BRANCH:-detached})"; \
		exit 1; \
	fi
	@# Guard against a stale lock left by an interrupted git operation.
	@if test -f .git/index.lock; then \
		echo "warning: found .git/index.lock; removing stale lock"; \
		rm -f .git/index.lock; \
	fi
	@git fetch origin main
	@REMOTE=$$(git rev-parse --verify refs/remotes/origin/main 2>/dev/null || true); \
	LOCAL=$$(git rev-parse --verify HEAD 2>/dev/null || true); \
	if [ -z "$$REMOTE" ]; then \
		echo "No commit found on origin/main; nothing to pull."; \
	elif [ -z "$$LOCAL" ]; then \
		if [ -n "$$(git status --porcelain)" ]; then \
			echo "error: local repository has no commit and the worktree is not clean; refusing to overwrite files"; \
			exit 1; \
		fi; \
		git checkout -B main origin/main && \
		echo "Updated main to remote commit $$REMOTE."; \
	elif [ "$$LOCAL" = "$$REMOTE" ]; then \
		echo "Already up to date ($$LOCAL); no committed change on GitHub."; \
	elif git merge-base --is-ancestor "$$REMOTE" "$$LOCAL"; then \
		echo "Local main contains origin/main and has committed changes; nothing to pull."; \
	elif git merge-base --is-ancestor "$$LOCAL" "$$REMOTE"; then \
		if [ -n "$$(git status --porcelain)" ]; then \
			echo "error: origin/main has a newer commit, but the worktree is not clean; commit or stash local changes first"; \
			exit 1; \
		fi; \
		git merge --ff-only origin/main && \
		echo "Updated main: $$LOCAL -> $$REMOTE"; \
	else \
		echo "error: local main and origin/main have diverged; resolve with an explicit merge or rebase"; \
		exit 1; \
	fi

# Stages all changes, commits with message = short local datetime (YYYYMMDD-HHMMSS) if needed, then pushes.
# Custom message: make github-push GITHUB_COMMIT_MSG='wip'
GITHUB_COMMIT_MSG ?=

github-push: github-check
	@git rev-parse --git-dir >/dev/null 2>&1 || { echo "error: not a git repository"; exit 1; }
	@git remote get-url origin >/dev/null 2>&1 || { echo "error: no origin remote (run: make github-repo-create or github-remote-ssh)"; exit 1; }
	@# Guard against a stale lock left by an interrupted git operation.
	@if test -f .git/index.lock; then \
		echo "warning: found .git/index.lock; removing stale lock"; \
		rm -f .git/index.lock; \
	fi
	@STAMP=$$(date +%Y%m%d-%H%M%S); \
	git add -A; \
	if git diff --cached --quiet; then \
		echo "No changes to commit; pushing."; \
	else \
		if [ -n "$(GITHUB_COMMIT_MSG)" ]; then \
			git commit -m "$(GITHUB_COMMIT_MSG)" && echo "Committed (custom message)."; \
		else \
			git commit -m "$$STAMP" && echo "Committed: $$STAMP"; \
		fi; \
	fi
	git push -u origin main

# Full flow (sequential — safe with make -j): init → main → commit → gh create → verify
github-bootstrap:
	@$(MAKE) github-check
	@$(MAKE) git-init
	@$(MAKE) git-main
	@$(MAKE) github-initial-commit
	@$(MAKE) github-repo-create
	@$(MAKE) github-verify

github-allow-action: github-check ## Repo setting: read-only default GITHUB_TOKEN; allow Actions to create and approve PRs
	gh api -X PUT repos/$(GITHUB_FULL)/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true

github-run-workflow: github-check ## Dry run of release.yml on main: builds, signs and checks everything, publishes nothing (uses GitHub minutes)
	gh workflow run release.yml --repo $(GITHUB_FULL)
