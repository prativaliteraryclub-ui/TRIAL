import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

test('GET /api/health returns service status, latency percentiles, and security headers', async () => {
  const res = await fetch(`${BASE_URL}/api/health`, {
    headers: { 'x-request-id': 'test_trace_0001' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-request-id'), 'test_trace_0001');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.ok(res.headers.get('x-ratelimit-limit'));

  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.service, 'SheetCraft API');
  assert.ok(typeof body.uptimeSec === 'number');
  assert.ok(['closed', 'open', 'half-open'].includes(body.circuitState));
  assert.ok(typeof body.latencyMs?.p95 === 'number');
});

test('POST /api/spreadsheets/generate validates request payload', async () => {
  const res = await fetch(`${BASE_URL}/api/spreadsheets/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'x' }),
  });
  assert.equal(res.status, 400);
  assert.ok(res.headers.get('x-request-id'));
  const body = await res.json();
  assert.ok(typeof body.error === 'string');
});

test('POST /api/spreadsheets/stream validates empty prompts', async () => {
  const res = await fetch(`${BASE_URL}/api/spreadsheets/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: '' }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(typeof body.error === 'string');
});

test('Malformed JSON returns clean 400 without stack trace', async () => {
  const res = await fetch(`${BASE_URL}/api/spreadsheets/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad-json',
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error, 'Invalid JSON request body.');
});
