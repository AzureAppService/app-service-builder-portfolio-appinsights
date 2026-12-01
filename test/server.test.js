import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createPortfolioServer } from '../server/site.js';
import { startTelemetry } from '../server/telemetry.js';

test('no configuration is required to start or serve the portfolio', async (t) => {
  assert.equal(await startTelemetry({}), undefined);
  const server = createPortfolioServer();
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal(await (await fetch(`${base}/health`)).text(), 'OK');
  const home = await fetch(base);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /id="work"/);
  const missing = await fetch(`${base}/missing`);
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Page not found/);
});

test('only fixed page route labels are sent to the telemetry hook', async (t) => {
  const routes = [];
  const server = createPortfolioServer((route) => routes.push(route));
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const path of ['/?visitor=private', '/health', '/projects/orbit-index/?ref=private', '/mark.svg', '/private-path']) {
    await (await fetch(`${base}${path}`)).text();
  }
  assert.deepEqual(routes, ['/', '/projects/:id']);
});

test('configured telemetry initializes and shuts down without sending an empty batch', async (t) => {
  const flag = 'APPLICATION_INSIGHTS_NO_STATSBEAT';
  const previous = process.env[flag];
  process.env[flag] = 'true';
  t.after(() => {
    if (previous === undefined) delete process.env[flag];
    else process.env[flag] = previous;
  });
  const telemetry = await startTelemetry({
    APPLICATIONINSIGHTS_CONNECTION_STRING: 'InstrumentationKey=00000000-0000-4000-8000-000000000001',
  });
  assert.equal(typeof telemetry?.track, 'function');
  await telemetry.shutdown();
});
