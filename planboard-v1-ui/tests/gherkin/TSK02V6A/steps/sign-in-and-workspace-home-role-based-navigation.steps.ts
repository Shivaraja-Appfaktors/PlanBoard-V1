import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 6428;
const BASE_URL = `http://localhost:${PORT}`;

let serverPid: ReturnType<typeof spawn> | null = null;
let httpStatus = 0;
let httpBody = '';
let srcContent = '';

async function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function isServerUp(): Promise<boolean> {
  try {
    const r = await fetch(BASE_URL, { signal: AbortSignal.timeout(1500) });
    return r.status < 500;
  } catch {
    return false;
  }
}

BeforeAll({ timeout: 90000 }, async function () {
  if (await isServerUp()) return;

  const cwd = process.cwd();
  const standalone = join(cwd, '.next/standalone/server.js');
  let started: ReturnType<typeof spawn>;
  try {
    readFileSync(standalone);
    started = spawn('node', [standalone], {
      cwd,
      env: { ...process.env, PORT: String(PORT), HOSTNAME: '0.0.0.0' },
      detached: false,
    });
  } catch {
    started = spawn('npx', ['next', 'dev', '-p', String(PORT)], {
      cwd,
      env: { ...process.env },
      detached: false,
    });
  }
  serverPid = started;

  for (let i = 0; i < 30; i++) {
    await sleep(500);
    if (await isServerUp()) return;
  }
  throw new Error('Server did not start within 15s');
});

AfterAll({ timeout: 10000 }, async function () {
  if (serverPid) {
    serverPid.kill('SIGTERM');
    serverPid = null;
    await sleep(300);
  }
});

Given('the planboard UI server is running on port {int}', async function (port: number) {
  const up = await isServerUp();
  assert.ok(up, `Planboard UI not reachable on port ${port}`);
});

When('a GET request is sent to {string}', async function (path: string) {
  const response = await fetch(`${BASE_URL}${path}`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });
  httpStatus = response.status;
  httpBody = await response.text();
});

Then('the response is HTTP 200 with a sign-in form', function () {
  assert.strictEqual(httpStatus, 200, `Expected 200 got ${httpStatus}`);
  const lower = httpBody.toLowerCase();
  const hasForm =
    lower.includes('email') &&
    lower.includes('password') &&
    (lower.includes('<form') || lower.includes('sign') || lower.includes('input'));
  assert.ok(hasForm, `Page body does not contain sign-in form markers. Snippet: ${httpBody.slice(0, 400)}`);
});

Then('the response is not HTTP 404', function () {
  assert.notStrictEqual(httpStatus, 404, `Got unexpected 404 for the workspace-home route`);
});

When('the source file {string} is read', function (relativePath: string) {
  srcContent = readFileSync(join(process.cwd(), relativePath), 'utf-8');
});

Then('the sign-in source handles 403 as account deactivated', function () {
  const has403 =
    srcContent.includes('403') &&
    srcContent.toLowerCase().includes('deactivated');
  assert.ok(has403, 'Sign-in source does not handle 403 / account deactivated');
});

Then('the sign-in source handles 401 as invalid credentials', function () {
  const has401 =
    srcContent.includes('401') ||
    srcContent.toLowerCase().includes('invalid credentials');
  assert.ok(has401, 'Sign-in source does not handle 401 / invalid credentials');
});

Then('the source exports signIn', function () {
  assert.ok(
    srcContent.includes('export') && srcContent.includes('signIn'),
    'auth-api source does not export signIn'
  );
});

Then('the source exports signOut', function () {
  assert.ok(
    srcContent.includes('export') && srcContent.includes('signOut'),
    'auth-api source does not export signOut'
  );
});

Then('the source exports getCurrentUser', function () {
  assert.ok(
    srcContent.includes('export') && srcContent.includes('getCurrentUser'),
    'auth-api source does not export getCurrentUser'
  );
});

Then('the NavDrawer source contains role-based filtering', function () {
  const hasRoleFilter =
    srcContent.includes('role') &&
    (srcContent.includes('WORKSPACE_ADMIN') || srcContent.includes('TEAM_MEMBER') || srcContent.includes('roles'));
  assert.ok(hasRoleFilter, 'NavDrawer source does not contain role-based nav filtering');
});
