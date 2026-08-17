'use strict';

const app = require('./app');
const Database = require('./config/database');
const env = require('./config/env');

async function bootstrap() {
  try {
    const db = Database.getInstance();
    await db.ping();
    // eslint-disable-next-line no-console
    console.log('✔ Conexión a MySQL verificada correctamente.');

    const server = app.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`✔ API escuchando en http://localhost:${env.port} [${env.nodeEnv}]`);
    });

    const cierreOrdenado = async (señal) => {
      // eslint-disable-next-line no-console
      console.log(`\n${señal} recibido. Cerrando servidor de forma ordenada...`);
      server.close(async () => {
        await db.close();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => cierreOrdenado('SIGINT'));
    process.on('SIGTERM', () => cierreOrdenado('SIGTERM'));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('✘ No fue posible iniciar la aplicación:', error.message);
    process.exit(1);
  }
}

bootstrap();
