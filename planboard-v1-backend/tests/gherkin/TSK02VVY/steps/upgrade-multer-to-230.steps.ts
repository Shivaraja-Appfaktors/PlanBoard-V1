import { Given, When, Then, Before, After } from '@cucumber/cucumber';
import * as assert from 'assert';
import * as http from 'http';

let responseStatus: number;
let responseBody: string;
const BASE_URL = process.env.BACKEND_URL ?? 'http://localhost:7153';

function httpGet(url: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body: data }));
      })
      .on('error', reject);
  });
}

Given('the backend service is running with multer 2.3.0 installed', async function () {
  // Verify service is reachable
  const result = await httpGet(`${BASE_URL}/health`);
  assert.strictEqual(result.status, 200, `Backend not reachable: got ${result.status}`);
});

When('a GET request is sent to the \\/health endpoint', async function () {
  const result = await httpGet(`${BASE_URL}/health`);
  responseStatus = result.status;
  responseBody = result.body;
});

Then('the response status is 200 and the service reports healthy', function () {
  assert.strictEqual(responseStatus, 200, `Expected 200 but got ${responseStatus}`);
  const body = JSON.parse(responseBody);
  assert.strictEqual(body.status, 'ok', `Expected status 'ok' but got '${body.status}'`);
});

When('a GET request is sent to the \\/plans endpoint without authentication', async function () {
  const result = await httpGet(`${BASE_URL}/plans`);
  responseStatus = result.status;
  responseBody = result.body;
});

Then('the response status is 401 indicating the endpoint is reachable but requires authentication', function () {
  assert.strictEqual(responseStatus, 401, `Expected 401 but got ${responseStatus}`);
});
