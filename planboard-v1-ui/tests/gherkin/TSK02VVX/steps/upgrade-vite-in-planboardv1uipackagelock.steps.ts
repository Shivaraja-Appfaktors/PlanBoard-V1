import { Given, When, Then, setDefaultTimeout } from '@cucumber/cucumber';

setDefaultTimeout(180000);
import { strict as assert } from 'node:assert';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

const UI_DIR = path.resolve(__dirname, '../../../..');

let lockfileData: Record<string, unknown>;
let viteVersion: string;
let buildResult: { exitCode: number; output: string };

Given('the planboard-v1-ui package-lock.json is read', function () {
  const lockPath = path.join(UI_DIR, 'package-lock.json');
  const raw = fs.readFileSync(lockPath, 'utf-8');
  lockfileData = JSON.parse(raw);
});

When('the installed vite version is checked', function () {
  const packages = (lockfileData as { packages?: Record<string, { version?: string }> }).packages ?? {};
  const viteEntry = packages['node_modules/vite'];
  assert.ok(viteEntry, 'vite entry not found in package-lock.json node_modules');
  viteVersion = viteEntry.version ?? '';
});

Then('vite version 6.4.6 is listed in node_modules', function () {
  assert.strictEqual(viteVersion, '6.4.6', `Expected vite 6.4.6 but found ${viteVersion}`);
});

Given('dependencies are installed with vite 6.4.6', function () {
  const vitePkgPath = path.join(UI_DIR, 'node_modules', 'vite', 'package.json');
  assert.ok(fs.existsSync(vitePkgPath), 'vite not installed in node_modules');
  const vitePkg = JSON.parse(fs.readFileSync(vitePkgPath, 'utf-8')) as { version: string };
  assert.strictEqual(vitePkg.version, '6.4.6', `Expected vite 6.4.6 installed but found ${vitePkg.version}`);
});

When('the production build is run', async function () {
  try {
    const output = execSync('npm run build', { cwd: UI_DIR, encoding: 'utf-8', timeout: 120000 });
    buildResult = { exitCode: 0, output };
  } catch (err: unknown) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    buildResult = { exitCode: e.status ?? 1, output: (e.stdout ?? '') + (e.stderr ?? '') };
  }
});

Then('the build completes without errors', function () {
  assert.strictEqual(buildResult.exitCode, 0, `Build failed with exit code ${buildResult.exitCode}:\n${buildResult.output.slice(-500)}`);
});
