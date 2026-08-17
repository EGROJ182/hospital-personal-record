'use strict';

const MedicoRepository = require('../repositories/MedicoRepository');
const ApiError = require('../utils/ApiError');

/**
 * MedicoService
 * Orquesta las reglas de negocio del CRUD de médicos. La capa de
 * controladores nunca habla directamente con el repositorio: siempre
 * pasa por aquí, que es donde vive la lógica de dominio.
 */
class MedicoService {
  #repo;

  constructor() {
    this.#repo = new MedicoRepository();
  }

  async listar(filtros) {
    return this.#repo.findAll(filtros);
  }

  async obtener(id) {
    const medico = await this.#repo.findById(id);
    if (!medico) throw ApiError.notFound(`No existe un médico con id ${id}.`);
    return medico;
  }

  async crear(datos) {
    const existente = await this.#repo.findByDocumento(datos.numeroDocumento);
    if (existente) {
      throw ApiError.conflict('Ya existe un médico registrado con ese número de documento.');
    }
    return this.#repo.create(datos);
  }

  async actualizar(id, datos) {
    await this.obtener(id); // valida existencia (404 si no existe)
    return this.#repo.update(id, datos);
  }

  async desactivar(id) {
    await this.obtener(id);
    return this.#repo.softDelete(id);
  }

  async eliminar(id) {
    await this.obtener(id);
    await this.#repo.delete(id);
  }
}

module.exports = MedicoService;
