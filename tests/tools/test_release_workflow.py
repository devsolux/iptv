"""Try the jobs "sign" and "publish" of release.yml with stand-ins and check its fixed rules."""

import json
import os
import re
import shutil
import subprocess
import sys
import textwrap
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from test_release import NODE, PACKAGES, ROOT, VERSION, Case

FOLDER = ROOT / '.github/workflows'
WORKFLOW = (FOLDER / 'release.yml').read_text()
TAG = f'v{VERSION}'
BUNDLE = {
    'mediaType': 'application/vnd.dev.sigstore.bundle.v0.3+json',
    'verificationMaterial': {'certificate': {'rawBytes': ''}, 'tlogEntries': [{}]},
}
# Stands in for gh and keeps the releases of the repository in a file.
GH = r'''
import json, os, re, subprocess, sys
from hashlib import sha256
from pathlib import Path

args = sys.argv[1:]
store = Path(os.environ['STORE'])
state = json.loads(store.read_text())
with Path(os.environ['LOG']).open('a') as log:
    log.write(f'gh {" ".join(args)}\n')

def option(name):
    return args[args.index(name) + 1] if name in args else ''

def answer(value):
    subprocess.run(['jq', '-r', option('--jq')], input=json.dumps(value), text=True, check=True)

def save():
    store.write_text(json.dumps(state))

if args[:2] == ['release', 'create']:
    files = [Path(name) for name in args[3:] if name.startswith('files/')]
    if state.get('upload') == 'fails':
        files = files[:3]
    release = {'id': 77, 'tag_name': args[2], 'draft': '--draft' in args, 'prerelease': False}
    release['notes'] = Path(option('--notes-file')).read_text()
    release['assets'] = [
        {
            'name': file.name,
            'size': file.stat().st_size,
            'digest': 'sha256:' + sha256(file.read_bytes()).hexdigest(),
        }
        for file in files
    ]
    if state.get('upload') == 'differs':
        release['assets'][0]['digest'] = 'sha256:0'
    if state.get('upload') == 'loses':
        release['assets'].pop()
    state['releases'].append(release)
    if state.get('meanwhile'):
        state['releases'].append({'id': 78, 'tag_name': state['meanwhile'], 'draft': False, 'prerelease': False})
    save()
    sys.exit(state.get('upload') == 'fails')
path = next(arg for arg in args if arg.startswith('repos/')).split('?')[0]
number = re.search(r'releases/(\d+)', path)
if '/commits/' in path:
    answer({'sha': state['commit']})
elif option('--method') == 'DELETE':
    state['releases'] = [r for r in state['releases'] if r['id'] != int(number[1])]
    save()
elif option('--method') == 'PATCH':
    release = next(r for r in state['releases'] if r['id'] == int(number[1]))
    release |= {'draft': False, 'latest': 'make_latest=true' in args, 'html_url': 'the release'}
    save()
    answer(release)
elif path.endswith('/assets'):
    answer(next(r for r in state['releases'] if r['id'] == int(number[1]))['assets'])
else:
    answer(state['releases'])
'''


def job(name):
    found = re.search(rf'^  {name}:\n(.*?)(?=^  \S|\Z)', WORKFLOW, re.M | re.S)
    assert found, name
    return found[1]


def commands(name, step):
    found = re.search(
        rf'- name: {step}\n.*?\n        run: \|\n(.*?)(?=^      \S|\Z)', job(name), re.M | re.S
    )
    assert found, step
    return textwrap.dedent(found[1])


@unittest.skipUnless(NODE and shutil.which('jq') and sys.platform != 'win32', 'Needs jq and POSIX')
class Inline(Case):
    """Runs the steps like GitHub does: bash --noprofile --norc -eo pipefail."""

    def setUp(self):
        super().setUp()
        self.files = self.temp / 'files'
        self.files.mkdir()
        for name in PACKAGES:
            (self.files / name).write_text(name)
        self.passes(self.script('release.mjs', 'checksums', self.files))
        self.stand_in('sleep')
        self.env |= {'GITHUB_SHA': 'c0ffee', 'GITHUB_REF_NAME': TAG}

    def step(self, name, step, **env):
        path = self.temp / 'step.sh'
        path.write_text(commands(name, step))
        return subprocess.run(
            ['bash', '--noprofile', '--norc', '-eo', 'pipefail', str(path)],
            cwd=self.temp,
            env=self.env | env,
            capture_output=True,
            text=True,
            timeout=60,
        )


class Sign(Inline):
    IDENTITY = f'https://github.com/devsolux/iptv/.github/workflows/release.yml@refs/tags/{TAG}'

    def sign(self, keyless='', bundle=None, **env):
        """`keyless` runs before the stand-in for cosign signs without a key."""
        (self.temp / 'bundle').write_text(json.dumps(bundle or BUNDLE))
        self.stand_in(
            'cosign',
            f'''case "$*" in
  *--key*) [ -n "$COSIGN_PRIVATE_KEY" ] && echo key > "${{@: -1}}.cosign.bundle" ;;
  sign-blob*) {keyless or ':'}
    cp "{self.temp}/bundle" "${{@: -1}}.sigstore.json" ;;
  verify-blob*) [ -e "${{@: -1}}.sigstore.json" ] ;;
esac''',
        )
        given = {
            'GITHUB_WORKFLOW_REF': f'devsolux/iptv/.github/workflows/release.yml@refs/tags/{TAG}',
            'COSIGN_PRIVATE_KEY': '',
            'COSIGN_PASSWORD': '',
        }
        return self.step('sign', 'Sign every file with Sigstore', **(given | env))

    def endings(self):
        return {path.suffix for path in self.files.iterdir() if path.suffix in ('.json', '.bundle')}

    def test_every_file_is_signed_and_checked_against_this_workflow(self):
        self.passes(self.sign())
        self.assertIn('proof=keyless', (self.temp / 'output').read_text())
        self.passes(self.script('release.mjs', 'files', self.files, '--signed'))
        verified = self.calls('cosign verify-blob')
        self.assertEqual(len(verified), len(PACKAGES) + 1)
        for line in verified:
            self.assertIn(f'--certificate-identity {self.IDENTITY} ', line)
            self.assertIn('--certificate-github-workflow-sha c0ffee ', line)

    def test_a_short_failure_of_sigstore_is_tried_four_times(self):
        count = self.temp / 'count'
        flaky = f'echo >> "{count}"; [ "$(wc -l < "{count}")" -gt 3 ] || exit 1'
        output = self.passes(self.sign(flaky))
        self.assertIn('attempt 3 of 4', output)
        self.assertEqual(self.calls('sleep'), ['sleep 15', 'sleep 60', 'sleep 135'])

    def test_the_original_repository_never_releases_without_sigstore(self):
        for key in ('', 'a private key'):
            with self.subTest(key=key):
                output = self.refuses(self.sign('exit 1', COSIGN_PRIVATE_KEY=key), 'SoluxHub')
                self.assertIn('::error::', output)
                self.assertEqual(self.endings(), set())

    def test_a_fork_uses_its_key_or_only_the_checksums(self):
        fork = {'GITHUB_REPOSITORY': 'someone/iptv'}
        output = self.passes(self.sign('exit 1', **fork))
        self.assertIn('::warning::Only SHA256SUMS', output)
        self.assertEqual(self.endings(), set())
        output = self.passes(self.sign('exit 1', COSIGN_PRIVATE_KEY='key', **fork))
        self.assertIn('::warning::Signed with COSIGN_PRIVATE_KEY', output)
        self.assertEqual(self.endings(), {'.bundle'})
        self.assertRegex((self.temp / 'output').read_text(), r'proof=none\nproof=key\n$')

    def test_a_bundle_that_soluxhub_cannot_read_is_refused(self):
        old = BUNDLE | {'mediaType': 'application/vnd.dev.sigstore.bundle+json;version=0.1'}
        large = BUNDLE | {'filler': 'x' * 65536}
        for bundle in (old, large, BUNDLE | {'verificationMaterial': {}}):
            self.refuses(self.sign(bundle=bundle), 'Sigstore did not sign')

    def test_changed_or_additional_files_are_not_signed(self):
        (self.files / PACKAGES[0]).write_text('changed')
        self.refuses(self.sign(), 'FAILED')
        (self.files / PACKAGES[0]).write_text(PACKAGES[0])
        (self.files / 'more').write_text('more')
        self.refuses(self.sign(), 'does not name exactly')
        self.assertFalse(self.calls('cosign'))


class Publish(Inline):
    OLD = {'id': 1, 'tag_name': 'v0.1.0', 'draft': False, 'prerelease': False}  # noqa: RUF012
    DRAFT = {'id': 2, 'tag_name': TAG, 'draft': True, 'prerelease': False, 'assets': []}  # noqa: RUF012

    def setUp(self):
        super().setUp()
        for name in [*PACKAGES, 'SHA256SUMS']:
            (self.files / f'{name}.sigstore.json').write_text(json.dumps(BUNDLE))
        notes = {'MACOS': 'adhoc', 'WINDOWS': 'none'}
        self.passes(self.script('release.mjs', 'notes', self.temp / 'notes', **notes))
        gh = self.bin / 'gh'
        gh.write_text(f'#!{sys.executable}\n{GH}')
        gh.chmod(0o755)

    def publish(self, *releases, **state):
        store = self.temp / 'releases'
        store.write_text(json.dumps({'commit': 'c0ffee', 'releases': list(releases)} | state))
        self.log.write_text('')
        result = self.step(
            'publish',
            'Publish the release in one step',
            STORE=str(store),
            GH_TOKEN='stand-in',
            PROOF='keyless',
            TAG=TAG,
            VERSION=VERSION,
        )
        self.releases = {entry['id']: entry for entry in json.loads(store.read_text())['releases']}
        return result

    def test_a_complete_release_is_published_as_the_latest(self):
        self.passes(self.publish(self.OLD, self.DRAFT))
        self.assertNotIn(2, self.releases)
        release = self.releases[77]
        self.assertFalse(release['draft'])
        self.assertTrue(release['latest'])
        self.assertEqual(len(release['assets']), 2 * (len(PACKAGES) + 1))
        self.assertIn('## Check a file', release['notes'])
        self.assertIn('--draft --verify-tag', self.calls('gh release create')[0])

    def test_the_first_release_is_published(self):
        self.passes(self.publish())
        self.assertEqual(set(self.releases), {77})
        self.assertTrue(self.releases[77]['latest'])

    def test_nothing_changes_when_this_or_a_higher_version_is_published(self):
        for tag, reason in [(TAG, 'already published'), ('v99.0.0', 'published and higher')]:
            with self.subTest(tag=tag):
                published = self.OLD | {'tag_name': tag}
                self.refuses(self.publish(published, self.DRAFT), f'::error::.*{reason}')
                self.assertEqual(set(self.releases), {1, 2})
                self.assertFalse(self.calls('gh release create'))

    def test_a_higher_version_in_the_meantime_keeps_the_draft(self):
        self.refuses(self.publish(self.OLD, meanwhile='v99.0.0'), '::error::v99.0.0')
        self.assertTrue(self.releases[77]['draft'])
        self.assertFalse(any('DELETE' in call or 'PATCH' in call for call in self.calls()))

    def test_a_failed_or_different_upload_stays_a_draft(self):
        for upload, reason in [
            ('fails', 'The upload failed'),
            ('differs', 'differ from the signed'),
            ('loses', 'differ from the signed'),
        ]:
            with self.subTest(upload=upload):
                self.refuses(self.publish(upload=upload), f'::error::.*{reason}')
                self.assertTrue(self.releases[77]['draft'])

    def test_a_moved_tag_or_changed_file_stops(self):
        self.refuses(self.publish(commit='other'), '::error::.*was moved')
        (self.files / PACKAGES[0]).write_text('changed')
        self.refuses(self.publish(), 'FAILED')
        self.assertEqual(self.releases, {})


class Rules(unittest.TestCase):
    def test_a_manual_start_never_publishes(self):
        condition = re.search(r'^    if: (.*)$', job('publish'), re.M)
        assert condition
        parts = condition[1].split(' && ')
        self.assertEqual(
            parts, ["github.event_name == 'push'", "startsWith(github.ref, 'refs/tags/v')"]
        )
        for name in re.findall(r'^  ([\w-]+):$', WORKFLOW.split('\njobs:\n')[1], re.M):
            if name != 'publish':
                self.assertNotIn('contents: write', job(name))
                self.assertNotRegex(job(name), r'gh release (create|upload|edit|delete)')

    def test_only_tags_and_a_manual_start_are_triggers(self):
        self.assertEqual(os.listdir(FOLDER), ['release.yml'])  # noqa: PTH208
        found = re.search(r'^on:\n(.*?)^\S', WORKFLOW, re.M | re.S)
        assert found
        self.assertEqual(found[1].strip(), "push:\n    tags: ['v*']\n  workflow_dispatch:")

    def test_every_action_is_pinned_and_every_runner_has_a_fixed_name(self):
        for line in re.findall(r'uses: (.*)', WORKFLOW):
            self.assertRegex(line, r'^[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$')
        runners = set(re.findall(r'(?:runs-on|runner): ([\w.-]+)$', WORKFLOW, re.M))
        self.assertEqual(
            runners,
            {
                'ubuntu-24.04',
                'ubuntu-24.04-arm',
                'macos-26',
                'macos-26-intel',
                'windows-2025',
                'windows-11-arm',
            },
        )

    def test_every_job_ends_and_every_upload_is_strict(self):
        jobs = re.findall(r'^  ([\w-]+):$', WORKFLOW.split('\njobs:\n')[1], re.M)
        self.assertEqual(
            jobs,
            [
                'prepare',
                'build',
                'start-linux',
                'install-windows-arm64',
                'collect',
                'sign',
                'publish',
            ],
        )
        for name in jobs:
            self.assertIn('\n    timeout-minutes: ', job(name))
        uploads = re.findall(r'actions/upload-artifact@.*?retention-days: \d+', WORKFLOW, re.S)
        self.assertEqual(len(uploads), WORKFLOW.count('actions/upload-artifact@'))
        for upload in uploads:
            self.assertIn('if-no-files-found: error', upload)
        checkouts = WORKFLOW.count('actions/checkout@')
        self.assertEqual(WORKFLOW.count('persist-credentials: false'), checkouts)

    def test_the_last_jobs_run_no_code_from_the_repository(self):
        for name in ('sign', 'publish'):
            self.assertNotRegex(job(name), r'actions/checkout|scripts/|npm |node |cargo ')
        for name in ('collect', 'sign', 'publish'):
            self.assertNotIn('actions/cache', job(name))

    def test_no_expression_reaches_a_script(self):
        scripts = re.findall(r'^ +run: \|\n((?: {10}.*\n|\n)+)', WORKFLOW, re.M)
        scripts += re.findall(r'^ +run: ([^|\n].*)$', WORKFLOW, re.M)
        self.assertGreater(len(scripts), 10)
        for script in scripts:
            self.assertNotIn('${{', script)


if __name__ == '__main__':
    unittest.main()
