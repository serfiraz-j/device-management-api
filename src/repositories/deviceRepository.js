const pool = require('../db/connection');

async function findAll() {
  const result = await pool.query('SELECT * FROM devices ORDER BY id ASC');

  return result.rows;
}

async function findBySerialNumber(serialNumber) {
  const result = await pool.query('SELECT * FROM devices WHERE serial_number = $1', [serialNumber]);
  return result.rows;
}

async function findById(id) {
  const result = await pool.query('SELECT * FROM devices WHERE id = $1', [id]);

  return result.rows[0] ?? null;
}

async function create(device) {
  const sql = `
    INSERT INTO devices (
      name,
      serial_number,
      status,
      battery,
      last_seen,
      family
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;

  const values = [
    device.name,
    device.serialNumber,
    device.status,
    device.battery ?? null,
    device.lastSeen ?? null,
    device.family ?? null,
  ];

  const result = await pool.query(sql, values);

  return result.rows[0];
}

async function update(id, device) {
  const sql = `
  UPDATE devices
  SET
  name = $2,
  serial_number = $3,
  status = $4,
  battery = $5,
  last_seen = $6,
  family = CASE WHEN $8::boolean THEN $7::text ELSE family END,
  updated_at = NOW()
  WHERE id = $1
  RETURNING *
  `;

  const values = [
    id,
    device.name,
    device.serialNumber,
    device.status,
    device.battery,
    device.lastSeen,
    device.family ?? null,
    Object.prototype.hasOwnProperty.call(device, 'family'),
  ];

  const result = await pool.query(sql, values);

  return result.rows[0] ?? null;
}

const patchColumns = {
  name: 'name',
  serialNumber: 'serial_number',
  status: 'status',
  battery: 'battery',
  lastSeen: 'last_seen',
  family: 'family',
};

async function patch(id, changes) {
  const fields = Object.entries(changes);
  const values = [id];
  const assignments = fields.map(([field, value]) => {
    values.push(value);
    return `${patchColumns[field]} = \${values.length}`;
  });
  const sql = `UPDATE devices SET ${assignments.join(', ')}, updated_at = NOW()
    WHERE id = $1 RETURNING *`;
  const result = await pool.query(sql, values);
  return result.rows[0] ?? null;
}

async function remove(id) {
  const result = await pool.query('DELETE FROM devices WHERE id = $1 RETURNING id', [id]);

  return result.rowCount > 0;
}

module.exports = { findAll, findBySerialNumber, findById, create, update, patch, remove };
