const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const url = process.env.TEST_BASE_URL + '/devices';

test('liste filtreleri, sıralama ve boş sayfada toplam', async () => {
  const key = randomUUID().toUpperCase();
  const ids = [];
  try {
    for (const day of [1, 2]) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test ' + key,
          serialNumber: 'ROW-' + randomUUID().toUpperCase(),
          family: 'container',
          status: 'ACTIVE',
          lastSeen: `2026-01-0${day}T00:00:00Z`,
        }),
      });
      assert.equal(response.status, 201);
      const created = await response.json();
      ids.push(created.id);
      const match = await fetch(url + '?search=' + created.serialNumber.slice(4));
      assert.equal(match.headers.get('x-total-count'), '1');
    }
    const query =
      '?family=container&status=ACTIVE&sort=lastSeen&limit=1&search=' + key.toLowerCase();
    for (const offset of [0, 1, 2]) {
      const res = await fetch(url + query + '&offset=' + offset);
      assert.equal(res.headers.get('x-total-count'), '2');
      const rows = await res.json();
      assert.deepEqual(
        rows.map((row) => row.id),
        ids
          .slice()
          .reverse()
          .slice(offset, offset + 1),
      );
    }
  } finally {
    for (const id of ids) await fetch(url + '/' + id, { method: 'DELETE' });
  }
});

test('geçersiz liste parametreleri reddedilir', async () => {
  for (const query of ['limit=201', 'limit=0', 'offset=-1', 'family=x', 'sort=x', 'status=X']) {
    assert.equal((await fetch(url + '?' + query)).status, 400);
  }
});
