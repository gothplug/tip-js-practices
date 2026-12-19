import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createRequestTracker, createShutdown } from '../../src/lifecycle.js';

function fixture() {
  const events = [];
  return {
    events,
    pool: {
      async end() {
        events.push('pool.end');
      },
    },
    logger: {
      info: (event, fields) => events.push([event, fields]),
      error: (event, fields) => events.push([event, fields]),
    },
  };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const { events, pool, logger } = fixture();
  const server = {
    close(done) {
      events.push('server.close');
      queueMicrotask(() => {
        events.push('http.done');
        done();
      });
    },
  };
  await createShutdown({ server, pool, logger })('SIGTERM');
  assert.deepEqual(events, [
    'server.close',
    'http.done',
    'pool.end',
    ['shutdown_complete', { signal: 'SIGTERM' }],
  ]);
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  const { events, pool, logger } = fixture();
  const server = {
    close(done) {
      events.push('server.close');
      done();
    },
  };
  const shutdown = createShutdown({ server, pool, logger });
  const first = shutdown('SIGINT');
  assert.equal(shutdown('SIGTERM'), first);
  await first;
  assert.equal(shutdown('SIGTERM'), first);
  assert.deepEqual(events, [
    'server.close',
    'pool.end',
    ['shutdown_complete', { signal: 'SIGINT' }],
  ]);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const { events, pool, logger } = fixture();
  const server = {
    close() {
      events.push('server.close');
    },
  };
  await assert.rejects(
    createShutdown({ server, pool, logger, timeoutMs: 15 })('SIGTERM'),
    /Истекло время/,
  );
  assert.deepEqual(events, ['server.close', ['shutdown_failed', { signal: 'SIGTERM' }]]);
});

test('вариант 6: shutdown ждёт нуля активных запросов, включая прерванный ответ', async () => {
  const { events, pool, logger } = fixture();
  const tracker = createRequestTracker();
  const finished = new EventEmitter();
  const disconnected = new EventEmitter();
  tracker.middleware({}, finished, () => {});
  tracker.middleware({}, disconnected, () => {});
  assert.equal(tracker.active, 2);

  const server = {
    close(done) {
      events.push('server.close');
      done();
    },
  };
  const stop = createShutdown({ server, pool, logger, requestTracker: tracker, timeoutMs: 500 })(
    'SIGTERM',
  );
  const results = Promise.all([stop, tracker.waitForIdle()]);
  try {
    await Promise.resolve();
    assert.deepEqual(events, ['server.close']);
    finished.emit('finish');
    finished.emit('close');
    assert.equal(tracker.active, 1);
    await Promise.resolve();
    assert.deepEqual(events, ['server.close']);
  } finally {
    disconnected.emit('close');
    await results;
  }
  assert.equal(tracker.active, 0);
  assert.deepEqual(events, [
    'server.close',
    'pool.end',
    ['shutdown_complete', { signal: 'SIGTERM' }],
  ]);
});
