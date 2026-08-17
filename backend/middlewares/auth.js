'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

/**
 * Verifica el token JWT enviado en el header Authorization: Bearer <token>.
 * Adjunta el usuario decodificado a req.user para uso posterior.
 */
function autenticar(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(ApiError.unauthorized('Token de autenticación no proporcionado.'));
  }

  try {
    const payload = jwt.verify(token, env.jwt.secret);
    req.user = payload;
    return next();
  } catch (error) {
    return next(ApiError.unauthorized('Token inválido o expirado.'));
  }
}

/**
 * Middleware factory: exige que el usuario autenticado tenga uno de los
 * roles permitidos (control de acceso basado en roles - RBAC).
 */
function autorizar(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!rolesPermitidos.includes(req.user.rol)) {
      return next(ApiError.forbidden('Su rol no tiene permisos para esta acción.'));
    }
    return next();
  };
}

module.exports = { autenticar, autorizar };
