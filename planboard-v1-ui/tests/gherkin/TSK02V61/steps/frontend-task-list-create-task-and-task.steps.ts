import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 6428;
const BASE_URL = `http://localhost:${PORT}`;

let serverPid: ReturnType<typeof spawn> | null = null;
let taskScreensStatus = 0;
let taskApiSrc = '';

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
  throw new Error('Task screens server did not start within 15s');
});

AfterAll({ timeout: 10000 }, async function () {
  if (serverPid) {
    serverPid.kill('SIGTERM');
    serverPid = null;
    await sleep(300);
  }
});

Given('the task screens UI app is running on port {int}', async function (port: number) {
  const up = await isServerUp();
  assert.ok(up, `Task screens UI not reachable on port ${port}`);
});

When('a task screens GET request is made to {string}', async function (path: string) {
  const response = await fetch(`${BASE_URL}${path}`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });
  taskScreensStatus = response.status;
});

Then('the task screens response is not 404', function () {
  assert.notStrictEqual(taskScreensStatus, 404, 'Got unexpected 404 for the route');
});

When('the tasks api source file is loaded', function () {
  taskApiSrc = readFileSync(
    join(process.cwd(), 'src/modules/task-and-milestone-tracking/tasks-api.ts'),
    'utf-8'
  );
});

Then('the tasks api source calls POST {string}', function (path: string) {
  const hasPostTasks =
    taskApiSrc.includes('/tasks') &&
    (taskApiSrc.includes("'POST'") || taskApiSrc.includes('"POST"'));
  assert.ok(hasPostTasks, `api source does not contain a POST ${path} call`);
});

Then('the tasks api source calls PUT {string}', function (path: string) {
  const segment = path.includes('status') ? 'status' : path.includes('milestone') ? 'milestone' : 'assignee';
  const hasPut =
    taskApiSrc.includes(segment) &&
    (taskApiSrc.includes("'PUT'") || taskApiSrc.includes('"PUT"'));
  assert.ok(hasPut, `api source does not contain a PUT ${path} call`);
});
