#!/usr/bin/env node
// Fails when a package's committed dist is not the build of its src (.claude/rules/committed-dist-artifacts.md).
// tsdown emits one file per module with no hashed names, so the comparison is exact, file by file.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const PACKAGES = [
  { filter: '@free-intelligence/core', dist: 'apps/packages/free-intelligence-core/dist' },
  { filter: 'fi-glass', dist: 'apps/packages/fi-glass/dist' },
];

function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

function fingerprints(dir) {
  return new Map(
    filesUnder(dir).map((file) => [relative(dir, file), createHash('sha256').update(readFileSync(file)).digest('hex')]),
  );
}

function difference(before, after) {
  const lines = [];
  for (const file of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    if (!after.has(file)) lines.push(`stale    ${file}`);
    else if (!before.has(file)) lines.push(`missing  ${file}`);
    else if (before.get(file) !== after.get(file)) lines.push(`differs  ${file}`);
  }
  return lines;
}

const committed = PACKAGES.map(({ dist }) => fingerprints(dist));
for (const { filter } of PACKAGES) execFileSync('pnpm', ['--filter', filter, 'build'], { stdio: 'inherit' });

let drifted = false;
PACKAGES.forEach(({ filter, dist }, index) => {
  const lines = difference(committed[index], fingerprints(dist));
  if (lines.length === 0) return console.log(`${filter}: dist is the build of src`);
  drifted = true;
  console.error(`::error::${filter}: the committed dist is not the build of src. Run \`pnpm --filter ${filter} build\` and commit ${dist}.`);
  console.error(lines.slice(0, 40).join('\n'));
});
process.exit(drifted ? 1 : 0);
