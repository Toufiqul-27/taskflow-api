import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

test('tasks persist across login, pagination, updates and deletion', async () => {
  const credentials = { email: randomUUID() + '@example.test', password: randomUUID() };
  let token;
  async function request(method, path, status, body) {
    const response = await fetch('http://127.0.0.1:4000/api/' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body)
    });
    assert.equal(response.status, status, method + ' ' + path);
    if (status !== 204) return response.json();
  }

  await request('POST', 'auth/register', 201, { name: 'Integration User', ...credentials });
  ({ token } = await request('POST', 'auth/login', 200, credentials));
  const first = await request('POST', 'tasks', 201, { title: 'Write outline' });
  const second = await request('POST', 'tasks', 201, { title: 'Review outline' });

  const page = await request('GET', 'tasks?page=2&limit=1', 200);
  assert.deepEqual(page.pagination, { page: 2, limit: 1, total: 2, pages: 2 });
  assert.deepEqual(page.items.map(task => task.id), [first.id]);
  await request('PATCH', 'tasks/' + second.id, 200, { status: 'DONE' });
  const done = await request('GET', 'tasks?status=DONE', 200);
  assert.deepEqual(done.items.map(task => task.id), [second.id]);
  await request('DELETE', 'tasks/' + first.id, 204);
  await request('GET', 'tasks/' + first.id, 404);
});
