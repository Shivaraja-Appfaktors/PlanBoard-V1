import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 6428;
const BASE_URL = `http://localhost:${PORT}`;

let serverPid: ReturnType<typeof spawn> | null = null;
let lastStatus = 0;
let lastBody = '';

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

Given('the Next.js server is running on port {int}', async function (port: number) {
  const up = await isServerUp();
  assert.ok(up, `Next.js server not reachable on port ${port}`);
});

When('a GET request is made to {string}', async function (path: string) {
  const response = await fetch(`${BASE_URL}${path}`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });
  lastStatus = response.status;
  lastBody = await response.text();
});

Then('the response status is 200 and the body contains a sign-in form', function () {
  assert.strictEqual(lastStatus, 200, `Expected 200 got ${lastStatus}`);
  const lower = lastBody.toLowerCase();
  const hasForm =
    lower.includes('sign') || lower.includes('password') || lower.includes('email');
  assert.ok(hasForm, 'Response body does not contain sign-in form markers');
});

Then(
  'the response status is 200 and the body contains navigation links for Plan Task Milestone and Progress',
  function () {
    assert.strictEqual(lastStatus, 200, `Expected 200 got ${lastStatus}`);
    assert.ok(lastBody.includes('Plan'), 'Body missing "Plan" nav link');
    assert.ok(lastBody.includes('Task'), 'Body missing "Task" nav link');
    assert.ok(lastBody.includes('Milestone'), 'Body missing "Milestone" nav link');
    assert.ok(lastBody.includes('Progress'), 'Body missing "Progress" nav link');
  }
);

When('the auth context source file is read', function () {
  const src = readFileSync(join(process.cwd(), 'src/auth/auth-context.tsx'), 'utf-8');
  lastBody = src;
});

Then(
  'it contains no calls to localStorage.setItem or sessionStorage.setItem',
  function () {
    assert.ok(
      !lastBody.includes('localStorage.setItem'),
      'auth-context.tsx must not call localStorage.setItem'
    );
    assert.ok(
      !lastBody.includes('sessionStorage.setItem'),
      'auth-context.tsx must not call sessionStorage.setItem'
    );
  }
);
