const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('./connection');

async function migrate() {
  const directory = path.resolve(__dirname, '../../db/migrations');
  const names = (await fs.readdir(directory)).filter((name) => name.endsWith('.sql')).sort();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(421, 2)');
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const applied = await client.query('SELECT name FROM schema_migrations');
    const completed = new Set(applied.rows.map((row) => row.name));

    for (const name of names) {
      if (completed.has(name)) continue;
      const sql = await fs.readFile(path.join(directory, name), 'utf8');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = migrate;

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch(async (error) => {
      console.error('Migration hatası:', error);
      await pool.end();
      process.exitCode = 1;
    });
}
