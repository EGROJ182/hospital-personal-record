'use strict';

/**
 * Envuelve un controlador async y reenvía cualquier excepción al
 * middleware central de manejo de errores (evita try/catch repetido
 * y previene que un error no controlado tumbe el proceso).
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
