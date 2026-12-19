import { randomUUID } from 'node:crypto';

const levels = { debug: 0, info: 1, warn: 2, error: 3 };
const secretKeys = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

export function createLogger({
  level = 'info',
  output = process.stdout,
  clock = () => new Date(),
} = {}) {
  return Object.fromEntries(
    Object.entries(levels).map(([name, priority]) => [
      name,
      (event, fields = {}) => {
        if (priority < levels[level]) {
          return;
        }
        const entry = { ...fields, timestamp: clock().toISOString(), level: name, event };
        const json = JSON.stringify(entry, (key, value) =>
          secretKeys.has(key.toLowerCase()) ? '[REDACTED]' : value,
        );
        output.write(json + '\n');
      },
    ]),
  );
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
}) {
  return (req, res, next) => {
    const requestId = createRequestId();
    const start = clock();
    res.set('X-Request-Id', requestId);
    res.once('finish', () => {
      logger.info('http_request', {
        requestId,
        method: req.method,
        path: req.originalUrl.split('?', 1)[0],
        status: res.statusCode,
        durationMs: clock() - start,
      });
    });
    next();
  };
}
