const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const base = process.env.TEST_BASE_URL;
if (!base) throw new Error('TEST_BASE_URL gerekli');

async function request(path, method = 'GET', payload) {
  const response = await fetch(base + path, {
    method,
    ...(payload === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
  });
  return { status: response.status, body: await response.json() };
}

async function createDevice(fields = {}) {
  const serialNumber = 'STAGE4-' + randomUUID().replace(/-/g, '').toUpperCase();
  const result = await request('/devices', 'POST', {
    name: 'Stage Four Test Device',
    serialNumber,
    status: 'ACTIVE',
    ...fields,
  });
  assert.equal(result.status, 201);
  return result.body;
}

async function remove(id) {
  await fetch(base + '/devices/' + id, { method: 'DELETE' });
}

test('family alanı POST ile kaydedilir ve GET ile okunur', async () => {
  const device = await createDevice({ family: 'container' });
  try {
    assert.equal(device.family, 'container');
    const found = await request('/devices/' + device.id);
    assert.equal(found.body.family, 'container');
  } finally {
    await remove(device.id);
  }
});

test('geçersiz family reddedilir', async () => {
  const serialNumber = 'STAGE4-' + randomUUID().replace(/-/g, '').toUpperCase();
  const result = await request('/devices', 'POST', {
    name: 'Stage Four Test Device',
    serialNumber,
    family: 'unknown',
  });
  assert.equal(result.status, 400);
});

test('PATCH yalnız gönderilen alanları değiştirir', async () => {
  const d = await createDevice({ family: 'ventilator', battery: 80 });
  try {
    const updated = await request('/devices/' + d.id, 'PATCH', {
      battery: 35,
      lastSeen: '2026-12-01T08:00:00Z',
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.battery, 35);
    assert.equal(updated.body.family, 'ventilator');
    assert.equal(updated.body.status, 'ACTIVE');
    assert.equal(updated.body.serialNumber, d.serialNumber);
    assert.equal(updated.body.lastSeen, '2026-12-01T08:00:00.000Z');
  } finally {
    await remove(d.id);
  }
});

test('PATCH family alanını null yapabilir', async () => {
  const d = await createDevice({ family: 'container' });
  try {
    const result = await request('/devices/' + d.id, 'PATCH', { family: null });
    assert.equal(result.status, 200);
    assert.equal(result.body.family, null);
  } finally {
    await remove(d.id);
  }
});

test('PATCH boş ve tanımsız alanları reddeder', async () => {
  const d = await createDevice();
  try {
    for (const payload of [
      {},
      { unsupported: 1 },
      { battery: 20, unknown: 1 },
      { family: 'invalid' },
    ]) {
      const response = await request('/devices/' + d.id, 'PATCH', payload);
      assert.equal(response.status, 400);
      assert.equal(response.body.error.code, 'VALIDATION_ERROR');
    }
  } finally {
    await remove(d.id);
  }
});

test('PATCH bulunamayan ID için 404 döndürür', async () => {
  const response = await request('/devices/2147483647', 'PATCH', { battery: 25 });
  assert.equal(response.status, 404);
});

test('GET serialNumber filtresi düz dizi döndürür', async () => {
  const d = await createDevice({ family: 'container' });
  try {
    const found = await request('/devices?serialNumber=' + d.serialNumber);
    assert.equal(found.status, 200);
    assert.ok(Array.isArray(found.body));
    assert.equal(found.body.length, 1);
    assert.equal(found.body[0].id, d.id);
    const missing = await request('/devices?serialNumber=UNKNOWN-123456789');
    assert.deepEqual(missing.body, []);
  } finally {
    await remove(d.id);
  }
});

test('GET filtresinde yanlış biçim reddedilir', async () => {
  const result = await request('/devices?serialNumber=bad%20serial');
  assert.equal(result.status, 400);
});

test('eski PUT çağrısı family bilgisini korur', async () => {
  const d = await createDevice({ family: 'container' });
  try {
    const updated = await request('/devices/' + d.id, 'PUT', {
      name: d.name,
      serialNumber: d.serialNumber,
      status: 'MAINTENANCE',
      battery: 77,
      lastSeen: null,
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.family, 'container');
  } finally {
    await remove(d.id);
  }
});
