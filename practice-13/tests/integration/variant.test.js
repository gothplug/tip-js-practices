import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

test('вариант 4: PATCH снимает отметку completed и сохраняет остальные поля', async () => {
  const store = createFakeStore();
  const before = await store.getTask(1);
  assert.equal(before.completed, true);

  const server = await startServer(createApp({ store }));
  try {
    const answer = await request(server.origin, '/api/tasks/1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: false }),
    });
    assert.equal(answer.response.status, 200);
    const expected = { ...before, completed: false };
    assert.deepEqual(answer.body, { data: expected });
    const read = await request(server.origin, '/api/tasks/1');
    assert.equal(read.response.status, 200);
    assert.deepEqual(read.body, { data: expected });
  } finally {
    await server.close();
  }
});
