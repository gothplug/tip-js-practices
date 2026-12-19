import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const env = { DATABASE_URL: 'postgresql://example' };

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(readConfig({ ...env, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  for (const value of ['', ' ', 'a b', 'a\n', 'x'.repeat(256)]) {
    assert.throws(() => readConfig({ ...env, API_HOST: value }), /API_HOST/);
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const { host, environment, logLevel, releaseVersion } = readConfig(env);
  assert.deepEqual(
    { host, environment, logLevel, releaseVersion },
    {
      host: '127.0.0.1',
      environment: 'development',
      logLevel: 'info',
      releaseVersion: '0.0.0-local',
    },
  );
  const custom = readConfig({
    ...env,
    NODE_ENV: 'test',
    LOG_LEVEL: 'warn',
    RELEASE_VERSION: '1.0.0-rc_build',
  });
  assert.equal(custom.environment, 'test');
  assert.equal(custom.logLevel, 'warn');
  assert.equal(custom.releaseVersion, '1.0.0-rc_build');
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  for (const [name, values] of Object.entries({
    NODE_ENV: ['stage', ''],
    LOG_LEVEL: ['verbose', 'ERROR'],
    RELEASE_VERSION: ['', '1.0.0/dev', '1.0.0\n', 'x'.repeat(65)],
  })) {
    for (const value of values) {
      assert.throws(() => readConfig({ ...env, [name]: value }), new RegExp(name));
    }
  }
  assert.equal(readConfig({ ...env, RELEASE_VERSION: 'a'.repeat(64) }).releaseVersion.length, 64);
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  const production = { ...env, NODE_ENV: 'production' };
  assert.throws(
    () => readConfig({ ...production, ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET/,
  );
  assert.equal(readConfig({ ...production, ENABLE_DEBUG_RESET: 'false' }).enableDebugReset, false);
  assert.equal(readConfig({ ...env, ENABLE_DEBUG_RESET: 'true' }).enableDebugReset, true);
});
