"""Try every step of a release with stand-ins; no secret, no network, no real keychain."""

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NODE = shutil.which('node') or ''
VERSION = json.loads((ROOT / 'package.json').read_text())['version']
TARGETS = {
    'linux-x86_64': ['.AppImage'],
    'linux-aarch64': ['.AppImage'],
    'macos-aarch64': ['.app.tar.gz', '.dmg'],
    'macos-x86_64': ['.app.tar.gz', '.dmg'],
    'windows-x64': ['.exe'],
    'windows-arm64': ['.exe'],
}
PACKAGES = sorted(f'IPTV-{VERSION}-{target}{end}' for target in TARGETS for end in TARGETS[target])
TEAM = 'BJN7MCFNM8'
IDENTITY = f'  1) {"A" * 40} "Developer ID Application: Someone ({TEAM})"\n'


class Case(unittest.TestCase):
    """A temporary folder, stand-ins that come first on PATH and a log of their calls."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix='iptv-release-')
        self.addCleanup(temp.cleanup)
        self.temp = Path(temp.name).resolve()
        self.bin = self.temp / 'bin'
        self.bin.mkdir()
        self.log = self.temp / 'log'
        self.log.touch()
        keep = ('HOME', 'LANG', 'SystemRoot', 'TMPDIR')
        self.env = {name: os.environ[name] for name in keep if name in os.environ}
        self.env |= {
            'PATH': f'{self.bin}{os.pathsep}{os.environ["PATH"]}',
            'LOG': str(self.log),
            'RUNNER_TEMP': str(self.temp),
            'GITHUB_REPOSITORY': 'devsolux/iptv',
            'GITHUB_ACTIONS': 'true',
            'GITHUB_OUTPUT': str(self.temp / 'output'),
            'GITHUB_STEP_SUMMARY': str(self.temp / 'summary'),
            'RETRY_SECONDS': '0',
        }

    def stand_in(self, name, body='exit 0'):
        path = self.bin / name
        path.write_text(f'#!/bin/bash\necho "{name} $*" >> "$LOG"\n{body}\n')
        path.chmod(0o755)

    def calls(self, name=''):
        return [line for line in self.log.read_text().splitlines() if line.startswith(name)]

    def script(self, name, *args, root=ROOT, **env):
        return subprocess.run(
            [NODE, str(root / 'scripts' / name), *map(str, args)],
            cwd=root,
            env=self.env | env,
            capture_output=True,
            text=True,
            timeout=60,
        )

    def passes(self, result):
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        return result.stdout

    def refuses(self, result, reason):
        self.assertNotEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertRegex(result.stdout + result.stderr, reason)
        return result.stdout


@unittest.skipUnless(NODE, 'Node.js is required for build-tool tests')
class SigningPlan(Case):
    CERTIFICATE = ('APPLE_CERTIFICATE', 'APPLE_CERTIFICATE_PASSWORD')
    LOGIN = ('APPLE_ID', 'APPLE_PASSWORD', 'APPLE_TEAM_ID')
    KEY = ('APPLE_API_KEY', 'APPLE_API_ISSUER', 'APPLE_API_PRIVATE_KEY')
    AZURE = (
        'AZURE_TENANT_ID',
        'AZURE_CLIENT_ID',
        'AZURE_CLIENT_SECRET',
        'AZURE_SIGNING_ENDPOINT',
        'AZURE_SIGNING_ACCOUNT',
        'AZURE_SIGNING_PROFILE',
    )

    def plan(self, *names):
        return self.script('release.mjs', 'plan', **{f'HAS_{name}': '1' for name in names})

    def test_every_case_of_macos(self):
        for names, plan, notary, warns in [
            (self.CERTIFICATE + self.LOGIN, 'notarized', 'apple-id', False),
            (self.CERTIFICATE + self.LOGIN + self.KEY, 'notarized', 'apple-id', False),
            (self.CERTIFICATE + self.KEY, 'notarized', 'api-key', False),
            (self.CERTIFICATE, 'developer-id', 'none', True),
            (self.LOGIN, 'adhoc', 'none', True),
            (self.KEY, 'adhoc', 'none', True),
            ((), 'adhoc', 'none', True),
        ]:
            with self.subTest(names=names):
                output = self.passes(self.plan(*names))
                self.assertIn(f'macos={plan} notary={notary} windows=none', output)
                self.assertEqual('::warning::' in output, warns)

    def test_incomplete_apple_values_stop_and_are_named(self):
        for group in (self.CERTIFICATE, self.LOGIN, self.KEY):
            for absent in group:
                with self.subTest(absent=absent):
                    given = [name for name in group if name != absent]
                    self.refuses(self.plan(*given), rf'Missing: {absent}$')
                    self.assertFalse((self.temp / 'output').exists())

    def test_azure_needs_every_value(self):
        output = self.passes(self.plan(*self.AZURE))
        self.assertIn('windows=azure', output)
        self.assertNotIn('::notice::', output)
        for absent in self.AZURE:
            with self.subTest(absent=absent):
                given = [name for name in self.AZURE if name != absent]
                output = self.passes(self.plan(*given))
                self.assertIn('windows=none', output)
                self.assertRegex(output, rf'::notice::.*Missing: {absent}\n')
        self.assertIn('| macOS | ad-hoc', (self.temp / 'summary').read_text())


@unittest.skipUnless(NODE, 'Node.js is required for build-tool tests')
class Files(Case):
    def folder(self, names=PACKAGES):
        folder = self.temp / 'files'
        shutil.rmtree(folder, ignore_errors=True)
        folder.mkdir()
        for name in names:
            (folder / name).write_text(name)
        return folder

    def test_a_complete_release_gets_its_checksums(self):
        folder = self.folder()
        self.passes(self.script('release.mjs', 'checksums', folder))
        lines = (folder / 'SHA256SUMS').read_text()
        expected = [f'{hashlib.sha256(name.encode()).hexdigest()}  {name}\n' for name in PACKAGES]
        self.assertEqual(lines, ''.join(expected))
        for name in [*PACKAGES, 'SHA256SUMS']:
            (folder / f'{name}.sigstore.json').write_text('{}')
        self.passes(self.script('release.mjs', 'files', folder, '--signed'))
        (folder / PACKAGES[0]).write_text('changed')
        self.refuses(self.script('release.mjs', 'files', folder, '--signed'), 'does not match')

    def test_a_missing_file_is_refused(self):
        for name in PACKAGES:
            with self.subTest(name=name):
                folder = self.folder([other for other in PACKAGES if other != name])
                self.refuses(self.script('release.mjs', 'files', folder), f'Missing: {name}')

    def test_an_additional_file_is_refused(self):
        for end in [
            'linux-x86_64.deb',
            'linux-x86_64.rpm',
            'linux-x86_64.AppImage.zsync',
            'macos-universal.dmg',
            'windows-x64.msi',
            'windows-x64-setup.exe',
            'macos-aarch64.app.tar.gz.sig',
        ]:
            with self.subTest(end=end):
                folder = self.folder([*PACKAGES, f'IPTV-{VERSION}-{end}'])
                self.refuses(self.script('release.mjs', 'files', folder), 'Not part of a release')
        folder = self.folder([*PACKAGES, 'latest.json'])
        self.refuses(self.script('release.mjs', 'files', folder), 'latest.json')

    def test_a_wrongly_named_file_is_refused(self):
        for wrong in [
            f'iptv-{VERSION}-linux-x86_64.AppImage',
            'IPTV-9.9.9-linux-x86_64.AppImage',
            f'IPTV-{VERSION}-linux-amd64.AppImage',
        ]:
            with self.subTest(wrong=wrong):
                names = [name for name in PACKAGES if not name.endswith('linux-x86_64.AppImage')]
                folder = self.folder([*names, wrong])
                self.refuses(self.script('release.mjs', 'files', folder), 'Missing: ')

    def test_only_real_files_count(self):
        folder = self.folder()
        (folder / PACKAGES[0]).write_text('')
        self.refuses(self.script('release.mjs', 'files', folder), 'Not a file with content')

    def test_one_target_can_be_checked_alone(self):
        folder = self.folder([name for name in PACKAGES if 'macos-aarch64' in name])
        self.passes(self.script('release.mjs', 'files', folder, 'macos-aarch64'))
        self.refuses(self.script('release.mjs', 'files', folder, 'macos-x86_64'), 'Missing: ')

    def test_the_text_of_a_release_follows_the_plan(self):
        for macos in ('notarized', 'developer-id', 'adhoc'):
            for windows in ('azure', 'none'):
                with self.subTest(macos=macos, windows=windows):
                    result = self.script(
                        'release.mjs', 'notes', self.temp / 'notes', MACOS=macos, WINDOWS=windows
                    )
                    self.passes(result)
                    text = (self.temp / 'notes/notes.md').read_text()
                    self.assertEqual('xattr -cr' in text, macos != 'notarized')
                    self.assertEqual('SmartScreen' in text, windows == 'none')
                    # Not everybody can get SoluxHub, so the download by hand comes first.
                    self.assertRegex(text, r'(?s)## Update\n\nDownload the file.*SoluxHub')
                    for old in ('Trash', '.msi', '.rpm'):
                        self.assertIn(old, text)
        proof = (self.temp / 'notes/proof-keyless.md').read_text()
        self.assertIn(f'/release.yml@refs/tags/v{VERSION}', proof)
        self.refuses(self.script('release.mjs', 'notes', self.temp / 'notes'), 'name the plan')


class Copy(Case):
    """A copy of the files that carry the version, as a Git repository with an origin."""

    VERSIONED = (
        'package.json',
        'package-lock.json',
        'pyproject.toml',
        'uv.lock',
        'src/lib/contracts.ts',
        'src/lib/preview.ts',
        'src-tauri/tauri.conf.json',
        'src-tauri/Cargo.toml',
        'src-tauri/Cargo.lock',
        'src-tauri/crates/iptv-core/Cargo.toml',
        'src-tauri/plugins/player/Cargo.toml',
    )

    def setUp(self):
        super().setUp()
        self.root = self.temp / 'project'
        shutil.copytree(ROOT / 'scripts', self.root / 'scripts')
        for name in self.VERSIONED:
            (self.root / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, self.root / name)
        (self.root / 'CHANGELOG.md').write_text(f'# Changelog\n\n## [{VERSION}]\n\n- A change.\n')
        self.env |= {
            'GIT_CONFIG_GLOBAL': os.devnull,
            'GIT_CONFIG_SYSTEM': os.devnull,
            'GIT_AUTHOR_NAME': 'Test',
            'GIT_AUTHOR_EMAIL': 'test@example.invalid',
            'GIT_COMMITTER_NAME': 'Test',
            'GIT_COMMITTER_EMAIL': 'test@example.invalid',
        }
        self.git(
            'init', '--quiet', '--bare', '-b', 'main', str(self.temp / 'origin'), cwd=self.temp
        )
        self.git('init', '--quiet', '-b', 'main')
        self.git('remote', 'add', 'origin', str(self.temp / 'origin'))
        self.commit('First')
        self.git('push', '--quiet', 'origin', 'main')

    def git(self, *args, cwd=None):
        command = ['git', *args]
        result = subprocess.run(
            command,
            cwd=cwd or self.root,
            env=self.env,
            capture_output=True,
            text=True,
            check=True,
        )
        return result.stdout.strip()

    def commit(self, message):
        self.git('add', '-A')
        self.git('commit', '--quiet', '--allow-empty', '-m', message)

    def release(self, *args, **env):
        return self.script('release.mjs', *args, root=self.root, **env)


@unittest.skipUnless(NODE and shutil.which('git'), 'Node.js and Git are required')
class Prepare(Copy):
    def prepare(self, tag=f'v{VERSION}', event='push', published='', **env):
        self.stand_in('gh', f"printf '%s\\n' {published}")
        given = {
            'GITHUB_EVENT_NAME': event,
            'GITHUB_REF_NAME': tag,
            'GITHUB_SHA': self.git('rev-parse', 'HEAD'),
            'DEFAULT_BRANCH': 'main',
        }
        return self.release('prepare', **(given | env))

    def test_a_good_tag_passes(self):
        self.passes(self.prepare(published='v0.1.0 desktop-v9.0.0'))
        self.assertEqual((self.temp / 'output').read_text(), f'version={VERSION}\n')

    def test_the_first_release_has_nothing_to_compare_with(self):
        self.assertNotIn('::', self.passes(self.prepare(published='')))

    def test_a_bad_tag_stops(self):
        for tag in ['v1.2', 'v1.2.3-beta.1', 'v01.2.3', '1.2.3', 'v1.2.3+4']:
            with self.subTest(tag=tag):
                self.refuses(self.prepare(tag), 'is not a tag like')
        self.refuses(self.prepare('v9.9.9'), 'does not match version')

    def test_a_published_or_higher_version_stops(self):
        self.refuses(self.prepare(published=f'v{VERSION}'), f'Already published: v{VERSION}')
        self.refuses(self.prepare(published='v0.9.0 v99.0.0'), 'Already published: v99.0.0')

    def test_a_commit_outside_the_default_branch_stops(self):
        self.commit('Not pushed')
        self.refuses(self.prepare(), 'not on origin/main')

    def test_a_missing_changelog_section_stops(self):
        (self.root / 'CHANGELOG.md').write_text('# Changelog\n\n## [0.0.1]\n\n- Old.\n')
        self.refuses(self.prepare(), 'CHANGELOG.md has no section')

    def test_unreadable_releases_stop(self):
        self.stand_in('gh', 'exit 1')
        (self.bin / 'gh').rename(self.bin / 'gh-broken')
        result = self.prepare(published='; exit 1')
        self.refuses(result, 'cannot be read')

    def test_a_dry_run_only_needs_equal_versions(self):
        (self.root / 'CHANGELOG.md').unlink()
        self.commit('Not pushed')
        output = self.passes(self.prepare('main', 'workflow_dispatch', f'v{VERSION} v99.0.0'))
        self.assertEqual(output.count('::notice::'), 4)
        self.passes(self.prepare(event='workflow_dispatch'))
        for name in self.VERSIONED:
            with self.subTest(name=name):
                path = self.root / name
                before = path.read_text()
                path.write_text(before.replace(VERSION, '9.9.9'))
                for event in ('push', 'workflow_dispatch'):
                    self.refuses(self.prepare(event=event), 'has version')
                path.write_text(before)


@unittest.skipUnless(NODE and shutil.which('git'), 'Node.js and Git are required')
class SetVersion(Copy):
    def test_the_number_for_android_only_goes_up(self):
        for name in ('npm', 'cargo', 'uv'):
            self.stand_in(name)
        path = self.root / 'src-tauri/tauri.conf.json'
        before = json.loads(path.read_text())
        # The check at its end needs the whole project and real lockfiles.
        self.refuses(self.release('set-version', '0.0.1'), 'failed')
        after = json.loads(path.read_text())
        self.assertEqual(after['version'], '0.0.1')
        code = before['bundle']['android']['versionCode'] + 1
        self.assertEqual(after['bundle']['android']['versionCode'], code)


@unittest.skipUnless(NODE and shutil.which('git'), 'Node.js and Git are required')
class ReleaseTag(Copy):
    """make release-check runs "ready" first and "passed" last."""

    def checked(self):
        self.passes(self.release('ready'))
        self.passes(self.release('passed'))

    def test_the_tag_needs_a_check_of_exactly_this_commit(self):
        self.refuses(self.release('tag'), 'did not pass')
        self.passes(self.release('ready'))
        self.refuses(self.release('tag'), 'did not pass')
        self.passes(self.release('passed'))
        (self.root / 'new.txt').write_text('new')
        self.refuses(self.release('tag'), 'Commit or remove')
        self.commit('Later')
        self.refuses(self.release('tag'), 'did not pass')
        self.assertEqual(self.git('tag'), '')
        self.checked()
        self.assertIn(f'git push origin v{VERSION}', self.passes(self.release('tag')))
        self.assertEqual(self.git('rev-parse', f'v{VERSION}'), self.git('rev-parse', 'HEAD'))
        self.assertEqual(self.git('status', '--porcelain'), '')
        self.refuses(self.release('tag'), 'git failed')

    def test_a_change_during_the_check_is_noticed(self):
        self.passes(self.release('ready'))
        self.commit('Meanwhile')
        self.refuses(self.release('passed'), 'changed during the check')
        self.passes(self.release('ready'))
        (self.root / 'new.txt').write_text('new')
        self.refuses(self.release('passed'), 'Commit or remove')

    def test_a_failed_start_forgets_the_last_result(self):
        self.checked()
        (self.root / 'new.txt').write_text('new')
        self.refuses(self.release('ready'), 'Commit or remove')
        (self.root / 'new.txt').unlink()
        self.refuses(self.release('tag'), 'did not pass')

    def test_a_tag_only_from_main(self):
        self.git('checkout', '--quiet', '-b', 'other')
        self.checked()
        self.refuses(self.release('tag'), 'starts from main')

    def test_the_version_must_be_new_and_described(self):
        for tag in (f'v{VERSION}', 'v99.0.0'):
            self.git('push', '--quiet', 'origin', f'HEAD:refs/tags/{tag}')
            self.refuses(self.release('ready'), f'These tags exist: {re.escape(tag)}')
            self.git('push', '--quiet', 'origin', f':refs/tags/{tag}')
        self.commit('Release [skip ci]')
        self.refuses(self.release('ready'), 'start nothing')
        self.commit('Release\n\nskip-checks: true')
        self.refuses(self.release('ready'), 'start nothing')
        (self.root / 'CHANGELOG.md').write_text('# Changelog\n')
        self.commit('No changelog')
        self.refuses(self.release('ready'), 'CHANGELOG.md has no section')


@unittest.skipUnless(NODE and sys.platform != 'win32', 'Uses POSIX stand-ins')
class MacSigning(Case):
    """Every case of A1 with stand-ins for security, codesign, notarytool, stapler and gh."""

    SECRET = 'se"cr\\et $1'

    def setUp(self):
        super().setUp()
        self.app = self.temp / 'IPTV.app'
        (self.app / 'Contents/MacOS').mkdir(parents=True)
        (self.app / 'Contents/Frameworks').mkdir()
        for name in ('MacOS/iptv', 'Frameworks/helper.dylib'):
            (self.app / 'Contents' / name).write_bytes(bytes.fromhex('cffaedfe') + bytes(60))
        self.stand_in('plutil', 'echo iptv')
        self.stand_in('codesign')
        self.security(IDENTITY)

    def mac(self, *args, **env):
        return self.script('release-macos.mjs', *args, **env)

    def security(self, identities, opens=True):
        (self.temp / 'identities').write_text(identities)
        self.stand_in(
            'security',
            f'''case "$1" in
  -i) read -r line; echo "$line" >> "{self.temp}/input"
      case "$line" in '"import"'*) exit {0 if opens else 1} ;; esac ;;
  find-identity) cat "{self.temp}/identities" ;;
  list-keychains) [ $# -gt 3 ] || echo '    "/login.keychain-db"' ;;
esac''',
        )

    def certificate(self):
        given = {'APPLE_CERTIFICATE': 'Y2VydA==', 'APPLE_CERTIFICATE_PASSWORD': self.SECRET}
        return self.mac('certificate', **given)

    def test_the_certificate_is_imported_without_a_visible_password(self):
        output = self.passes(self.certificate())
        self.assertNotIn('cr\\et', output + self.log.read_text())
        self.assertIn('se\\"cr\\\\et $1', (self.temp / 'input').read_text())
        safe = self.temp / 'iptv-signing'
        self.assertFalse((safe / 'certificate.p12').exists())
        self.assertEqual(safe.stat().st_mode & 0o777, 0o700)
        self.passes(self.mac('cleanup'))
        self.assertFalse(safe.exists())
        self.assertEqual(
            self.calls('security list-keychains')[-1],
            'security list-keychains -d user -s /login.keychain-db',
        )
        self.passes(self.mac('cleanup'))

    def test_a_certificate_that_does_not_work_stops(self):
        other = IDENTITY.replace(TEAM, 'ABCDE12345')
        for identities, opens, reason in [
            (IDENTITY, False, 'security: '),
            ('     0 valid identities found\n', True, 'not 0'),
            (IDENTITY + IDENTITY.replace('1)', '2)'), True, 'not 2'),
            (other, True, 'another team'),
        ]:
            with self.subTest(reason=reason):
                self.security(identities, opens)
                self.refuses(self.certificate(), reason)
                self.assertFalse((self.temp / 'iptv-signing/certificate.p12').exists())
                self.passes(self.mac('cleanup'))
        self.refuses(self.mac('certificate', GITHUB_ACTIONS=''), 'only on GitHub')

    @unittest.skipUnless(shutil.which('expect'), 'expect is part of macOS')
    def test_the_login_is_stored_without_a_visible_password(self):
        # A program can ask first and turn off the echo of the terminal too late.
        late = 'printf "Password: "; sleep 0.5; read -r -s word; [ "$word" = "$APPLE_PASSWORD" ]'
        self.stand_in('xcrun', late)
        login = {'APPLE_ID': 'a@example.invalid', 'APPLE_TEAM_ID': TEAM}
        output = self.passes(self.mac('login', 'apple-id', APPLE_PASSWORD=self.SECRET, **login))
        self.assertNotIn('cr\\et', output + self.log.read_text())
        self.assertIn('--apple-id a@example.invalid', self.log.read_text())
        self.stand_in('xcrun', 'read -r -s -p "Password: " word; echo "invalid"; exit 69')
        self.refuses(self.mac('login', 'apple-id', APPLE_PASSWORD='x', **login), 'expect')
        login['APPLE_TEAM_ID'] = 'ABCDE12345'
        self.refuses(self.mac('login', 'apple-id', APPLE_PASSWORD='x', **login), 'APPLE_TEAM_ID')

    def test_the_api_key_reaches_notarytool_as_a_file(self):
        (self.temp / 'iptv-signing').mkdir()
        self.stand_in('xcrun', 'grep -q PRIVATE "$RUNNER_TEMP/iptv-signing/notary.p8"')
        key = {
            'APPLE_API_KEY': 'ID',
            'APPLE_API_ISSUER': 'ISSUER',
            'APPLE_API_PRIVATE_KEY': 'PRIVATE',
        }
        self.passes(self.mac('login', 'api-key', **key))
        self.assertNotIn('PRIVATE', self.log.read_text())
        self.stand_in('xcrun', 'exit 1')
        self.refuses(self.mac('login', 'api-key', **key), 'xcrun')

    def test_programs_are_signed_from_the_inside_out(self):
        self.passes(self.mac('sign', 'adhoc', self.app))
        inner, outer = self.calls('codesign')
        self.assertRegex(
            inner, r'--identifier com\.devsolux\.iptv\.helper\.dylib --sign - .*dylib$'
        )
        self.assertRegex(outer, r'--identifier com\.devsolux\.iptv --sign - .*IPTV\.app$')
        self.passes(self.certificate())
        self.passes(self.mac('sign', 'developer-id', self.app))
        for line in self.calls('codesign')[2:]:
            self.assertIn(f'--sign {"A" * 40} --options runtime --timestamp', line)
        self.assertNotRegex(self.log.read_text(), r'--deep|--options.*--sign -')

    def notarize(self, answer, code=0):
        self.stand_in(
            'xcrun',
            f"""case "$2" in submit) echo '{answer}'; exit {code} ;; log) echo 'Reason of Apple' ;; esac""",
        )
        self.stand_in('ditto')
        return self.mac('notarize', self.app)

    def test_notarization(self):
        self.passes(self.notarize('{"id":"1","status":"Accepted"}'))
        self.assertTrue(self.calls('xcrun stapler staple'))
        self.assertRegex(self.calls('xcrun notarytool submit')[0], '--wait --timeout 45m')
        for answer, code, reason in [
            ('{"id":"1","status":"Invalid"}', 0, 'Reason of Apple[^$]*Invalid'),
            ('{"id":"1","status":"In Progress"}', 1, 'In Progress'),
            ('not json', 1, 'no answer'),
        ]:
            with self.subTest(reason=reason):
                self.log.write_text('')
                self.refuses(self.notarize(answer, code), reason)
                self.assertFalse(self.calls('xcrun stapler'))

    def compare(self, plan, before, name, tag='v1.0.0'):
        """The stand-ins describe the app of the newest release."""
        archive = self.temp / 'previous.tar.gz'
        with tarfile.open(archive, 'w:gz') as packed:
            packed.add(self.app, 'IPTV.app')
        self.stand_in(
            'gh',
            f'''case "$1 $2" in
  "api --paginate") printf '%s\\n' v0.9.0 {tag} ;;
  "release view") [ "$3" != "{tag}" ] || echo "{name}" ;;
  "release download") cp "{archive}" "${{@: -1}}/{name}" ;;
esac''',
        )
        authority = (
            'Authority=Developer ID Application: Someone' if before > 1 else 'Signature=adhoc'
        )
        self.stand_in('codesign', f'echo "{authority}" >&2; exit {0 if before else 1}')
        self.stand_in('xcrun', f'exit {0 if before == 3 else 1}')
        return self.mac('compare', plan, 'aarch64')

    def test_a_signature_never_gets_weaker(self):
        plans = ['none', 'adhoc', 'developer-id', 'notarized']
        for before in range(4):
            for plan in range(1, 4):
                with self.subTest(before=plans[before], plan=plans[plan]):
                    archive = 'IPTV-1.0.0-macos-aarch64.app.tar.gz'
                    result = self.compare(plans[plan], before, archive)
                    if plan < before:
                        self.refuses(result, 'would be weaker')
                    else:
                        self.assertIn(f'signed as {plans[before]}', self.passes(result))
        result = self.compare('adhoc', 3, 'IPTV-1.0.0-linux-x86_64.AppImage')
        self.assertIn('No published release', self.passes(result))
        self.stand_in('gh', 'echo')
        result = self.mac('compare', 'adhoc', 'aarch64')
        self.assertIn('No published release', self.passes(result))

    def archive(self, change):
        path = self.temp / 'IPTV.app.tar.gz'
        with tarfile.open(path, 'w:gz') as packed:
            packed.add(self.app, 'IPTV.app')
            change(packed)
        folder = self.temp / 'unpacked'
        shutil.rmtree(folder, ignore_errors=True)
        folder.mkdir()
        code = (
            f"import {{ checkArchive }} from '{(ROOT / 'scripts/release-macos.mjs').as_uri()}';"
            f'checkArchive({json.dumps(str(path))}, {json.dumps(str(folder))});'
        )
        command = [NODE, '--input-type=module', '--eval', code]
        return subprocess.run(command, env=self.env, capture_output=True, text=True, timeout=60)

    def test_an_archive_that_soluxhub_refuses(self):
        # More than the few bytes above, which would unpack to over ten times the archive.
        (self.app / 'Contents/noise').write_bytes(os.urandom(200_000))

        def link(name, goal):
            entry = tarfile.TarInfo(name)
            entry.type, entry.linkname = tarfile.SYMTYPE, goal
            return entry

        self.passes(self.archive(lambda packed: packed.addfile(link('IPTV.app/a', 'Contents'))))
        for entry, reason in [
            (tarfile.TarInfo('README'), 'more than IPTV.app'),
            (tarfile.TarInfo('IPTV.app/._icon'), 'hidden ._ files'),
            (tarfile.TarInfo('IPTV.app/contents'), 'upper and lower case'),
            (link('IPTV.app/a', '/etc/hosts'), 'leaves the app'),
            (link('IPTV.app/a', '../other'), 'leaves the app'),
        ]:
            with self.subTest(reason=reason):
                self.refuses(
                    self.archive(lambda packed, entry=entry: packed.addfile(entry)), reason
                )
        (self.app / 'Contents/zeros').write_bytes(bytes(9_000_000))
        self.refuses(self.archive(lambda packed: None), 'too large')


@unittest.skipUnless(NODE and sys.platform != 'win32', 'Uses POSIX stand-ins')
class WindowsSigning(Case):
    AZURE: dict[str, str] = {  # noqa: RUF012
        'AZURE_SIGNING_ENDPOINT': 'https://example.invalid',
        'AZURE_SIGNING_ACCOUNT': 'account',
        'AZURE_SIGNING_PROFILE': 'profile',
    }

    def sign(self, body, **env):
        self.stand_in('signtool', body)
        given = self.AZURE | {'SIGNTOOL': str(self.bin / 'signtool')} | env
        return self.script('release-windows.mjs', 'sign', 'iptv.exe', **given)

    def test_azure_signs_with_a_timestamp(self):
        self.passes(self.sign('exit 0'))
        (call,) = self.calls('signtool')
        self.assertRegex(call, r'sign /v /fd SHA256 /tr http://\S+ /td SHA256 /dlib .* iptv\.exe$')
        metadata = json.loads((self.temp / 'artifact-signing.json').read_text())
        self.assertEqual(metadata['CodeSigningAccountName'], 'account')

    def test_a_short_failure_is_tried_again_and_a_refusal_stops(self):
        once = self.temp / 'once'
        self.passes(self.sign(f'[ -e "{once}" ] || {{ touch "{once}"; exit 1; }}'))
        self.assertEqual(len(self.calls('signtool')), 2)
        self.refuses(self.sign('exit 1'), 'Azure did not sign iptv.exe')
        self.refuses(self.sign('exit 0', AZURE_SIGNING_PROFILE=''), 'AZURE_SIGNING_PROFILE')


if __name__ == '__main__':
    unittest.main()
