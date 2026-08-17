'use strict';

const RegistroRepository = require('../repositories/RegistroRepository');
const MedicoRepository = require('../repositories/MedicoRepository');
const ApiError = require('../utils/ApiError');

/**
 * RegistroService
 * Contiene la regla de negocio central del sistema: un médico no puede
 * registrar dos "INGRESO" consecutivos ni dos "SALIDA" consecutivas.
 * Esta validación se hace aquí (rápida, con mensaje claro para la UI)
 * y también existe como TRIGGER en la base de datos como segunda
 * barrera de defensa en profundidad, por si el dato llega por otra vía.
 */
class RegistroService {
  #repo;
  #medicoRepo;

  constructor() {
    this.#repo = new RegistroRepository();
    this.#medicoRepo = new MedicoRepository();
  }

  async registrarMovimiento({ idMedico, tipoMovimiento, idTurno, observaciones, registradoPor }) {
    const medico = await this.#medicoRepo.findById(idMedico);
    if (!medico) throw ApiError.notFound(`No existe un médico con id ${idMedico}.`);
    if (medico.estado !== 'ACTIVO') {
      throw ApiError.conflict('No se pueden registrar movimientos de un médico inactivo.');
    }

    const ultimoMovimiento = await this.#repo.findUltimoMovimiento(idMedico);
    if (ultimoMovimiento === tipoMovimiento) {
      const accionEsperada = tipoMovimiento === 'INGRESO' ? 'SALIDA' : 'INGRESO';
      throw ApiError.conflict(
        `El médico ya tiene "${tipoMovimiento}" como último movimiento. Se esperaba "${accionEsperada}".`
      );
    }

    return this.#repo.create({ idMedico, tipoMovimiento, idTurno, observaciones, registradoPor });
  }

  async listar(filtros) {
    return this.#repo.findAll(filtros);
  }

  async eliminar(id) {
    const registro = await this.#repo.findById(id);
    if (!registro) throw ApiError.notFound(`No existe un registro con id ${id}.`);
    await this.#repo.delete(id);
  }

  async estadoActual() {
    return this.#repo.findEstadoActual();
  }
}

module.exports = RegistroService;
