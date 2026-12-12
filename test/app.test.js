import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, validatePayload } from '../src/app.js';
import { checkConfig } from '../src/checks.js';

async function withServer(fn) {
  const server = createApp({ NODE_ENV: 'test', PORT: '3000' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET /health returns ok', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
  });
});

test('GET /ready returns ready when checks pass', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/ready`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ready');
    assert.ok(body.checks.some((check) => check.name === 'config' && check.status === 'pass'));
  });
});

test('GET /api/checks returns detailed backend checks', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/checks`);
    assert.equal(res.status, 200);
    const body = await res.json();
    const names = body.checks.map((check) => check.name);
    assert.deepEqual(names, ['process', 'system', 'config', 'disk', 'dependency']);
    assert.equal(body.checks.find((check) => check.name === 'dependency').status, 'skipped');
  });
});

test('GET /metrics exposes Prometheus metrics', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/metrics`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.match(body, /muse_devops_requests_total/);
    assert.match(body, /muse_devops_uptime_seconds/);
  });
});

test('POST /api/validate accepts a valid payload', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Pedro', email: 'pedro@example.pt', age: 31 }),
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).valid, true);
  });
});

test('POST /api/validate rejects an invalid payload', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'P', email: 'not-an-email', age: 999 }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.valid, false);
    assert.equal(body.errors.length, 3);
  });
});

test('unknown route returns 404', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/nope`);
    assert.equal(res.status, 404);
  });
});

test('validatePayload and checkConfig report errors', () => {
  assert.ok(validatePayload(null).length > 0);
  assert.equal(checkConfig({ PORT: '99999', NODE_ENV: 'banana' }).status, 'fail');
  assert.equal(checkConfig({ PORT: '3000', NODE_ENV: 'production' }).status, 'pass');
});
