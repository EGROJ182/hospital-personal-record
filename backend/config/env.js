'use strict';

require('dotenv').config();

/**
 * Configuración centralizada de entorno.
 * Falla rápido (fail-fast) si falta una variable crítica de seguridad,
 * en lugar de arrancar el servidor en un estado inseguro.
 */
const REQUIRED_IN_PRODUCTION = ['JWT_SECRET', 'DB_PASSWORD'];

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5500',

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'hospital_app',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hospital_control',
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-not-for-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  },

  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 200
  }
};

if (env.nodeEnv === 'production') {
  const missing = REQUIRED_IN_PRODUCTION.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno obligatorias en producción: ${missing.join(', ')}`
    );
  }
}

module.exports = env;
