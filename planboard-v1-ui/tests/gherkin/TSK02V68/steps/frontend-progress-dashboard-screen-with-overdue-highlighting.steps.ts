import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 6428;
const BASE_URL = `http://localhost:${PORT}`;

let serverPid: ReturnType<typeof spawn> | null = null;
let responseStatus = 0;
let responseBody = '';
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

Given('the progress dashboard UI is running on port {int}', async function (port: number) {
  const up = await isServerUp();
  assert.ok(up, `Progress Dashboard UI not reachable on port ${port}`);
});

When('a GET request is made to the progress dashboard at {string}', async function (path: string) {
  const response = await fetch(`${BASE_URL}${path}`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });
  responseStatus = response.status;
  responseBody = await response.text();
});

Then('the progress dashboard response is not 404', function () {
  assert.notStrictEqual(responseStatus, 404, `Expected not 404 but got 404`);
});

When('I inspect the progress dashboard source {string}', function (relativePath: string) {
  srcContent = readFileSync(join(process.cwd(), relativePath), 'utf-8');
});

Then('the progress dashboard source has plan progress rendering', function () {
  const ok =
    srcContent.includes('plan-progress') ||
    srcContent.includes('planProgress') ||
    srcContent.includes('progress-summary') ||
    srcContent.includes('totalTasks') ||
    srcContent.includes('completedTasks');
  assert.ok(ok, 'Source does not contain plan progress rendering logic');
});

Then('the progress dashboard source has overdue item highlighting', function () {
  const ok =
    srcContent.includes('overdue') ||
    srcContent.includes('Overdue') ||
    srcContent.includes('overdue-item') ||
    srcContent.includes('borderLeft');
  assert.ok(ok, 'Source does not contain overdue item highlighting');
});

Then('the progress dashboard source has overdue paging logic', function () {
  const ok =
    srcContent.includes('overdue-pagination') ||
    srcContent.includes('overduePage') ||
    srcContent.includes('OVERDUE_PAGE_SIZE') ||
    srcContent.includes('overdueTotalPages');
  assert.ok(ok, 'Source does not contain overdue paging logic');
});

Then('the progress dashboard source has plan-not-found handling', function () {
  const ok =
    srcContent.includes('planNotFound') ||
    srcContent.includes('plan-not-found') ||
    srcContent.includes('Plan not found') ||
    srcContent.includes('404');
  assert.ok(ok, 'Source does not contain plan-not-found handling');
});

Then('the progress dashboard source exports getProgressDashboard', function () {
  const ok =
    srcContent.includes('export async function getProgressDashboard') ||
    srcContent.includes('export function getProgressDashboard');
  assert.ok(ok, 'Source does not export getProgressDashboard');
});

Then('the progress dashboard source exports listOverdueItems', function () {
  const ok =
    srcContent.includes('export async function listOverdueItems') ||
    srcContent.includes('export function listOverdueItems');
  assert.ok(ok, 'Source does not export listOverdueItems');
});
