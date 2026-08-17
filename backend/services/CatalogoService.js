'use strict';

const CatalogoRepository = require('../repositories/CatalogoRepository');

class CatalogoService {
  #repo;

  constructor() {
    this.#repo = new CatalogoRepository();
  }

  async obtenerTodos() {
    const [departamentos, especialidades, turnos] = await Promise.all([
      this.#repo.listarDepartamentos(),
      this.#repo.listarEspecialidades(),
      this.#repo.listarTurnos()
    ]);
    return { departamentos, especialidades, turnos };
  }
}

module.exports = CatalogoService;
