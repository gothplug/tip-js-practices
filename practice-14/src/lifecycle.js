export function createRequestTracker() {
  let active = 0;
  let idle = Promise.resolve();
  let resolveIdle;

  return {
    get active() {
      return active;
    },
    waitForIdle() {
      return idle;
    },
    middleware(_req, res, next) {
      if (active === 0) {
        idle = new Promise((resolve) => {
          resolveIdle = resolve;
        });
      }
      active += 1;
      function complete() {
        res.removeListener('finish', complete);
        res.removeListener('close', complete);
        active -= 1;
        if (active === 0) {
          resolveIdle();
        }
      }
      res.once('finish', complete);
      res.once('close', complete);
      next();
    },
  };
}

export function createShutdown({ server, pool, logger, timeoutMs = 10000, requestTracker }) {
  let pending;

  return function shutdown(signal) {
    if (pending) {
      return pending;
    }

    let timer;
    const timeout = new Promise((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Истекло время завершения работы.')), timeoutMs);
    });
    const closeResources = async () => {
      const closed = new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      await Promise.all([closed, requestTracker?.waitForIdle()]);
      await pool.end();
    };

    pending = Promise.race([Promise.resolve().then(closeResources), timeout])
      .then(() => logger.info('shutdown_complete', { signal }))
      .catch((error) => {
        logger.error('shutdown_failed', { signal });
        throw error;
      })
      .finally(() => clearTimeout(timer));
    return pending;
  };
}
