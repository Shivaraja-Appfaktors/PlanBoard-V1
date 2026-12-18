import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';

const TEST_PORT = 7168;
const BASE_URL = `http://localhost:${TEST_PORT}`;

let serverProcess: ChildProcess | null = null;
let globUpgradeLastStatus = 0;
let globUpgradeLastBody = '';

async function waitForGlobUpgradeServer(retries = 20): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.status === 200 || res.status === 503) return;
    } catch {
      // not up yet
    }
    await new Promise<void>((r) => setTimeout(r, 500));
  }
  throw new Error(`Backend did not start on port ${TEST_PORT} for glob upgrade test`);
}

BeforeAll(async function () {
  const appEntry = resolve(process.cwd(), 'dist/main.js');
  serverProcess = spawn('node', [appEntry], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      MOCK_INFRA: '1',
      DATABASE_URL: 'postgresql://mock:mock@localhost:5432/mockdb',
      JWT_SECRET: 'test-secret-tsk02vw0',
      JWT_ISSUER: 'test-issuer',
      JWT_AUDIENCE: 'test-audience',
      JWT_ACCESS_TTL_SECONDS: '3600',
      CORS_ALLOWED_ORIGINS: '',
    },
    stdio: 'pipe',
  });

  serverProcess.stdout?.on('data', () => {});
  serverProcess.stderr?.on('data', () => {});

  await waitForGlobUpgradeServer();
});

AfterAll(async function () {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
});

Given('the backend is running with glob upgraded to 10.5.0', function () {
  assert.ok(serverProcess, 'Server process should be running');
});

When('a GET request is made to the health endpoint after glob upgrade', async function () {
  const res = await fetch(`${BASE_URL}/health`);
  globUpgradeLastStatus = res.status;
  globUpgradeLastBody = await res.text();
});

Then('the glob upgrade health response status is {int}', function (expectedStatus: number) {
  assert.equal(
    globUpgradeLastStatus,
    expectedStatus,
    `Expected status ${expectedStatus}, got ${globUpgradeLastStatus}`,
  );
});

Then('the glob upgrade health response body contains status ok', function () {
  assert.ok(
    globUpgradeLastBody.includes('"status"') && globUpgradeLastBody.includes('"ok"'),
    `Expected response body to contain status ok, got: ${globUpgradeLastBody}`,
  );
});
