#!/usr/bin/env node
// Fails when a package's committed dist is not the build of its src (.claude/rules/committed-dist-artifacts.md).
// tsup's split chunks change name and import order between identical builds, so content is compared as a multiset of lines.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PACKAGES = [
  { filter: '@free-intelligence/core', dist: 'apps/packages/free-intelligence-core/dist' },
  { filter: 'fi-glass', dist: 'apps/packages/fi-glass/dist' },
];
const CHUNK_NAME = /chunk-[A-Z0-9]{8}/g;

function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

function lineCounts(dir) {
  const counts = new Map();
  for (const file of filesUnder(dir)) {
    if (file.endsWith('.map')) continue;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const key = line.trimEnd().replace(CHUNK_NAME, 'chunk-X');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

function difference(before, after) {
  const lines = [];
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const delta = (after.get(key) ?? 0) - (before.get(key) ?? 0);
    if (delta !== 0) lines.push(`${delta > 0 ? '+' : '-'}${Math.abs(delta)}  ${key.slice(0, 160)}`);
  }
  return lines;
}

const committed = PACKAGES.map(({ dist }) => lineCounts(dist));
for (const { filter } of PACKAGES) execFileSync('pnpm', ['--filter', filter, 'build'], { stdio: 'inherit' });

let drifted = false;
PACKAGES.forEach(({ filter, dist }, index) => {
  const lines = difference(committed[index], lineCounts(dist));
  if (lines.length === 0) return console.log(`${filter}: dist is the build of src`);
  drifted = true;
  console.error(`::error::${filter}: the committed dist is not the build of src. Run \`pnpm --filter ${filter} build\` and commit ${dist}.`);
  console.error(lines.slice(0, 40).join('\n'));
});
process.exit(drifted ? 1 : 0);
