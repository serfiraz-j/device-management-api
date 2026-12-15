const pool = require('../db/connection');

async function findAll({ serialNumber, status, family, search, sort, limit, offset }) {
  const values = [];
  const filters = [];
  const bind = (value) => '$' + values.push(value);
  if (serialNumber) filters.push('serial_number = ' + bind(serialNumber));
  if (status) filters.push('status = ' + bind(status));
  if (family) filters.push('family = ' + bind(family));
  if (search) {
    const term = bind(search);
    filters.push(
      `(strpos(lower(name), lower(${term})) > 0 OR strpos(lower(serial_number), lower(${term})) > 0)`,
    );
  }
  const where = filters.length ? 'WHERE ' + filters.join(' AND ') : '';
  const order = sort === 'lastSeen' ? 'last_seen DESC NULLS LAST, id ASC' : 'id ASC';
  const sql = `
    SELECT counts.total, page.*
    FROM (SELECT count(*)::int AS total FROM devices ${where}) counts
    LEFT JOIN (
      SELECT * FROM devices ${where}
      ORDER BY ${order} LIMIT ${bind(limit)} OFFSET ${bind(offset)}
    ) page ON true
    ORDER BY ${order}`;
  const result = await pool.query(sql, values);
  return { total: result.rows[0].total, devices: result.rows.filter((row) => row.id !== null) };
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
    return `${patchColumns[field]} = $${values.length}`;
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

module.exports = { findAll, findById, create, update, patch, remove };
