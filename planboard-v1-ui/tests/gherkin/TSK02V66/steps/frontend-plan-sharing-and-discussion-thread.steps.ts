import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 6428;
const BASE_URL = `http://localhost:${PORT}`;

let serverPid: ReturnType<typeof spawn> | null = null;
let pageStatus = 0;
let pageBody = '';
let sourceContent = '';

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

Given('the Next.js UI app is accessible on port {int}', async function (port: number) {
  const up = await isServerUp();
  assert.ok(up, `Next.js UI app not reachable on port ${port}`);
});

When('I request the page at {string}', async function (path: string) {
  const response = await fetch(`${BASE_URL}${path}`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });
  pageStatus = response.status;
  pageBody = await response.text();
});

Then('the page response is 200 and contains {string}', function (expected: string) {
  assert.strictEqual(pageStatus, 200, `Expected 200 got ${pageStatus}`);
  const lower = pageBody.toLowerCase();
  assert.ok(
    lower.includes(expected.toLowerCase()),
    `Page body does not contain "${expected}". Snippet: ${pageBody.slice(0, 300)}`
  );
});

When('I read the source file {string}', function (relativePath: string) {
  sourceContent = readFileSync(join(process.cwd(), relativePath), 'utf-8');
});

Then('the source contains empty body validation', function () {
  const hasCheck =
    sourceContent.includes('body.trim()') ||
    sourceContent.includes("body === ''") ||
    sourceContent.includes('bodyError') ||
    sourceContent.includes('cannot be empty');
  assert.ok(hasCheck, 'Source does not contain empty body validation logic');
});

Then('the source contains 409 conflict handling', function () {
  const has409 =
    sourceContent.includes('409') ||
    sourceContent.includes('conflict') ||
    sourceContent.includes('conflictError');
  assert.ok(has409, 'Source does not contain 409 conflict error handling');
});

Then('the source contains 403 forbidden handling', function () {
  const has403 =
    sourceContent.includes('403') ||
    sourceContent.includes('forbidden') ||
    sourceContent.includes('forbiddenError');
  assert.ok(has403, 'Source does not contain 403 forbidden error handling');
});
