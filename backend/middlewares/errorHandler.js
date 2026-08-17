'use strict';

const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/**
 * Middleware central de errores. Traduce errores de dominio (ApiError),
 * errores de MySQL (llaves duplicadas, FK, triggers de negocio) y
 * cualquier excepción no prevista, hacia una respuesta JSON consistente
 * SIN filtrar detalles internos (mensajes de motor, rutas, stack) al
 * cliente en producción.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = 'Error interno del servidor.';
  let details = null;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'El registro ya existe (valor duplicado en un campo único).';
  } else if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    statusCode = 409;
    message = 'No es posible eliminar: el registro está referenciado por otros datos.';
  } else if (err.code === 'ER_SIGNAL_EXCEPTION' || err.sqlState === '45000') {
    // Disparado por el TRIGGER trg_valida_secuencia_movimiento
    statusCode = 409;
    message = err.sqlMessage || 'Operación rechazada por una regla de negocio de la base de datos.';
  }

  if (env.nodeEnv !== 'production') {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  res.status(statusCode).json({
    error: message,
    details: details || undefined
  });
}

module.exports = errorHandler;
