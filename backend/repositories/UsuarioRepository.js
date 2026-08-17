'use strict';

const Database = require('../config/database');

/**
 * UsuarioRepository
 * Acceso de datos para las cuentas de acceso (login).
 */
class UsuarioRepository {
  #db;

  constructor() {
    this.#db = Database.getInstance();
  }

  async findByUsername(nombreUsuario) {
    const rows = await this.#db.query(
      `SELECT id_usuario, nombre_usuario, contrasena_hash, rol, id_medico, estado
       FROM usuarios WHERE nombre_usuario = ? AND estado = 1`,
      [nombreUsuario]
    );
    return rows.length ? rows[0] : null;
  }
}

module.exports = UsuarioRepository;
