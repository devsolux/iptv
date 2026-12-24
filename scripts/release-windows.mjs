/** Packs, signs and checks the Windows installer of a release. See docs/RELEASING.md. */
import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { root } from './project.mjs';
import { APP, fail, fileName, main, retry, version } from './release.mjs';
import { startAndQuit } from './release-start.mjs';

const PROGRAM = 'iptv.exe';
const KEY = 'HKCU\\Software\\SoluxHub\\Apps\\com.devsolux.iptv';
const TRIPLES = { x64: 'x86_64-pc-windows-msvc', arm64: 'aarch64-pc-windows-msvc' };
const MACHINES = { x64: 0x8664, arm64: 0xaa64 };
/** SoluxHub starts every installer with exactly these switches and adds /UPDATE for an update. */
const SILENT = ['/S', '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/CURRENTUSER'];
const AZURE = ['AZURE_SIGNING_ENDPOINT', 'AZURE_SIGNING_ACCOUNT', 'AZURE_SIGNING_PROFILE'];

const read = (program, args, env = {}) =>
  execFileSync(program, args, { encoding: 'utf8', env: { ...process.env, ...env } }).trim();
const powershell = (command, env) =>
  read('powershell', ['-NoProfile', '-NonInteractive', '-Command', command], env);

/** Tauri signs the program, then the uninstaller and then the installer with the given command. */
function bundle(plan, arch, folder) {
  const built = join(root, 'src-tauri/target', TRIPLES[arch] ?? fail(`Unknown target ${arch}`));
  const args = ['bundle', '--ci', '--bundles', 'nsis', '--target', TRIPLES[arch]];
  if (plan === 'azure') {
    const script = fileURLToPath(import.meta.url).replaceAll('\\', '/');
    const signCommand = { cmd: 'node', args: [script, 'sign', '%1'] };
    const config = join(process.env.RUNNER_TEMP, 'tauri-signing.json');
    writeFileSync(config, JSON.stringify({ bundle: { windows: { signCommand } } }));
    args.push('--config', config);
  } else args.push('--no-sign');
  const cli = join(root, 'node_modules/@tauri-apps/cli/tauri.js');
  execFileSync(process.execPath, [cli, ...args], { cwd: root, stdio: 'inherit' });
  const made = join(built, 'release/bundle/nsis');
  const names = readdirSync(made).filter((name) => name.endsWith('.exe'));
  if (names.length !== 1) fail(`Expected one installer, found ${names.length}`);
  mkdirSync(folder, { recursive: true });
  copyFileSync(join(made, names[0]), join(folder, fileName(`windows-${arch}`, '.exe')));
}

function signtool() {
  const kits = join(process.env['ProgramFiles(x86)'] ?? '', 'Windows Kits/10/bin');
  const versions = readdirSync(kits).filter((name) => /^10(\.\d+){3}$/.test(name));
  const newest = versions.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  const tools = newest.map((name) => join(kits, name, 'x64/signtool.exe'));
  return tools.find((path) => existsSync(path)) ?? fail('signtool.exe is missing');
}

/** Signs one file with Azure Artifact Signing. The library reads the AZURE_ login by itself. */
async function sign(file) {
  const [Endpoint, CodeSigningAccountName, CertificateProfileName] = AZURE.map(
    (name) => process.env[name] || fail(`${name} is missing`),
  );
  const metadata = join(process.env.RUNNER_TEMP, 'artifact-signing.json');
  const values = { Endpoint, CodeSigningAccountName, CertificateProfileName };
  writeFileSync(metadata, JSON.stringify(values));
  const library = join(
    process.env.RUNNER_TEMP,
    'artifact-signing/bin/x64/Azure.CodeSigning.Dlib.dll',
  );
  const time = ['/tr', 'http://timestamp.acs.microsoft.com', '/td', 'SHA256'];
  const how = ['/fd', 'SHA256', ...time, '/dlib', library, '/dmdf', metadata, '/d', APP];
  const tool = process.env.SIGNTOOL || signtool();
  await retry(3, () => {
    const result = spawnSync(tool, ['sign', '/v', ...how, file], { stdio: 'inherit' });
    if (result.status !== 0) fail(`Azure did not sign ${basename(file)}`);
  });
}

function registry(name) {
  const result = spawnSync('reg', ['query', KEY, '/v', name], { encoding: 'utf8' });
  return /REG_SZ\s+(.*\S)/.exec(result.stdout ?? '')?.[1];
}
const listed = () => spawnSync('reg', ['query', KEY]).status === 0;
const running = () =>
  read('tasklist', ['/FI', `IMAGENAME eq ${PROGRAM}`, '/FO', 'CSV', '/NH']).includes(PROGRAM);

function checkSignature(plan, file) {
  const command = `$s = Get-AuthenticodeSignature -LiteralPath $env:FILE
    "$($s.Status) $($null -ne $s.TimeStamperCertificate)"`;
  const found = powershell(command, { FILE: file });
  const planned = plan === 'azure' ? 'Valid True' : 'NotSigned False';
  if (found !== planned) fail(`${basename(file)}: signature ${found}, planned was ${planned}`);
}

function machine(file) {
  const content = readFileSync(file);
  return content.readUInt16LE(content.readUInt32LE(0x3c) + 4);
}

/** Installs like SoluxHub does and checks what it relies on. */
async function install(installer, arch, switches) {
  const { status, error } = spawnSync(installer, switches, { stdio: 'inherit' });
  if (status !== 0) fail(`The installer ended with ${error?.message ?? status}`);
  const program = join(process.env.LOCALAPPDATA, APP, PROGRAM);
  const [foundVersion, found] = [registry('Version'), registry('Program')];
  if (foundVersion !== version) fail(`The registry has version ${foundVersion}`);
  if (found?.toLowerCase() !== program.toLowerCase()) fail(`The registry has program ${found}`);
  if (!existsSync(program)) fail(`${program} is missing`);
  if (running()) fail('The installer started the app');
  const names = powershell('(Get-Item -LiteralPath $env:FILE).VersionInfo.ProductVersion', {
    FILE: program,
  });
  if (names !== version) fail(`${PROGRAM} reports version ${names}`);
  if (machine(program) !== MACHINES[arch]) fail(`${PROGRAM} is not built for ${arch}`);
  await startAndQuit(program, (pid) => read('taskkill', ['/PID', String(pid)]));
  return program;
}

/** Installs, updates and removes the finished installer. Only for GitHub's computers. */
async function check(plan, arch, folder) {
  if (process.env.GITHUB_ACTIONS !== 'true') fail('This really installs the app, only on GitHub');
  const installer = resolve(folder, fileName(`windows-${arch}`, '.exe'));
  checkSignature(plan, installer);
  if (!readFileSync(installer).includes('requestedExecutionLevel level="asInvoker"'))
    fail('The installer asks for administrator rights');
  await install(installer, arch, SILENT);
  const program = await install(installer, arch, [...SILENT, '/UPDATE']);
  const uninstaller = join(dirname(program), 'uninstall.exe');
  checkSignature(plan, program);
  checkSignature(plan, uninstaller);
  read(uninstaller, ['/S']);
  // The uninstaller continues in a copy of itself.
  for (let second = 0; listed() || existsSync(program); second += 1) {
    if (second === 60) fail('The uninstaller left the app or its registry key behind');
    await sleep(1000);
  }
  console.log('Installed, updated, started and removed');
}

await main(import.meta.url, { bundle, sign, check });
