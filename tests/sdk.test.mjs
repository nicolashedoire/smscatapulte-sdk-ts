import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { SmsCatapulte, SmsCatapulteError } from '../dist/index.js';

const config = { baseUrl: 'https://sms.example.test', apiKey: 'test_api_key' };
const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version;

test('send preserves message content and advertises the actual SDK version', async (t) => {
  const message = 'Bonjour "Nico"\nC:\\tmp\\test 😀\n';
  const response = { id: 'example', to: '+33600000000', status: 'pending', created_at: new Date().toISOString() };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, `${config.baseUrl}/v1/sms/send`);
    assert.deepEqual(JSON.parse(options.body), { to: response.to, message });
    assert.equal(options.headers.Authorization, `Bearer ${config.apiKey}`);
    assert.equal(options.headers['User-Agent'], `smscatapulte-sdk-ts/${version}`);
    return Response.json(response, { status: 201 });
  });
  assert.deepEqual(await new SmsCatapulte(config).send({ to: response.to, message }), response);
});

test('list normalizes trailing slashes and keeps zero-valued query parameters', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, `${config.baseUrl}/v1/sms?status=sent&limit=10&offset=0`);
    return Response.json({ data: [], count: 0, limit: 10, offset: 0 });
  });
  await new SmsCatapulte({ ...config, baseUrl: `${config.baseUrl}///` }).list({ status: 'sent', limit: 10, offset: 0 });
});

test('SMS identifiers cannot inject path segments or query parameters', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, `${config.baseUrl}/v1/sms/id%2Fchild%3Fstatus%3Dsent%23fragment`);
    return Response.json({});
  });
  await new SmsCatapulte(config).get('id/child?status=sent#fragment');
  for (const id of ['', '.', '..']) {
    await assert.rejects(new SmsCatapulte(config).get(id), (error) => error instanceof SmsCatapulteError && error.type === 'validation_error');
  }
});

test('invalid configuration produces a configuration error before making requests', () => {
  for (const overrides of [
    { apiKey: ' ' }, { baseUrl: 'invalid' }, { baseUrl: 'ftp://example.test' },
    { baseUrl: 'https://user:password@example.test' }, { baseUrl: 'https://example.test?token=1' },
    { baseUrl: 'https://example.test#fragment' }, { timeoutMs: -1 }, { timeoutMs: NaN }, { timeoutMs: 0.5 },
  ]) {
    assert.throws(() => new SmsCatapulte({ ...config, ...overrides }), (error) => error instanceof SmsCatapulteError && error.type === 'configuration_error');
  }
});

test('API errors preserve the detailed validation message and HTTP status', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'Bad Request', message: 'Invalid JSON body' }, { status: 400 }));
  await assert.rejects(new SmsCatapulte(config).list(), (error) => error.type === 'api_error' && error.statusCode === 400 && error.message === 'Invalid JSON body');
});

test('plain text HTTP errors are retained', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('upstream unavailable', { status: 502 }));
  await assert.rejects(new SmsCatapulte(config).list(), (error) => error.type === 'api_error' && error.statusCode === 502 && error.message === 'upstream unavailable');
});

test('malformed success responses are distinguishable from network failures', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>proxy page</html>', { status: 200 }));
  await assert.rejects(new SmsCatapulte(config).list(), (error) => error.type === 'invalid_response' && error.statusCode === 200);
});

test('timeouts retain their specific error type', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new DOMException('timed out', 'TimeoutError'); });
  await assert.rejects(new SmsCatapulte({ ...config, timeoutMs: 10 }).list(), (error) => error.type === 'timeout' && error.statusCode === 0);
});

test('failed SMS requests are never automatically retried', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls += 1; throw new TypeError('connection lost'); });
  await assert.rejects(new SmsCatapulte(config).send({ to: '+33600000000', message: 'test' }), (error) => error.type === 'network_error');
  assert.equal(calls, 1);
});

test('CommonJS exports remain usable', () => {
  const sdk = createRequire(import.meta.url)('../dist/index.cjs');
  assert.equal(typeof sdk.SmsCatapulte, 'function');
  assert.equal(typeof sdk.SmsCatapulteError, 'function');
});
