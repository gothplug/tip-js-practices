import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';

const releaseVersion = '1.0.0';

async function withHealth(store, run) {
  const running = await startServer(createApp({ store, releaseVersion }));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const store = new Proxy(
    {},
    {
      get() {
        throw new Error('Обращение к store из liveness');
      },
    },
  );
  await withHealth(store, async (origin) => {
    const { response, body } = await request(origin, '/health/live');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ok' });
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  let calls = 0;
  const store = {
    async ping() {
      calls += 1;
      return true;
    },
  };
  await withHealth(store, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ready', version: releaseVersion });
    assert.equal(calls, 1);
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  let throws = true;
  const store = {
    async ping() {
      if (throws) {
        throw Object.assign(new Error('database detail'), { code: '08006' });
      }
      return false;
    },
  };
  await withHealth(store, async (origin) => {
    for (const failureThrows of [true, false]) {
      throws = failureThrows;
      const { response, body } = await request(origin, '/health/ready');
      assert.equal(response.status, 503);
      assert.deepEqual(body, { status: 'not_ready', version: releaseVersion });
    }
  });
});
