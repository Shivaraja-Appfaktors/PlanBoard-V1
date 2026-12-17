import { Given, When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const cwd = process.cwd();
const LOCK_FILE = join(cwd, 'package-lock.json');
const VULNERABLE_VERSION = '8.4.31';
const MIN_SAFE_VERSION = [8, 5, 12];

let lockData: Record<string, { version?: string }> = {};
let postcssEntries: Array<{ key: string; version: string }> = [];

function parseVersion(v: string): [number, number, number] {
  const parts = v.split('.').map(Number);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

function atLeast(version: string, min: number[]): boolean {
  const [ma, mi, pa] = parseVersion(version);
  if (ma !== min[0]) return ma > min[0];
  if (mi !== min[1]) return mi > min[1];
  return pa >= min[2];
}

function isPostcssEntry(key: string): boolean {
  return key === 'node_modules/postcss' || key.endsWith('/node_modules/postcss');
}

Given('the planboard-v1-ui package-lock.json file', function () {
  assert.ok(existsSync(LOCK_FILE), `package-lock.json not found at ${LOCK_FILE}`);
  const raw = JSON.parse(readFileSync(LOCK_FILE, 'utf-8'));
  lockData = raw.packages ?? {};
});

When('the file is scanned for postcss 8.4.31', function () {
  postcssEntries = Object.entries(lockData)
    .filter(([key]) => isPostcssEntry(key))
    .map(([key, pkg]) => ({ key, version: pkg.version ?? '' }));
});

Then('postcss 8.4.31 is not found in the lock file', function () {
  const vulnerable = postcssEntries.filter((e) => e.version === VULNERABLE_VERSION);
  assert.strictEqual(
    vulnerable.length,
    0,
    `Found vulnerable postcss ${VULNERABLE_VERSION} at: ${vulnerable.map((e) => e.key).join(', ')}`
  );
});

When('the installed postcss versions are inspected', function () {
  postcssEntries = Object.entries(lockData)
    .filter(([key]) => isPostcssEntry(key))
    .map(([key, pkg]) => ({ key, version: pkg.version ?? '' }));
});

Then('every postcss version satisfies 8.5.12 or higher', function () {
  assert.ok(postcssEntries.length > 0, 'No postcss entries found in package-lock.json');
  const failing = postcssEntries.filter((e) => !atLeast(e.version, MIN_SAFE_VERSION));
  assert.strictEqual(
    failing.length,
    0,
    `These postcss versions are below 8.5.12: ${failing.map((e) => `${e.key}@${e.version}`).join(', ')}`
  );
});

Given('postcss is upgraded in planboard-v1-ui', function () {
  assert.ok(existsSync(LOCK_FILE), `package-lock.json not found at ${LOCK_FILE}`);
  const raw = JSON.parse(readFileSync(LOCK_FILE, 'utf-8'));
  const packages: Record<string, { version?: string }> = raw.packages ?? {};
  const vulnerable = Object.entries(packages)
    .filter(([key]) => isPostcssEntry(key))
    .find(([, pkg]) => pkg.version === VULNERABLE_VERSION);
  assert.ok(!vulnerable, `Upgrade incomplete — postcss ${VULNERABLE_VERSION} still present`);
});

When('the Next.js build output directory is checked', function () {
  // assertion is in the Then step
});

Then('a valid Next.js build output exists', function () {
  const buildDir = join(cwd, '.next');
  assert.ok(existsSync(buildDir), `.next build directory not found — run npm run build first`);
  const buildManifest = join(buildDir, 'build-manifest.json');
  assert.ok(existsSync(buildManifest), `.next/build-manifest.json missing — build may be incomplete`);
});
