const app = require('./app');
const config = require('./config');
const pool = require('./db/connection');
const migrate = require('./db/migrate');
const { logger } = require('./middleware/requestLogger');

let server;
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Kapanis sinyali alindi');

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      logger.info('HTTP sunucusu kapatildi');
    }
    await pool.end();
    logger.info('PostgreSQL baglanti havuzu kapatildi');
    process.exitCode = 0;
  } catch (error) {
    logger.error({ err: error }, 'Kapanis sirasinda hata olustu');
    process.exitCode = 1;
  }
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

async function start() {
  try {
    await migrate();
    if (shuttingDown) return;
    server = app.listen(config.port, () => {
      logger.info({ port: config.port }, 'Sunucu baslatildi');
    });
  } catch (error) {
    logger.error({ err: error }, 'Veritabani migration veya sunucu hatasi');
    process.exitCode = 1;
    await pool.end();
  }
}

void start();
