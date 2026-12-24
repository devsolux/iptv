/** Lists direct dependencies and GitHub actions with a newer stable version. It changes nothing. */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './project.mjs';

const text = (file) => readFileSync(join(root, file), 'utf8');
async function json(url) {
  const headers = { 'User-Agent': 'dependency-report' };
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}
const newest = (versions) =>
  versions
    .filter((version) => /^\d+\.\d+\.\d+$/.test(version))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .at(-1);

const { dependencies, devDependencies } = JSON.parse(text('package.json'));
const npm = Object.entries({ ...dependencies, ...devDependencies }).map(async ([name, used]) => {
  const latest = await json(`https://registry.npmjs.org/${encodeURIComponent(name)}/latest`);
  return ['npm', name, used, latest.version];
});
const crates = [...text('src-tauri/Cargo.toml').matchAll(/^([\w-]+) = .*"=(\d+\.\d+\.\d+)"/gm)];
const cargo = crates.map(async ([, name, used]) => {
  const { crate } = await json(`https://crates.io/api/v1/crates/${name}`);
  return ['Cargo', name, used, crate.max_stable_version];
});
const tools = [...text('pyproject.toml').matchAll(/"([\w-]+)==(\d+\.\d+\.\d+)"/g)];
const python = tools.map(async ([, name, used]) => {
  const { info } = await json(`https://pypi.org/pypi/${name}/json`);
  return ['Python', name, used, info.version];
});
const workflows = readdirSync(join(root, '.github/workflows'))
  .map((name) => text(join('.github/workflows', name)))
  .join('\n');
const uses = new Map(
  [...workflows.matchAll(/uses: ([\w.-]+\/[\w.-]+)\S*@[0-9a-f]{40} # v(\d+\.\d+\.\d+)/g)].map(
    ([, name, used]) => [name, used],
  ),
);
const actions = [...uses].map(async ([name, used]) => {
  const list = ['ls-remote', '--tags', '--refs', `https://github.com/${name}`];
  const tags = execFileSync('git', list, { encoding: 'utf8' }).matchAll(/refs\/tags\/v(\S+)/g);
  return ['Action', name, used, newest([...tags].map(([, version]) => version))];
});

const all = await Promise.all([...npm, ...cargo, ...python, ...actions]);
const outdated = all.filter(([, , used, latest]) => used !== latest);
for (const [kind, name, used, latest] of outdated)
  console.log(`outdated: ${kind} ${name} ${used}, newest ${latest}`);
console.log(`${outdated.length} of ${all.length} direct dependencies and actions are outdated`);
