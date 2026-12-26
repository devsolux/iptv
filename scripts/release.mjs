/** The steps of a release that are the same on every system. See docs/RELEASING.md. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { root, run, verifyVersions, versionCopies } from './project.mjs';

export const APP = 'IPTV';
const REPOSITORY = process.env.GITHUB_REPOSITORY || 'devsolux/iptv';
/** A complete release has these files for every target and no others. */
const TARGETS = {
  'linux-x86_64': ['.AppImage'],
  'linux-aarch64': ['.AppImage'],
  'macos-aarch64': ['.app.tar.gz', '.dmg'],
  'macos-x86_64': ['.app.tar.gz', '.dmg'],
  'windows-x64': ['.exe'],
  'windows-arm64': ['.exe'],
};
const CHECKSUMS = 'SHA256SUMS';
const STABLE = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

const text = (file) => readFileSync(join(root, file), 'utf8');
export const version = JSON.parse(text('package.json')).version;
export const fail = (message) => {
  throw new Error(message);
};
/** An annotation on GitHub, a plain line anywhere else. */
export const say = (kind, message) =>
  console.log(process.env.GITHUB_ACTIONS ? `::${kind}::${message}` : `${kind}: ${message}`);
/** Services sometimes answer with an error. The pause grows with every attempt. */
export async function retry(times, action) {
  const pause = Number(process.env.RETRY_SECONDS ?? 10) * 1000;
  for (let attempt = 1; ; attempt += 1) {
    try {
      return action();
    } catch (error) {
      if (attempt === times) throw error;
      say('warning', `${error.message.split('\n')[0]} (attempt ${attempt} of ${times})`);
      await sleep(attempt * pause);
    }
  }
}
const read = (program, args) =>
  execFileSync(program, args, { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }).trim();
const append = (name, value) => {
  if (process.env[name]) appendFileSync(process.env[name], `${value}\n`);
};

const numbers = (tag) => STABLE.exec(tag)?.slice(1).map(Number);
export function higher(left, right) {
  const [a, b] = [numbers(left), numbers(right)];
  const at = a.findIndex((value, index) => value !== b[index]);
  return at >= 0 && a[at] > b[at];
}

/** The text below the heading of a version, without the heading. */
function changes(name) {
  if (!existsSync(join(root, 'CHANGELOG.md'))) return '';
  const lines = text('CHANGELOG.md').split('\n');
  const start = lines.findIndex((line) => line.startsWith(`## [${name}]`));
  if (start < 0) return '';
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^(## |\[[^\]]+\]: )/.test(line));
  return (end < 0 ? rest : rest.slice(0, end)).join('\n').trim();
}

/** Stops a bad release before anything is built. A dry run has no tag, so only the version counts. */
function prepare() {
  verifyVersions();
  const tag = process.env.GITHUB_REF_NAME ?? '';
  const release = process.env.GITHUB_EVENT_NAME === 'push';
  const problems = [];
  if (!STABLE.test(tag)) problems.push(`${tag} is not a tag like v1.2.3`);
  else if (tag !== `v${version}`) problems.push(`The tag ${tag} does not match version ${version}`);
  const branch = `origin/${process.env.DEFAULT_BRANCH}`;
  try {
    read('git', ['merge-base', '--is-ancestor', process.env.GITHUB_SHA ?? '', branch]);
  } catch {
    problems.push(`The commit is not on ${branch}`);
  }
  try {
    const newer = published().filter((name) => !higher(`v${version}`, name));
    if (newer.length) problems.push(`Already published: ${newer.join(', ')}`);
  } catch (error) {
    problems.push(`The published releases cannot be read: ${error.message}`);
  }
  if (!changes(version)) problems.push(`CHANGELOG.md has no section for ${version}`);
  for (const problem of problems) say(release ? 'error' : 'notice', problem);
  if (release && problems.length) fail('This release stops before anything is built');
  append('GITHUB_OUTPUT', `version=${version}`);
  append('GITHUB_STEP_SUMMARY', `## ${APP} ${version}\n\n${release ? 'Release' : 'Dry run'}\n`);
  console.log(`${APP} ${version}: ${release ? 'release' : 'dry run'}`);
}

/** The tags of all published stable releases, the newest version first. */
export function published() {
  const stable = '.[] | select((.draft or .prerelease) | not) | .tag_name';
  const list = read('gh', ['api', '--paginate', `repos/${REPOSITORY}/releases`, '--jq', stable]);
  return list
    .split('\n')
    .filter((tag) => STABLE.test(tag))
    .sort((a, b) => (higher(a, b) ? -1 : 1));
}

/** Decides once how each system is signed. It sees only whether a value is set (HAS_…=1). */
function plan() {
  const missing = (names) => names.filter((name) => process.env[`HAS_${name}`] !== '1');
  const whole = (names) => {
    const absent = missing(names);
    if (absent.length && absent.length < names.length)
      fail(`Set all of ${names.join(', ')} or none. Missing: ${absent.join(', ')}`);
    return !absent.length;
  };
  const certificate = whole(['APPLE_CERTIFICATE', 'APPLE_CERTIFICATE_PASSWORD']);
  const login = whole(['APPLE_ID', 'APPLE_PASSWORD', 'APPLE_TEAM_ID']);
  const key = whole(['APPLE_API_KEY', 'APPLE_API_ISSUER', 'APPLE_API_PRIVATE_KEY']);
  const notary = certificate ? (login ? 'apple-id' : key ? 'api-key' : 'none') : 'none';
  const macos = certificate ? (notary === 'none' ? 'developer-id' : 'notarized') : 'adhoc';
  if (macos === 'developer-id')
    say('warning', 'The Mac app is not notarized: neither the Apple ID nor an API key is set');
  if (macos === 'adhoc') {
    const unused = login || key ? '. Apple notarizes only apps signed with this certificate' : '';
    say('warning', `The Mac app has only an ad-hoc signature: no APPLE_CERTIFICATE${unused}`);
  }
  const azure = missing([
    'AZURE_TENANT_ID',
    'AZURE_CLIENT_ID',
    'AZURE_CLIENT_SECRET',
    'AZURE_SIGNING_ENDPOINT',
    'AZURE_SIGNING_ACCOUNT',
    'AZURE_SIGNING_PROFILE',
  ]);
  const windows = azure.length ? 'none' : 'azure';
  if (azure.length)
    say('notice', `Windows gets no Authenticode signature. Missing: ${azure.join(', ')}`);
  append('GITHUB_OUTPUT', `macos=${macos}\nnotary=${notary}\nwindows=${windows}`);
  append(
    'GITHUB_STEP_SUMMARY',
    [
      '| System | Signature |',
      '| --- | --- |',
      `| macOS | ${SIGNED.macos[macos]} |`,
      `| Windows | ${SIGNED.windows[windows]} |`,
      '| Every file | Sigstore, without a key |',
      '',
    ].join('\n'),
  );
  console.log(`macos=${macos} notary=${notary} windows=${windows}`);
}
const SIGNED = {
  macos: {
    notarized: 'Developer ID, notarized by Apple',
    'developer-id': 'Developer ID, not notarized',
    adhoc: 'ad-hoc, without a name and not notarized',
  },
  windows: {
    azure: 'Authenticode through Azure Artifact Signing',
    none: 'no Authenticode signature',
  },
};

export const fileName = (target, ending) => `${APP}-${version}-${target}${ending}`;
const packages = (targets) =>
  targets.flatMap((target) => TARGETS[target].map((ending) => fileName(target, ending))).sort();

/**
 * Compares a folder with the files a release must have: all targets, or only the ones named. With
 * --signed the list of checksums and the signatures have to be there as well.
 */
function files(folder, ...options) {
  const signed = options.includes('--signed');
  const targets = options.filter((option) => option !== '--signed');
  for (const target of targets)
    if (!Object.hasOwn(TARGETS, target)) fail(`Unknown target ${target}`);
  const expected = packages(targets.length ? targets : Object.keys(TARGETS));
  if (signed) {
    expected.push(CHECKSUMS);
    expected.push(...expected.map((name) => `${name}.sigstore.json`));
  }
  const found = readdirSync(folder);
  const missing = expected.filter((name) => !found.includes(name));
  const foreign = found.filter((name) => !expected.includes(name));
  if (missing.length) fail(`Missing: ${missing.join(', ')}`);
  if (foreign.length) fail(`Not part of a release: ${foreign.join(', ')}`);
  for (const name of found) {
    const entry = lstatSync(join(folder, name));
    if (!entry.isFile() || !entry.size) fail(`Not a file with content: ${name}`);
  }
  if (signed && readFileSync(join(folder, CHECKSUMS), 'utf8') !== sums(folder))
    fail(`${CHECKSUMS} does not match the files`);
  console.log(`${found.length} files are complete`);
}

const sums = (folder) =>
  packages(Object.keys(TARGETS))
    .map((name) => {
      const hash = createHash('sha256').update(readFileSync(join(folder, name)));
      return `${hash.digest('hex')}  ${name}\n`;
    })
    .join('');

/** Writes the list with the checksums of a complete folder, in the format of sha256sum. */
function checksums(folder) {
  files(folder);
  writeFileSync(join(folder, CHECKSUMS), sums(folder));
}

/**
 * Writes the text of the release. How to check a file depends on the signature that is made later,
 * so there is one text for each way, and "publish" adds the right one.
 */
function notes(folder) {
  const { MACOS, WINDOWS } = process.env;
  if (!SIGNED.macos[MACOS] || !SIGNED.windows[WINDOWS]) fail('MACOS and WINDOWS name the plan');
  const parts = [
    changes(version) || changes('Unreleased') || 'No changes are listed.',
    '## Update',
    `Download the file for your computer below and install it over the old version. ${APP} does not look for updates itself. If you have SoluxHub, the launcher from DevSolux, it installs and updates ${APP} for you.`,
    `The version numbers of ${APP} started again at 1.0.0. If you have a copy from before that, remove it once, because its number can be higher:`,
    [
      '- **macOS:** move it to the Trash.',
      '- **Windows:** uninstall it, also one from an `.msi`, which the new installer cannot remove. Do not tick **Delete the application data**.',
      '- **Linux:** delete the old `.AppImage`, or uninstall the `.deb` or `.rpm`.',
    ].join('\n'),
    'Your sources, favorites and settings stay.',
    '## Files',
    [
      '| System | File | Signature |',
      '| --- | --- | --- |',
      `| macOS 13.3 or newer | \`.dmg\` for Apple silicon (\`aarch64\`) or Intel (\`x86_64\`) | ${SIGNED.macos[MACOS]} |`,
      `| Windows 10 or newer | \`.exe\` for Intel and AMD (\`x64\`) or Arm (\`arm64\`) | ${SIGNED.windows[WINDOWS]} |`,
      '| Linux with glibc 2.39 or newer | `.AppImage` for `x86_64` or `aarch64` | Sigstore only |',
      '| SoluxHub on macOS | `.app.tar.gz` | the same app as in the `.dmg` |',
    ].join('\n'),
    'On Linux, allow the file to run first: `chmod +x IPTV-*.AppImage`.',
  ];
  if (MACOS !== 'notarized')
    parts.push(
      '### First start on macOS',
      `Apple has not checked this version, so macOS blocks a downloaded copy. Check the file as described below, move ${APP} to the Applications folder and run this once in Terminal:`,
      '```sh\nxattr -cr /Applications/IPTV.app\n```',
    );
  if (WINDOWS === 'none')
    parts.push(
      '### First start on Windows',
      'The installer has no Authenticode signature, so SmartScreen asks first. Check the file as described below, then choose **More info** and **Run anyway**.',
    );
  const example = fileName('linux-x86_64', '.AppImage');
  const check = '## Check a file';
  const list = `\`${CHECKSUMS}\` lists the SHA-256 value of every file.`;
  const identity = `https://github.com/${REPOSITORY}/.github/workflows/release.yml@refs/tags/v${version}`;
  const proofs = {
    keyless: `Every file has a Sigstore bundle, \`<file>.sigstore.json\`. It proves that the release workflow of this repository made the file for this tag. With [cosign](https://docs.sigstore.dev/cosign/system_config/installation/) 3:\n\n\`\`\`sh\ncosign verify-blob --bundle ${example}.sigstore.json \\\n  --certificate-identity ${identity} \\\n  --certificate-oidc-issuer https://token.actions.githubusercontent.com \\\n  ${example}\n\`\`\`\n\n${list}`,
    key: `Every file has a signature made with the private key of this repository, \`<file>.cosign.bundle\`. SoluxHub does not accept it. Ask the owner for the public key, then run \`cosign verify-blob --key cosign.pub --insecure-ignore-tlog --bundle ${example}.cosign.bundle ${example}\`. ${list}`,
    none: `These files have no Sigstore signature, and SoluxHub does not accept them. ${list}`,
  };
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'notes.md'), `${parts.join('\n\n')}\n`);
  for (const [name, proof] of Object.entries(proofs))
    writeFileSync(join(folder, `proof-${name}.md`), `\n${check}\n\n${proof}\n`);
}

/** Git keeps the result of the last full check inside its own folder, so nobody commits it. */
const record = () => resolve(root, read('git', ['rev-parse', '--git-path', 'release-check']));
const head = () => read('git', ['rev-parse', 'HEAD']);
function clean() {
  const changed = read('git', ['status', '--porcelain']);
  if (changed) fail(`Commit or remove these files first:\n${changed}`);
}

/** The quick part of "make release-check". It comes first, because the rest takes long. */
function ready() {
  rmSync(record(), { force: true });
  clean();
  verifyVersions();
  if (!STABLE.test(`v${version}`)) fail(`${version} is not a version like 1.2.3`);
  if (!changes(version)) fail(`CHANGELOG.md has no section for ${version}`);
  // GitHub ignores the tag of a commit with one of these marks as well.
  const skip = /\[(skip ci|ci skip|no ci|skip actions|actions skip)\]|^skip-checks: *true/im;
  if (skip.test(read('git', ['log', '-1', '--format=%B'])))
    fail('The commit message tells GitHub to start nothing');
  const tags = read('git', ['ls-remote', '--tags', '--refs', 'origin'])
    .split('\n')
    .map((line) => line.split('refs/tags/')[1] ?? '')
    .filter((tag) => STABLE.test(tag) && !higher(`v${version}`, tag));
  if (tags.length)
    fail(`Use a higher version than ${version}. These tags exist: ${tags.join(', ')}`);
  writeFileSync(record(), `started ${head()}\n`);
  console.log(`${APP} ${version} is ready for the full check`);
}

/** Remembers that every check passed for this commit and nothing changed meanwhile. */
function passed() {
  clean();
  verifyVersions();
  const file = record();
  if (!existsSync(file) || readFileSync(file, 'utf8') !== `started ${head()}\n`)
    fail('The commit changed during the check. Run make release-check again');
  writeFileSync(file, `passed ${head()}\n`);
  console.log(`make release-check passed for ${head()}`);
}

/** Creates the tag, but pushes nothing. */
function tag() {
  clean();
  const file = record();
  if (!existsSync(file) || readFileSync(file, 'utf8') !== `passed ${head()}\n`)
    fail('make release-check did not pass for this commit');
  const branch = read('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch !== 'main') fail(`A release starts from main, not from ${branch}`);
  run('git', ['tag', '--no-sign', `v${version}`]);
  console.log(
    `Created v${version}. Push the branch, then only this tag:\n  git push origin main\n  git push origin v${version}`,
  );
}

/** Sets the version in every file. The lockfiles are written by the tools that own them. */
function setVersion(next = '') {
  if (!STABLE.test(`v${next}`)) fail('Use: node scripts/release.mjs set-version 1.2.3');
  verifyVersions();
  for (const [file, pattern] of versionCopies) {
    const content = text(file);
    const changed = content.replace(pattern, (line) => line.replace(version, next));
    writeFileSync(join(root, file), changed);
  }
  // Android accepts only a higher number, so this one counts on its own and never goes back.
  const config = 'src-tauri/tauri.conf.json';
  const raise = (_, name, code) => `${name}${Number(code) + 1}`;
  writeFileSync(join(root, config), text(config).replace(/("versionCode": )(\d+)/, raise));
  run('npm', ['version', next, '--no-git-tag-version', '--allow-same-version', '--ignore-scripts']);
  run('cargo', ['update', '--manifest-path', 'src-tauri/Cargo.toml', '--workspace', '--offline']);
  run('uv', ['lock']);
  run(process.execPath, ['scripts/project.mjs', 'verify']);
  console.log(`Version ${next} is set. Now describe it in CHANGELOG.md.`);
}

const COMMANDS = {
  prepare,
  plan,
  files,
  checksums,
  notes,
  ready,
  passed,
  tag,
  'set-version': setVersion,
};
/** Runs the command a script was started with. Other scripts only import from this file. */
export async function main(url, commands) {
  const started = process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]);
  if (started !== realpathSync(fileURLToPath(url))) return;
  const [name, ...values] = process.argv.slice(2);
  try {
    if (!Object.hasOwn(commands, name ?? ''))
      fail(`Use one of: ${Object.keys(commands).join(', ')}`);
    await commands[name](...values);
  } catch (error) {
    say('error', error.message);
    process.exitCode = 1;
  }
}
await main(import.meta.url, COMMANDS);
