import { Given, When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const cwd = process.cwd();
const LOCK_FILE = join(cwd, 'package-lock.json');
const VULNERABLE_VERSION = '0.8.4';
const MIN_SAFE_VERSION = [2, 1, 2];

let lockData: Record<string, { version?: string }> = {};
let tinypoolEntries: Array<{ key: string; version: string }> = [];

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

function isTinypoolEntry(key: string): boolean {
  return key === 'node_modules/tinypool' || key.endsWith('/node_modules/tinypool');
}

Given('the planboard-v1-ui lock file is loaded for tinypool verification', function () {
  assert.ok(existsSync(LOCK_FILE), `package-lock.json not found at ${LOCK_FILE}`);
  const raw = JSON.parse(readFileSync(LOCK_FILE, 'utf-8'));
  lockData = raw.packages ?? {};
});

When('the file is scanned for tinypool 0.8.4', function () {
  tinypoolEntries = Object.entries(lockData)
    .filter(([key]) => isTinypoolEntry(key))
    .map(([key, pkg]) => ({ key, version: pkg.version ?? '' }));
});

Then('tinypool 0.8.4 is not found in the lock file', function () {
  const vulnerable = tinypoolEntries.filter((e) => e.version === VULNERABLE_VERSION);
  assert.strictEqual(
    vulnerable.length,
    0,
    `Found vulnerable tinypool ${VULNERABLE_VERSION} at: ${vulnerable.map((e) => e.key).join(', ')}`
  );
});

When('the installed tinypool versions are inspected', function () {
  tinypoolEntries = Object.entries(lockData)
    .filter(([key]) => isTinypoolEntry(key))
    .map(([key, pkg]) => ({ key, version: pkg.version ?? '' }));
});

Then('every tinypool version satisfies 2.1.2 or higher', function () {
  assert.ok(tinypoolEntries.length > 0, 'No tinypool entries found in package-lock.json');
  const failing = tinypoolEntries.filter((e) => !atLeast(e.version, MIN_SAFE_VERSION));
  assert.strictEqual(
    failing.length,
    0,
    `These tinypool versions are below 2.1.2: ${failing.map((e) => `${e.key}@${e.version}`).join(', ')}`
  );
});

Given('tinypool is upgraded in planboard-v1-ui', function () {
  assert.ok(existsSync(LOCK_FILE), `package-lock.json not found at ${LOCK_FILE}`);
  const raw = JSON.parse(readFileSync(LOCK_FILE, 'utf-8'));
  const packages: Record<string, { version?: string }> = raw.packages ?? {};
  const vulnerable = Object.entries(packages)
    .filter(([key]) => isTinypoolEntry(key))
    .find(([, pkg]) => pkg.version === VULNERABLE_VERSION);
  assert.ok(!vulnerable, `Upgrade incomplete — tinypool ${VULNERABLE_VERSION} still present`);
});

When('the Next.js build output directory is checked after tinypool upgrade', function () {
  // assertion is in the Then step
});

Then('a valid Next.js build output exists after tinypool upgrade', function () {
  const buildDir = join(cwd, '.next');
  assert.ok(existsSync(buildDir), `.next build directory not found — run npm run build first`);
  const buildManifest = join(buildDir, 'build-manifest.json');
  assert.ok(existsSync(buildManifest), `.next/build-manifest.json missing — build may be incomplete`);
});
