/** Downloads the tools that pack a release, each with a fixed version and SHA-256 value. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fail, main } from './release.mjs';

const GITHUB = 'https://github.com';
const TAURI = `${GITHUB}/tauri-apps/binary-releases/releases/download`;
// Tauri downloads "continuous" builds without a checksum. It uses a tool that is in its cache
// already, so the names in "to" belong to @tauri-apps/cli 2.13.1 and change only with it.
const LINUX = {
  aarch64: {
    apprun: '072f17c0895a85c490282fe5395c5007e5fc75da727e553b3b8fb680feb11578',
    linuxdeploy: '556ab80baa98e600aa80f0dcedfb70bca0e1ce7e9f147fb345be3fcc3e91b2b1',
    plugin: '83c292149274965a865dcd44c135cfca8ba28c6b7de3eb628d4b8b5f248af17c',
    runtime: '00cbdfcf917cc6c0ff6d3347d59e0ca1f7f45a6df1a428a0d6d8a78664d87444',
  },
  x86_64: {
    apprun: 'f30140a43a0a59e46db21bdefdf749b9e9f2c6946e92afabbacf98b8ae73fb4f',
    linuxdeploy: '36a2d7e274d12e1050d0e9ecfe11d339ed54720b2bec464c286d53f8b07f5c62',
    plugin: '992d502a248e14ab185448ddf6f6e7d25558cb84d4623c354c3af350c25fccb3',
    runtime: '2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d',
  },
};

async function download(url, sha256, to) {
  const response = await fetch(url, { signal: AbortSignal.timeout(300_000) });
  if (!response.ok) fail(`${url}: ${response.status}`);
  const content = Buffer.from(await response.arrayBuffer());
  const found = createHash('sha256').update(content).digest('hex');
  if (found !== sha256) fail(`${url} has another SHA-256 value: ${found}`);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, content, { mode: 0o755 });
  console.log(`${to}: OK`);
}

async function linux(arch) {
  if (!Object.hasOwn(LINUX, arch ?? '')) fail(`Unknown architecture ${arch}`);
  const sums = LINUX[arch];
  const cache = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'tauri');
  const deploy = `linuxdeploy-07333c6-${arch}`;
  const plugin = `linuxdeploy-plugin-appimage-${arch}`;
  const runtime = join(cache, `appimage-runtime-20251108-${arch}`);
  await Promise.all([
    download(`${TAURI}/apprun-old/AppRun-${arch}`, sums.apprun, join(cache, `AppRun-${arch}`)),
    download(
      `${TAURI}/linuxdeploy-07333c6/linuxdeploy-${arch}.AppImage`,
      sums.linuxdeploy,
      join(cache, deploy, `${deploy}.AppImage`),
    ),
    download(
      `${GITHUB}/linuxdeploy/linuxdeploy-plugin-appimage/releases/download/1-alpha-20250213-1/${plugin}.AppImage`,
      sums.plugin,
      join(cache, plugin, 'linuxdeploy-plugin-appimage.AppImage'),
    ),
    download(
      `${GITHUB}/AppImage/type2-runtime/releases/download/20251108/runtime-${arch}`,
      sums.runtime,
      runtime,
    ),
  ]);
  // Without this value the plugin downloads the newest runtime.
  if (process.env.GITHUB_ENV)
    appendFileSync(process.env.GITHUB_ENV, `LDAI_RUNTIME_FILE=${runtime}\n`);
  console.log(`LDAI_RUNTIME_FILE=${runtime}`);
}

/** Windows has a tar that also opens .zip files. The one of Git Bash does not. */
async function unpack(url, sha256, folder) {
  const file = join(process.env.RUNNER_TEMP || tmpdir(), `${sha256}.zip`);
  await download(url, sha256, file);
  mkdirSync(folder, { recursive: true });
  const tar = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32/tar.exe');
  execFileSync(tar, ['-xf', file, '-C', folder], { stdio: 'inherit' });
}

async function windows(plan) {
  await unpack(
    `${TAURI}/nsis-3.13/nsis-3.13.zip`,
    'ba63dffc4410ee89193e1cb5a41989991bd77c61068da17e3156d136b7b0b3d8',
    join(process.env.LOCALAPPDATA ?? fail('LOCALAPPDATA is missing'), 'tauri'),
  );
  if (plan === 'azure')
    await unpack(
      'https://api.nuget.org/v3-flatcontainer/microsoft.artifactsigning.client/1.0.151/microsoft.artifactsigning.client.1.0.151.nupkg',
      '35375a4bc4e1102da729fc3d8d9925f774c3baae6b8b7ff6398d948ca9ab0d8a',
      join(process.env.RUNNER_TEMP ?? fail('RUNNER_TEMP is missing'), 'artifact-signing'),
    );
}

await main(import.meta.url, { linux, windows });
