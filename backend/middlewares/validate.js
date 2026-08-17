'use strict';

const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Recolecta los resultados de las reglas de express-validator declaradas
 * en la ruta y, si hay errores, corta la petición con un 400 explícito
 * antes de que llegue a tocar la base de datos.
 */
function validar(req, res, next) {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    const detalles = errores.array().map((e) => ({ campo: e.path, mensaje: e.msg }));
    return next(ApiError.badRequest('Datos de entrada inválidos.', detalles));
  }
  return next();
}

module.exports = validar;
