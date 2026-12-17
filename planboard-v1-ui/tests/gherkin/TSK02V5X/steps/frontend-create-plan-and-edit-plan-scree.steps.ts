import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 6428;
const BASE_URL = `http://localhost:${PORT}`;

let serverPid: ReturnType<typeof spawn> | null = null;
let planScreensStatus = 0;
let planScreensSrc = '';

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
  throw new Error('Plan screens server did not start within 15s');
});

AfterAll({ timeout: 10000 }, async function () {
  if (serverPid) {
    serverPid.kill('SIGTERM');
    serverPid = null;
    await sleep(300);
  }
});

Given('the plan screens UI app is running on port {int}', async function (port: number) {
  const up = await isServerUp();
  assert.ok(up, `Plan screens UI not reachable on port ${port}`);
});

When('a plan screens GET request is made to {string}', async function (path: string) {
  const response = await fetch(`${BASE_URL}${path}`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });
  planScreensStatus = response.status;
});

Then('the plan screens response is not 404', function () {
  assert.notStrictEqual(planScreensStatus, 404, `Got unexpected 404 for the route`);
});

When('the plan screens source file {string} is loaded', function (relativePath: string) {
  planScreensSrc = readFileSync(join(process.cwd(), relativePath), 'utf-8');
});

Then('the plan screens api source calls POST \\/plans', function () {
  const hasPostPlans =
    planScreensSrc.includes('/plans') &&
    (planScreensSrc.includes("'POST'") || planScreensSrc.includes('"POST"'));
  assert.ok(hasPostPlans, 'api.ts does not contain a POST /plans call');
});

Then('the plan screens edit source handles 409 for archived plans', function () {
  const has409 =
    planScreensSrc.includes('409') &&
    (planScreensSrc.toLowerCase().includes('archived') || planScreensSrc.toLowerCase().includes('archive'));
  assert.ok(has409, 'edit-plan source does not handle 409 / archived plan');
});

Then('the plan screens api source exports createPlan', function () {
  assert.ok(
    planScreensSrc.includes('export') && planScreensSrc.includes('createPlan'),
    'api.ts does not export createPlan'
  );
});

Then('the plan screens api source exports updatePlan', function () {
  assert.ok(
    planScreensSrc.includes('export') && planScreensSrc.includes('updatePlan'),
    'api.ts does not export updatePlan'
  );
});

Then('the plan screens api source exports archivePlan', function () {
  assert.ok(
    planScreensSrc.includes('export') && planScreensSrc.includes('archivePlan'),
    'api.ts does not export archivePlan'
  );
});
