import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

function capture(level) {
  const lines = [];
  const timestamp = '2026-12-19T10:00:00.000Z';
  const logger = createLogger({
    level,
    output: { write: (line) => lines.push(line) },
    clock: () => new Date(timestamp),
  });
  return { logger, lines, timestamp };
}

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const { logger, lines, timestamp } = capture();
  logger.info('server_started', { port: 5505 });
  assert.equal(lines.length, 1);
  assert.equal(lines[0].split('\n').length, 2);
  assert.ok(lines[0].endsWith('\n'));
  assert.deepEqual(JSON.parse(lines[0]), {
    timestamp,
    level: 'info',
    event: 'server_started',
    port: 5505,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const { logger, lines } = capture('warn');
  logger.debug('debug_event');
  logger.info('info_event');
  logger.warn('warn_event');
  logger.error('error_event');
  assert.deepEqual(
    lines.map((line) => JSON.parse(line).level),
    ['warn', 'error'],
  );
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const { logger, lines } = capture();
  logger.info('event', {
    Password: 'one',
    headers: { AUTHORIZATION: 'two', cookie: 'three', accept: 'json' },
    items: [{ ConnectionString: 'four' }],
  });
  const { Password, headers, items } = JSON.parse(lines[0]);
  assert.equal(Password, '[REDACTED]');
  assert.deepEqual(headers, { AUTHORIZATION: '[REDACTED]', cookie: '[REDACTED]', accept: 'json' });
  assert.deepEqual(items, [{ ConnectionString: '[REDACTED]' }]);
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const { logger, lines, timestamp } = capture();
  const req = { method: 'GET', originalUrl: '/api/tasks?q=private' };
  const res = new EventEmitter();
  const headers = {};
  res.set = (name, value) => {
    headers[name] = value;
  };
  let now = 40;
  let nextCalls = 0;
  requestLogger({ logger, createRequestId: () => 'request-1', clock: () => now })(req, res, () => {
    nextCalls += 1;
  });
  assert.equal(headers['X-Request-Id'], 'request-1');
  assert.equal(nextCalls, 1);
  assert.deepEqual(lines, []);
  now = 44.25;
  res.statusCode = 400;
  res.emit('finish');
  assert.equal(lines.length, 1);
  assert.deepEqual(JSON.parse(lines[0]), {
    timestamp,
    level: 'info',
    event: 'http_request',
    requestId: 'request-1',
    method: 'GET',
    path: '/api/tasks',
    status: 400,
    durationMs: 4.25,
  });
});
