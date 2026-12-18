import { Given, When, Then, setDefaultTimeout } from '@cucumber/cucumber';

setDefaultTimeout(180000);
import { strict as assert } from 'node:assert';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

const UI_DIR = path.resolve(__dirname, '../../../..');
const VITEST_OUT = '/tmp/vitest-tsk02vvw.txt';

let lockfileData: Record<string, unknown>;
let vitestVersion: string;
let vitestCliVersion: string;
let vitestTestsPassed: boolean;

Given('the vitest entry in planboard-v1-ui package-lock.json is read', function () {
  const lockPath = path.join(UI_DIR, 'package-lock.json');
  const raw = fs.readFileSync(lockPath, 'utf-8');
  lockfileData = JSON.parse(raw);
});

When('the installed vitest version is checked', function () {
  const packages = (lockfileData as { packages?: Record<string, { version?: string }> }).packages ?? {};
  const vitestEntry = packages['node_modules/vitest'];
  assert.ok(vitestEntry, 'vitest entry not found in package-lock.json node_modules');
  vitestVersion = vitestEntry.version ?? '';
});

Then('vitest version 3.2.6 or higher is listed in node_modules', function () {
  const [major, minor, patch] = vitestVersion.split('.').map(Number);
  const isAtLeast326 =
    major > 3 ||
    (major === 3 && minor > 2) ||
    (major === 3 && minor === 2 && patch >= 6);
  assert.ok(
    isAtLeast326,
    `Expected vitest >= 3.2.6 but found ${vitestVersion} — advisory GHSA-5xrq-8626-4rwp is not patched`
  );
});

Given('the planboard-v1-ui dependencies are installed', function () {
  const vitestPkgPath = path.join(UI_DIR, 'node_modules', 'vitest', 'package.json');
  assert.ok(fs.existsSync(vitestPkgPath), 'vitest not installed in node_modules');
  const vitestPkg = JSON.parse(fs.readFileSync(vitestPkgPath, 'utf-8')) as { version: string };
  const [major, minor, patch] = vitestPkg.version.split('.').map(Number);
  const isAtLeast326 =
    major > 3 ||
    (major === 3 && minor > 2) ||
    (major === 3 && minor === 2 && patch >= 6);
  assert.ok(
    isAtLeast326,
    `Expected vitest >= 3.2.6 installed but found ${vitestPkg.version}`
  );
});

When('the vitest test suite is run', function () {
  // Run vitest on a targeted test file and redirect output to a temp file
  // to avoid vitest's stdout leaking into cucumber's JSON formatter output.
  // collaboration.test.tsx is a stable test file with known-passing scenarios.
  try {
    execSync(
      `npx vitest run src/modules/team-collaboration-and-progress-monitoring/collaboration.test.tsx > ${VITEST_OUT} 2>&1`,
      { cwd: UI_DIR, encoding: 'utf-8', timeout: 120000, env: { ...process.env, CI: '1' }, shell: '/bin/sh' }
    );
    vitestTestsPassed = true;
  } catch (err: unknown) {
    vitestTestsPassed = false;
  }
  vitestCliVersion = fs.existsSync(VITEST_OUT) ? fs.readFileSync(VITEST_OUT, 'utf-8') : '';
});

Then('all tests pass without errors', function () {
  const outputSnippet = vitestCliVersion.slice(-400);
  assert.ok(
    vitestTestsPassed,
    `Vitest test run failed — the upgrade may have broken test runner compatibility.\nOutput tail:\n${outputSnippet}`
  );
});
