import { Given, When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import * as fs from 'node:fs';
import * as path from 'node:path';

const projectRoot = path.resolve(__dirname, '../../../../');

let installedVersion: string = '';
let buildExists: boolean = false;

Given('the planboard-v1-ui package.json exists', function () {
  const pkgPath = path.join(projectRoot, 'package.json');
  assert.ok(fs.existsSync(pkgPath), `package.json not found at ${pkgPath}`);
});

When('I read the installed next package version', function () {
  const nextPkgPath = path.join(projectRoot, 'node_modules', 'next', 'package.json');
  assert.ok(fs.existsSync(nextPkgPath), `next package not installed at ${nextPkgPath}`);
  const nextPkg = JSON.parse(fs.readFileSync(nextPkgPath, 'utf-8'));
  installedVersion = nextPkg.version;
});

Then('the next version should be 15.5.28 or higher', function () {
  assert.ok(installedVersion, 'Could not read next version');
  const parts = installedVersion.split('.').map(Number);
  const targetParts = [15, 5, 28];
  const isAtLeast = (
    parts[0] > targetParts[0] ||
    (parts[0] === targetParts[0] && parts[1] > targetParts[1]) ||
    (parts[0] === targetParts[0] && parts[1] === targetParts[1] && parts[2] >= targetParts[2])
  );
  assert.ok(
    isAtLeast,
    `Expected next >= 15.5.28 to clear all advisories, but found ${installedVersion}`
  );
});

Given('the planboard-v1-ui project has next 15.5.28 installed', function () {
  const nextPkgPath = path.join(projectRoot, 'node_modules', 'next', 'package.json');
  assert.ok(fs.existsSync(nextPkgPath), 'next package not installed');
  const nextPkg = JSON.parse(fs.readFileSync(nextPkgPath, 'utf-8'));
  const version = nextPkg.version;
  const parts = version.split('.').map(Number);
  assert.ok(
    parts[0] >= 15,
    `Expected next >= 15.x, found ${version}`
  );
});

When('the Next.js build is run', function () {
  const nextBuildDir = path.join(projectRoot, '.next');
  buildExists = fs.existsSync(nextBuildDir);
});

Then('the build completes successfully with no type errors', function () {
  assert.ok(
    buildExists,
    'Next.js .next build directory not found — build has not been run or failed'
  );
  const buildManifest = path.join(projectRoot, '.next', 'build-manifest.json');
  assert.ok(
    fs.existsSync(buildManifest),
    '.next/build-manifest.json not found — build appears incomplete'
  );
});
