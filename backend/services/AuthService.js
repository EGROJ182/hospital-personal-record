'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UsuarioRepository = require('../repositories/UsuarioRepository');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/**
 * AuthService
 * Verifica credenciales con bcrypt (nunca compara contraseñas en texto
 * plano) y emite un JWT firmado con los datos mínimos necesarios.
 */
class AuthService {
  #repo;

  constructor() {
    this.#repo = new UsuarioRepository();
  }

  async login(nombreUsuario, contrasena) {
    const usuario = await this.#repo.findByUsername(nombreUsuario);

    // Mensaje genérico deliberado: no revelar si falló el usuario o la
    // contraseña, para no facilitar enumeración de cuentas.
    if (!usuario) {
      throw ApiError.unauthorized('Usuario o contraseña incorrectos.');
    }

    const esValida = await bcrypt.compare(contrasena, usuario.contrasena_hash);
    if (!esValida) {
      throw ApiError.unauthorized('Usuario o contraseña incorrectos.');
    }

    const payload = {
      sub: usuario.id_usuario,
      nombreUsuario: usuario.nombre_usuario,
      rol: usuario.rol,
      idMedico: usuario.id_medico
    };

    const token = jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });

    return { token, usuario: payload };
  }
}

module.exports = AuthService;
