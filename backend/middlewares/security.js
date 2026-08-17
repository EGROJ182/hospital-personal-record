'use strict';

const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/**
 * Cabeceras de seguridad HTTP estándar (X-Content-Type-Options,
 * X-Frame-Options, Content-Security-Policy básica, etc.).
 */
const helmetMiddleware = helmet({
  crossOriginResourcePolicy: { policy: 'same-site' }
});

/**
 * CORS restringido a un origen explícito configurado por entorno,
 * en vez de "*", para reducir la superficie de ataque.
 */
const corsMiddleware = cors({
  origin: env.corsOrigin,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
});

/**
 * Límite de peticiones por IP para mitigar fuerza bruta y abuso de la API.
 */
const rateLimitMiddleware = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Intente nuevamente más tarde.' }
});

/**
 * Límite más estricto específico para el endpoint de autenticación.
 */
const authRateLimitMiddleware = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos de inicio de sesión. Intente más tarde.' }
});

module.exports = {
  helmetMiddleware,
  corsMiddleware,
  rateLimitMiddleware,
  authRateLimitMiddleware
};
