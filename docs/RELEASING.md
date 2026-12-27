# Releasing

GitHub Actions builds, signs and publishes a release from a tag `v1.2.3`. Everything else is checked on a Mac before the tag exists.

Only SoluxHub, the launcher from DevSolux, installs and updates IPTV on macOS, Linux and Windows. It asks DevSolux Studio (<https://devsolux.com>) which version exists, and Studio redirects the download to the file in the release on GitHub. The proof is the Sigstore bundle of the file, so a wrong link in Studio can never install a foreign app. IPTV itself has no update logic. People can also download the files by hand.

## Project profile

| | |
| --- | --- |
| Name of every release file | `IPTV` |
| Repository, default branch | `devsolux/iptv`, `main` |
| Source of the version | `package.json`. Repeated in `package-lock.json`, `src-tauri/tauri.conf.json`, the three `Cargo.toml`, `src-tauri/Cargo.lock`, `pyproject.toml`, `uv.lock`, `src/lib/contracts.ts` and `src/lib/preview.ts` |
| App ID | `com.devsolux.iptv` on every system |
| macOS | `IPTV.app`, macOS 13.3 or newer, no menu bar app |
| Windows | NSIS through Tauri, installs to `%LOCALAPPDATA%\IPTV`, main program `iptv.exe` |
| Programs inside | Only the main program. Nothing keeps running after the window is closed |
| Targets | `linux-x86_64`, `linux-aarch64`, `macos-aarch64`, `macos-x86_64`, `windows-x64`, `windows-arm64` |
| Additional files | None |
| Signing secrets | GitHub environment `signing` |
| Registries and servers | None |
| Mobile | Android is built with Android Studio or `make build-android` and published by hand. GitHub does not build it. `versionCode` in `src-tauri/tauri.conf.json` is a number of its own, because Android and its stores accept only a higher one. `make version` raises it by one, and it never goes back |

## Make a release

1. Set the version, describe it in [CHANGELOG.md](../CHANGELOG.md) and commit both. Its section has the day of the release, for example `## [1.2.3] - 2027-01-31`. Changes collected under `## [Unreleased]` move there. The build takes this section into the app, where **About IPTV** shows it, so the heading has to have exactly this form ([about dialog](ARCHITECTURE.md#about-dialog)).

   ```sh
   make version VERSION=1.2.3
   ```

2. Run the full check on this commit. It takes several minutes. If it fails, fix the cause, commit and start again.

   ```sh
   make release-check
   ```

3. Create the tag. It refuses if a file is not committed or if the check did not pass for exactly this commit.

   ```sh
   make release-tag
   ```

4. Push the branch, then only this tag. Never use `git push --tags`: with more than three tags at once GitHub starts nothing.

   ```sh
   git push origin main
   git push origin v1.2.3
   ```

5. Watch the run. If a service failed, start only the failed jobs again. If the code has to change, use the next higher version. A tag is never moved or used again, and a published release is never changed.

`make github-run-workflow` starts a **dry run** on `main`. It builds, signs and checks everything, keeps the files as workflow artifacts for five days and never touches a release. It also fills the cache that the next release reads. It uses GitHub minutes.

## Full check

| Command | Checks |
| --- | --- |
| `make ci` | Exact version pins, a clean install of the lockfiles, versions and source rules, types, Biome, rustfmt, Clippy, ruff, mypy, all tests, the web build, the browser tests and a native build |
| `make security` | gitleaks over the whole Git history, trivy for vulnerable packages and wrong configuration, actionlint and zizmor for the workflow |
| `make audit` | Known vulnerabilities in the npm, Cargo and Python packages. Outdated dependencies and actions are only listed |
| `make release-check` | Version, changelog and tag first, then all three commands. The result is kept in the Git folder (`git rev-parse --git-path release-check`) |

A missing tool stops the command and is named:

```sh
brew install gitleaks trivy actionlint zizmor pre-commit act uv
cargo install cargo-audit --locked
npx playwright install chromium
```

An accepted finding goes into the ignore file of the tool, with the reason and a date for the next review. There is none at the moment. A real secret is never accepted: revoke it.

## The workflow

[`release.yml`](../.github/workflows/release.yml) starts only for a tag `v*` or by hand.

| Job | Does |
| --- | --- |
| `prepare` | Stops a bad release: wrong tag, different versions, a commit outside `main`, a version that is not higher than every published one, or no changelog section. Decides how each system is signed |
| `build` | Builds, signs, packs and checks all six targets |
| `start-linux` | Starts both AppImages on Debian, Fedora and AlmaLinux |
| `install-windows-arm64` | Installs, updates, starts and removes the Arm version on a real Arm computer |
| `collect` | Checks that exactly the expected files exist, writes `SHA256SUMS` and the text of the release |
| `sign` | Signs every file with Sigstore and checks each signature |
| `publish` | Uploads a draft, compares it with the signed files and publishes it in one step. Only for a pushed tag |

These checks cannot run on a Mac with Apple silicon, so the workflow does them and stops the release if one fails:

- Windows x64 and arm64: silent installation with SoluxHub's switches, exit code, folder, both registry values, start and end, update, removal and Authenticode signatures.
- macOS on Intel: start and end of the packed app.
- Linux x86_64: start on the three distributions.
- Notarization, Azure signing, Sigstore and the comparison with the newest published Mac app.

## Files

A release contains these files, `SHA256SUMS` and one `<file>.sigstore.json` for each of them:

```text
IPTV-1.2.3-linux-x86_64.AppImage     IPTV-1.2.3-linux-aarch64.AppImage
IPTV-1.2.3-macos-aarch64.app.tar.gz  IPTV-1.2.3-macos-aarch64.dmg
IPTV-1.2.3-macos-x86_64.app.tar.gz   IPTV-1.2.3-macos-x86_64.dmg
IPTV-1.2.3-windows-x64.exe           IPTV-1.2.3-windows-arm64.exe
```

`node scripts/release.mjs files <folder> --signed` checks a downloaded release of the checked-out version. Every package contains `LICENSE`.

**Linux.** The AppImage has the static type 2 runtime, so it needs no libfuse2, and it contains no update information. It is built on Ubuntu 24.04 and needs glibc 2.39 or newer, for example Ubuntu 24.04, Debian 13, Fedora 40 or RHEL 10. It contains WebKitGTK, GTK, GStreamer with its codecs and the libraries they need. From the system come only glibc, the graphics drivers with the libraries these load themselves (X11, Wayland, libstdc++, expat, zlib), and the clients of JACK and PipeWire, which only a MIDI plugin uses. linuxdeploy leaves out more than that, so `scripts/release-linux.mjs` adds the missing ones (`LIBRARIES`). `scripts/start-appimage.sh` starts the file in containers that have nothing but the drivers and a font.

**Windows.** The installer needs no administrator rights and installs for the current user. After all files are in place it writes `Version` and `Program` to `HKEY_CURRENT_USER\Software\SoluxHub\Apps\com.devsolux.iptv`. SoluxHub finds the app only through this key. The uninstaller removes it. The installer cannot remove an older IPTV from an `.msi` or one that was installed for all users, so the release text asks people to [uninstall that first](#new-start-at-100).

**macOS.** The `.app.tar.gz` for SoluxHub and the `.dmg` contain the same finished app. The bundle ID, the name `IPTV.app` and the team `BJN7MCFNM8` never change, because SoluxHub refuses anything else.

## Signing

Put the secrets into the environment `signing`. If you limit the environment, allow the branch `main` for dry runs and the tags `v*`.

| Set | Secrets | Variables |
| --- | --- | --- |
| Apple certificate | `APPLE_CERTIFICATE` (Developer ID Application as `.p12`, in base64), `APPLE_CERTIFICATE_PASSWORD` | |
| Apple ID | `APPLE_ID`, `APPLE_PASSWORD` (app-specific), `APPLE_TEAM_ID` | |
| App Store Connect key, instead of the Apple ID | `APPLE_API_KEY` (key ID), `APPLE_API_ISSUER`, `APPLE_API_PRIVATE_KEY` (content of the `.p8` file) | |
| Azure Artifact Signing | `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` | `AZURE_SIGNING_ENDPOINT`, `AZURE_SIGNING_ACCOUNT`, `AZURE_SIGNING_PROFILE` |
| Sigstore | None. Only a fork that may not sign without a key uses `COSIGN_PRIVATE_KEY` and `COSIGN_PASSWORD` | |

| System | Set | Result |
| --- | --- | --- |
| macOS | Certificate and Apple ID or API key | Developer ID with hardened runtime and timestamp, notarized, ticket attached to the app and the disk image |
| macOS | Only the certificate | Developer ID, not notarized. The run warns |
| macOS | No certificate | Ad-hoc signature without a name. The run warns, also if an Apple ID is set, because Apple notarizes only apps with a certificate |
| Windows | All six Azure values | The program, the uninstaller and the installer have an Authenticode signature with a timestamp |
| Windows | One is missing | No Authenticode signature. The run names the missing values |
| Every file | | Sigstore, always |

An incomplete Apple set stops the run before anything is built. A set that does not work, for example an expired certificate, stops the release. The workflow never falls back to a weaker signature, and it refuses a Mac app with a weaker signature than in the newest published release, because SoluxHub would not install that as an update.

**Sigstore.** `cosign` signs without a key. The certificate names this repository, the workflow file and the tag, and SoluxHub accepts only that. If Sigstore does not answer, nothing is published: start the failed jobs again later. Sigstore's public log shows the names of the repository, the workflow and the tag to everybody, also for a private repository. GitHub's attestation is an addition.

Check a file:

```sh
cosign verify-blob --bundle IPTV-1.2.3-linux-x86_64.AppImage.sigstore.json \
  --certificate-identity https://github.com/devsolux/iptv/.github/workflows/release.yml@refs/tags/v1.2.3 \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  IPTV-1.2.3-linux-x86_64.AppImage
```

## Withdraw a version

Mark its release as a prerelease and publish a higher version. Studio then no longer names the withdrawn one, and SoluxHub no longer offers it. It never goes back to an older version, so people who already have it get the higher one.

Do not rename the repository or move it to another account. Every signature contains its name.

## New start at 1.0.0

IPTV starts again with version 1.0.0. The owner removes every release and tag from before once, and only then the new tag `v1.0.0` is possible: until then `make release-check` refuses the version. For this one time the rules "a tag is never used again" and "a published release is never changed" do not apply. From the new `v1.0.0` on they apply again without exception. Only if its first run fails before anything was published, and the code has to change, the owner may delete `v1.0.0` and set it again.

**People with a copy from before** remove it once, because SoluxHub never replaces an app with the same or a lower version:

| System | What SoluxHub does | What to do |
| --- | --- | --- |
| macOS | Finds the old copy and offers no update | Move the old IPTV to the Trash, then install 1.0.0 |
| Windows | Does not know the old copy and offers IPTV as new | Uninstall the old IPTV first, also one from an `.msi`. Do not tick **Delete the application data** |
| Linux | Does not know the old copy and offers IPTV as new | Delete the old `.AppImage`, or uninstall the `.deb` or `.rpm` |

Sources, favorites and settings stay. IPTV keeps them outside the app, in the folder `com.devsolux.iptv` below `~/Library/Application Support`, `%APPDATA%` or `~/.local/share`, and the new version opens them there. Only the box **Delete the application data** of the Windows uninstaller deletes this folder. It is not ticked at first.

**Sigstore's public log** cannot be deleted. The files of the first `v1.0.0` keep a valid proof for this repository and this tag. The owner accepts this.

**Later**, when it is possible:

- Protect the tags `v*` on GitHub. Before the old ones are gone this would block their removal.
- Use Studio's download address in the README and in the release text. It does not answer yet.
- Say in the README how to get SoluxHub, as soon as everybody can.

## Try a changed workflow

`make test-tools` runs every step with stand-ins for the secrets, Apple's tools, Azure, cosign and `gh`. `make act` runs one Linux job in Docker, by default `prepare`. It never gets a secret and refuses `sign` and `publish`.
