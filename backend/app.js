'use strict';

const express = require('express');
const morgan = require('morgan');
const {
  helmetMiddleware,
  corsMiddleware,
  rateLimitMiddleware
} = require('./middlewares/security');
const errorHandler = require('./middlewares/errorHandler');
const ApiError = require('./utils/ApiError');
const env = require('./config/env');

const authRoutes = require('./routes/authRoutes');
const medicoRoutes = require('./routes/medicoRoutes');
const registroRoutes = require('./routes/registroRoutes');
const catalogoRoutes = require('./routes/catalogoRoutes');

const app = express();

// --- Seguridad y utilidades base ---
app.disable('x-powered-by');
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(rateLimitMiddleware);
app.use(express.json({ limit: '100kb' })); // límite defensivo contra payloads abusivos
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// --- Rutas de salud ---
app.get('/api/health', (req, res) => res.json({ status: 'ok', entorno: env.nodeEnv }));

// --- Rutas de negocio ---
app.use('/api/auth', authRoutes);
app.use('/api/medicos', medicoRoutes);
app.use('/api/registros', registroRoutes);
app.use('/api/catalogos', catalogoRoutes);

// --- 404 ---
app.use((req, res, next) => next(ApiError.notFound('Ruta no encontrada.')));

// --- Manejo central de errores (siempre al final) ---
app.use(errorHandler);

module.exports = app;
