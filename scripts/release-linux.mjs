/** Packs and checks the AppImage of a release. See docs/RELEASING.md. */
import {
  chmodSync,
  closeSync,
  copyFileSync,
  fstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import { root, run } from './project.mjs';
import { fail, fileName, main } from './release.mjs';

const MACHINES = { x86_64: 62, aarch64: 183 };
const LOADER = 3;
// linuxdeploy leaves these out and expects them on every computer, but a lean system does not have
// them. What stays out is glibc, the graphics drivers with everything they load themselves (X11,
// Wayland, libstdc++, expat, zlib) and the clients of JACK and PipeWire, which have to match their
// server. Only a MIDI plugin needs those two.
const LIBRARIES = [
  'libGLESv2.so.2',
  'libasound.so.2',
  'libcom_err.so.2',
  'libfontconfig.so.1',
  'libfreetype.so.6',
  'libfribidi.so.0',
  'libgmp.so.10',
  'libgpg-error.so.0',
  'libharfbuzz.so.0',
  'libusb-1.0.so.0',
];

/** Packs the program that is built already. release-tools.mjs provides the tools. */
function bundle(arch, folder) {
  if (!Object.hasOwn(MACHINES, arch ?? '')) fail(`Unknown architecture ${arch}`);
  const triple = `${arch}-unknown-linux-gnu`;
  const cli = join(root, 'node_modules/@tauri-apps/cli/tauri.js');
  const files = Object.fromEntries(
    LIBRARIES.map((name) => [`/usr/lib/${name}`, `/usr/lib/${arch}-linux-gnu/${name}`]),
  );
  const config = JSON.stringify({ bundle: { linux: { appimage: { files } } } });
  const args = ['--ci', '--bundles', 'appimage', '--target', triple, '--config', config];
  // Without --verbose a failure of linuxdeploy is reported without its reason.
  run(process.execPath, [cli, 'bundle', '--verbose', ...args]);
  const made = join(root, 'src-tauri/target', triple, 'release/bundle/appimage');
  const names = readdirSync(made).filter((name) => name.endsWith('.AppImage'));
  if (names.length !== 1) fail(`Expected one AppImage, found ${names.length}`);
  mkdirSync(folder, { recursive: true });
  const file = join(folder, fileName(`linux-${arch}`, '.AppImage'));
  copyFileSync(join(made, names[0]), file);
  chmodSync(file, 0o755);
}

/** The runtime at the start of an AppImage is a small program. This reads what it says about itself. */
function check(arch, folder) {
  const path = join(folder, fileName(`linux-${arch}`, '.AppImage'));
  const file = openSync(path, 'r');
  const bytes = (start, length) => {
    const part = Buffer.alloc(length);
    if (readSync(file, part, 0, length, Number(start)) !== length) fail('The file is too short');
    return part;
  };
  try {
    const head = bytes(0, 64);
    if (head.toString('latin1', 1, 4) !== 'ELF' || head[4] !== 2) fail('This is no 64-bit program');
    if (head.toString('latin1', 8, 10) !== 'AI' || head[10] !== 2)
      fail('This is no type 2 AppImage');
    if (head.readUInt16LE(18) !== MACHINES[arch]) fail(`This AppImage is not built for ${arch}`);
    // A runtime that needs a loader would need libfuse2 as well.
    const [size, count] = [head.readUInt16LE(54), head.readUInt16LE(56)];
    const programs = bytes(head.readBigUInt64LE(32), size * count);
    for (let at = 0; at < count; at += 1)
      if (programs.readUInt32LE(at * size) === LOADER) fail('The runtime is not static');
    const update = section(head, bytes, '.upd_info');
    if (update?.some((byte) => byte !== 0)) fail('The AppImage contains update information');
    if (fstatSync(file).size < 10_000_000)
      fail('The AppImage is too small to contain its libraries');
  } finally {
    closeSync(file);
  }
  console.log(`${basename(path)}: type 2, static runtime, ${arch}, no update information`);
}

function section(head, bytes, wanted) {
  const [size, count, names] = [58, 60, 62].map((at) => head.readUInt16LE(at));
  const table = bytes(head.readBigUInt64LE(40), size * count);
  const place = (index) => [24, 32].map((at) => Number(table.readBigUInt64LE(index * size + at)));
  const text = bytes(...place(names));
  for (let index = 0; index < count; index += 1) {
    const start = table.readUInt32LE(index * size);
    if (text.toString('latin1', start, text.indexOf(0, start)) === wanted)
      return bytes(...place(index));
  }
}

await main(import.meta.url, { bundle, check });
