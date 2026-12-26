/** Signs, notarizes, packs and checks the Mac app of a release. See docs/RELEASING.md. */
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  closeSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  readSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { APP, fail, fileName, main, published, retry, say, version } from './release.mjs';
import { startAndQuit } from './release-start.mjs';

const BUNDLE_ID = 'com.devsolux.iptv';
/** SoluxHub refuses every other team. It is public in every signed app. */
const TEAM = 'BJN7MCFNM8';
const MACHINES = { aarch64: 'arm64', x86_64: 'x86_64' };
const STRENGTH = { none: 0, adhoc: 1, 'developer-id': 2, notarized: 3 };

const temporary = process.env.RUNNER_TEMP || tmpdir();
/** Everything secret is in this folder, and "cleanup" removes it. */
const SAFE = join(temporary, 'iptv-signing');
const KEYCHAIN = join(SAFE, 'signing.keychain-db');
const PROFILE = 'iptv-release';

const run = (program, args, options = {}) =>
  execFileSync(program, args, { stdio: 'inherit', ...options });
const read = (program, args, options = {}) =>
  execFileSync(program, args, { encoding: 'utf8', maxBuffer: 1e8, ...options });
/** Tools such as codesign write their answer to the error output. */
function answer(program, args) {
  const result = spawnSync(program, args, { encoding: 'utf8', maxBuffer: 1e8 });
  return { ok: result.status === 0, text: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}
/** security reads the command from its input, so no password is visible in the list of processes. */
function security(...words) {
  const line = words.map((word) => `"${word.replace(/["\\]/g, '\\$&')}"`).join(' ');
  const result = spawnSync('security', ['-i'], { input: `${line}\n`, encoding: 'utf8' });
  if (result.status !== 0) fail(`security: ${(result.stderr || 'failed').trim()}`);
}
const keychains = () =>
  read('security', ['list-keychains', '-d', 'user'])
    .split('\n')
    .map((line) => line.trim().replace(/^"|"$/g, ''))
    .filter(Boolean);
const identity = () => readFileSync(join(SAFE, 'identity'), 'utf8');

/** Puts the certificate into its own keychain. Only for GitHub's computers, never for a Mac in use. */
function certificate() {
  if (process.env.GITHUB_ACTIONS !== 'true') fail('Certificates are imported only on GitHub');
  const { APPLE_CERTIFICATE = '', APPLE_CERTIFICATE_PASSWORD = '' } = process.env;
  mkdirSync(SAFE, { mode: 0o700 });
  const file = join(SAFE, 'certificate.p12');
  writeFileSync(file, Buffer.from(APPLE_CERTIFICATE, 'base64'), { mode: 0o600 });
  const password = randomBytes(32).toString('hex');
  try {
    security('create-keychain', '-p', password, KEYCHAIN);
    security('set-keychain-settings', KEYCHAIN);
    security('unlock-keychain', '-p', password, KEYCHAIN);
    const opened = ['-f', 'pkcs12', '-P', APPLE_CERTIFICATE_PASSWORD, '-T', '/usr/bin/codesign'];
    security('import', file, '-k', KEYCHAIN, ...opened);
    const tools = ['-S', 'apple-tool:,apple:,codesign:', '-s', '-k', password];
    security('set-key-partition-list', ...tools, KEYCHAIN);
  } finally {
    rmSync(file, { force: true });
  }
  // codesign finds the certificates of the chain only through this list.
  const before = keychains();
  writeFileSync(join(SAFE, 'keychains'), JSON.stringify(before));
  run('security', ['list-keychains', '-d', 'user', '-s', KEYCHAIN, ...before]);
  const valid = read('security', ['find-identity', '-v', '-p', 'codesigning', KEYCHAIN]);
  const pattern = /^ *\d+\) ([0-9A-F]{40}) "Developer ID Application: .+ \(([A-Z0-9]{10})\)"$/gm;
  const found = [...valid.matchAll(pattern)];
  if (found.length !== 1)
    fail(
      `APPLE_CERTIFICATE needs one valid Developer ID Application identity, not ${found.length}`,
    );
  const [, hash, team] = found[0];
  if (team !== TEAM) fail(`APPLE_CERTIFICATE belongs to another team than ${TEAM}`);
  writeFileSync(join(SAFE, 'identity'), hash);
  console.log(`Certificate ${hash} is ready`);
}

/**
 * Stores the login for Apple's notary service in the same keychain and checks it. notarytool asks
 * for the password when it is not an argument, and expect answers from the environment. The terminal
 * never echoes, because the answer can arrive before notarytool turns the echo off.
 */
function login(kind) {
  const store = ['notarytool', 'store-credentials', PROFILE, '--keychain', KEYCHAIN];
  if (kind === 'api-key') {
    const { APPLE_API_KEY = '', APPLE_API_ISSUER = '', APPLE_API_PRIVATE_KEY = '' } = process.env;
    const file = join(SAFE, 'notary.p8');
    writeFileSync(file, `${APPLE_API_PRIVATE_KEY.trim()}\n`, { mode: 0o600 });
    const key = ['--key', file, '--key-id', APPLE_API_KEY, '--issuer', APPLE_API_ISSUER];
    run('xcrun', [...store, ...key]);
    return;
  }
  if (kind !== 'apple-id') fail(`Unknown login ${kind}`);
  if (process.env.APPLE_TEAM_ID !== TEAM) fail(`APPLE_TEAM_ID is not ${TEAM}`);
  const words = store.map((word) => `{${word}}`).join(' ');
  const script = `
    set timeout 120
    set stty_init -echo
    spawn -noecho xcrun ${words} --apple-id $env(APPLE_ID) --team-id $env(APPLE_TEAM_ID)
    expect {
      -nocase "password" { send -- "$env(APPLE_PASSWORD)\\r" }
      timeout { exit 1 }
      eof { exit 1 }
    }
    expect { eof {} timeout { exit 1 } }
    exit [lindex [wait] 3]`;
  run('expect', ['-c', script]);
}

function* walk(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    yield path;
    if (entry.isDirectory()) yield* walk(path);
  }
}
const MACH_O = new Set([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe, 0xbebafeca]);
function isProgram(path) {
  const entry = lstatSync(path);
  if (!entry.isFile() || entry.size < 4) return false;
  const start = Buffer.alloc(4);
  const file = openSync(path, 'r');
  readSync(file, start, 0, 4, 0);
  closeSync(file);
  return MACH_O.has(start.readUInt32BE());
}
const programs = (app) => [...walk(app)].filter(isProgram);
const value = (app, key) =>
  read('plutil', ['-extract', key, 'raw', join(app, 'Contents/Info.plist')]).trim();

/** From the inside out: every other program first, each with its own identifier, then the app. */
async function sign(plan, app) {
  const named = plan !== 'adhoc';
  const how = named ? [identity(), '--options', 'runtime', '--timestamp'] : ['-'];
  const codesign = (path, name) =>
    // Apple's time server does not always answer.
    retry(named ? 3 : 1, () =>
      run('codesign', ['--force', '--identifier', name, '--sign', ...how, path]),
    );
  const start = join(app, 'Contents/MacOS', value(app, 'CFBundleExecutable'));
  const inner = programs(app).filter((path) => path !== start);
  for (const path of inner.sort((a, b) => b.split('/').length - a.split('/').length))
    await codesign(path, `${BUNDLE_ID}.${basename(path)}`);
  await codesign(app, BUNDLE_ID);
}

/** Sends the app or the disk image to Apple, waits and attaches the ticket. */
async function notarize(path) {
  const folder = mkdtempSync(join(temporary, 'iptv-notary-'));
  const access = ['--keychain-profile', PROFILE, '--keychain', KEYCHAIN];
  try {
    let upload = path;
    if (path.endsWith('.app')) {
      upload = join(folder, `${APP}.zip`);
      run('ditto', ['-c', '-k', '--keepParent', path, upload]);
    }
    const wait = ['--wait', '--timeout', '45m', '--output-format', 'json'];
    const sent = spawnSync('xcrun', ['notarytool', 'submit', upload, ...access, ...wait], {
      encoding: 'utf8',
    });
    let result = {};
    try {
      result = JSON.parse(sent.stdout);
    } catch {
      console.log(sent.stderr);
    }
    if (result.status !== 'Accepted') {
      if (result.id) console.log(answer('xcrun', ['notarytool', 'log', result.id, ...access]).text);
      fail(`Apple did not accept ${basename(path)}: ${result.status ?? 'no answer'}`);
    }
    // The ticket sometimes needs a moment until Apple hands it out.
    await retry(5, () => run('xcrun', ['stapler', 'staple', path]));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Packs both files from the same finished app. */
async function pack(plan, app, arch, folder) {
  mkdirSync(folder, { recursive: true });
  const archive = join(folder, fileName(`macos-${arch}`, '.app.tar.gz'));
  const image = join(folder, fileName(`macos-${arch}`, '.dmg'));
  // Without this value macOS adds hidden ._ files, which SoluxHub refuses.
  const env = { ...process.env, COPYFILE_DISABLE: '1' };
  run('tar', ['-czf', archive, '-C', dirname(resolve(app)), basename(app)], { env });
  const content = mkdtempSync(join(temporary, 'iptv-image-'));
  try {
    run('ditto', [app, join(content, basename(app))]);
    symlinkSync('/Applications', join(content, 'Applications'));
    const how = ['-volname', APP, '-srcfolder', content, '-fs', 'HFS+', '-format', 'UDZO', '-ov'];
    // hdiutil sometimes reports a busy volume on GitHub's computers.
    await retry(4, () => run('hdiutil', ['create', ...how, image]));
  } finally {
    rmSync(content, { recursive: true, force: true });
  }
  // An image with an ad-hoc signature is reported as damaged, one without any is not.
  if (plan !== 'adhoc')
    await retry(3, () => run('codesign', ['--sign', identity(), '--timestamp', image]));
}

/** What SoluxHub refuses in an archive: other entries, links to the outside and too much content. */
export function checkArchive(archive, folder) {
  const list = read('tar', ['-tzf', archive]).split('\n').filter(Boolean);
  const names = list.map((name) => name.replace(/\/$/, ''));
  const outside = names.filter((name) => name.split('/')[0] !== `${APP}.app`);
  if (outside.length) fail(`The archive contains more than ${APP}.app: ${outside[0]}`);
  if (names.some((name) => name.split('/').some((part) => part.startsWith('._'))))
    fail('The archive contains hidden ._ files');
  if (new Set(names.map((name) => name.toLowerCase())).size !== names.length)
    fail('Two names in the archive differ only in upper and lower case');
  if (names.length > 100_000) fail('The archive has more than 100,000 entries');
  run('tar', ['-xzf', archive, '-C', folder]);
  const app = join(folder, `${APP}.app`);
  let size = 0;
  for (const path of walk(app)) {
    const entry = lstatSync(path);
    if (entry.isSymbolicLink()) {
      const goal = readlinkSync(path);
      const inside = relative(app, resolve(dirname(path), goal));
      if (isAbsolute(goal) || inside.startsWith('..')) fail(`A link leaves the app: ${path}`);
    } else if (entry.isFile()) size += entry.size;
    else if (!entry.isDirectory()) fail(`Neither a file, a folder nor a link: ${path}`);
  }
  if (size > 2_000_000_000 || size > 10 * statSync(archive).size)
    fail('The unpacked app is too large for SoluxHub');
  return app;
}

function checkApp(plan, app, arch) {
  const system = value(app, 'LSMinimumSystemVersion');
  if (value(app, 'CFBundleIdentifier') !== BUNDLE_ID) fail(`The bundle ID is not ${BUNDLE_ID}`);
  if (value(app, 'CFBundleShortVersionString') !== version) fail(`The app is not ${version}`);
  if (Number.parseFloat(system) > 14.4) fail(`The app needs macOS ${system}`);
  const all = programs(app);
  if (!all.length) fail('The app contains no program');
  for (const path of all) {
    const found = read('lipo', ['-archs', path]).trim();
    if (found !== MACHINES[arch]) fail(`${relative(app, path)} is built for ${found}`);
  }
  run('codesign', ['--verify', '--deep', '--strict', app]);
  checkSignature(plan, app);
  if (!answer('codesign', ['-dv', app]).text.includes(`Identifier=${BUNDLE_ID}\n`))
    fail('The signature names another identifier');
}

/** Compares the finished file with the plan, not with the exit code of the build. */
function checkSignature(plan, path) {
  const found = strength(path);
  if (found !== plan) fail(`${basename(path)} is signed as ${found}, planned was ${plan}`);
  if (plan === 'adhoc') return;
  const { text } = answer('codesign', ['-dvvv', path]);
  if (!text.includes(`TeamIdentifier=${TEAM}\n`)) fail(`${basename(path)} is not from ${TEAM}`);
  if (!/^Timestamp=/m.test(text)) fail(`${basename(path)} has no timestamp`);
  if (path.endsWith('.app') && !/flags=0x[0-9a-f]+\([^)]*runtime/.test(text))
    fail(`${basename(path)} has no hardened runtime`);
  if (plan !== 'notarized') return;
  const kind = path.endsWith('.app')
    ? ['--type', 'execute']
    : ['--type', 'open', '--context', 'context:primary-signature'];
  run('spctl', ['--assess', '--verbose=2', ...kind, path]);
}

function strength(path) {
  const { ok, text } = answer('codesign', ['-dvvv', path]);
  if (!ok) return 'none';
  if (!text.includes('Authority=Developer ID Application: ')) return 'adhoc';
  return answer('xcrun', ['stapler', 'validate', path]).ok ? 'notarized' : 'developer-id';
}

/** Checks the files people get: the unpacked archive and the app in the disk image. */
async function check(plan, arch, folder) {
  const image = join(folder, fileName(`macos-${arch}`, '.dmg'));
  const work = mkdtempSync(join(temporary, 'iptv-check-'));
  const mount = join(work, 'image');
  try {
    const app = checkArchive(join(folder, fileName(`macos-${arch}`, '.app.tar.gz')), work);
    checkApp(plan, app, arch);
    run('hdiutil', ['verify', '-quiet', image]);
    if (plan !== 'adhoc') checkSignature(plan, image);
    mkdirSync(mount);
    run('hdiutil', ['attach', '-quiet', '-readonly', '-nobrowse', '-mountpoint', mount, image]);
    try {
      run('diff', ['-r', app, join(mount, `${APP}.app`)]);
    } finally {
      await retry(5, () => run('hdiutil', ['detach', '-quiet', mount]));
    }
    if (MACHINES[arch] === (process.arch === 'arm64' ? 'arm64' : 'x86_64')) await start(app, work);
    else say('warning', `The app for ${arch} was not started: this Mac has another processor`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/** Starts the app with an empty home folder and sends it the same request as "Quit" in the Dock. */
async function start(app, work) {
  const home = join(work, 'home');
  mkdirSync(home);
  const quit = (pid) => {
    const request = `ObjC.import('AppKit');
      $.NSRunningApplication.runningApplicationWithProcessIdentifier(${pid}).terminate`;
    const sent = read('osascript', ['-l', 'JavaScript', '-e', request]).trim();
    if (sent !== 'true') fail(`macOS could not ask the app to quit: ${sent}`);
  };
  const program = join(app, 'Contents/MacOS', value(app, 'CFBundleExecutable'));
  await startAndQuit(program, quit, { HOME: home, CFFIXED_USER_HOME: home });
}

/**
 * SoluxHub refuses an update with a weaker signature than the installed app. Older releases have one
 * file for both processors.
 */
function compare(plan, arch) {
  const repository = process.env.GITHUB_REPOSITORY;
  for (const tag of published()) {
    const names = read('gh', [
      'release',
      'view',
      tag,
      '--repo',
      repository,
      '--json',
      'assets',
      '--jq',
      '.assets[].name',
    ]).split('\n');
    const number = tag.slice(1);
    const name = [arch, 'universal']
      .map((kind) => `${APP}-${number}-macos-${kind}.app.tar.gz`)
      .find((candidate) => names.includes(candidate));
    if (!name) continue;
    const work = mkdtempSync(join(temporary, 'iptv-previous-'));
    try {
      run('gh', ['release', 'download', tag, '--repo', repository, '-p', name, '-D', work]);
      run('tar', ['-xzf', join(work, name), '-C', work]);
      const before = strength(join(work, `${APP}.app`));
      if (STRENGTH[plan] < STRENGTH[before])
        fail(`${tag} is signed as ${before}, this release would be weaker: ${plan}`);
      console.log(`${tag} is signed as ${before}, this release as ${plan}`);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
    return;
  }
  console.log('No published release has a Mac app to compare with');
}

/** Removes the certificate, the login and the keychain. It runs also after a failure. */
function cleanup() {
  const list = join(SAFE, 'keychains');
  if (existsSync(list)) {
    const before = JSON.parse(readFileSync(list, 'utf8'));
    run('security', ['list-keychains', '-d', 'user', '-s', ...before]);
  }
  if (existsSync(KEYCHAIN)) run('security', ['delete-keychain', KEYCHAIN]);
  rmSync(SAFE, { recursive: true, force: true });
}

await main(import.meta.url, {
  compare,
  certificate,
  login,
  sign,
  notarize,
  pack,
  check,
  cleanup,
});
