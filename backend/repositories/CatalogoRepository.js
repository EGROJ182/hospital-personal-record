'use strict';

const Database = require('../config/database');

/**
 * CatalogoRepository
 * Acceso de solo lectura a las tablas de catálogo que alimentan los
 * combos (select) de la interfaz: departamentos, especialidades, turnos.
 */
class CatalogoRepository {
  #db;

  constructor() {
    this.#db = Database.getInstance();
  }

  async listarDepartamentos() {
    return this.#db.query(
      'SELECT id_departamento, nombre, ubicacion FROM departamentos WHERE estado = 1 ORDER BY nombre'
    );
  }

  async listarEspecialidades() {
    return this.#db.query(
      'SELECT id_especialidad, nombre FROM especialidades ORDER BY nombre'
    );
  }

  async listarTurnos() {
    return this.#db.query(
      'SELECT id_turno, nombre, hora_inicio, hora_fin FROM turnos ORDER BY hora_inicio'
    );
  }
}

module.exports = CatalogoRepository;
