'use strict';

const MedicoService = require('../services/MedicoService');
const asyncHandler = require('../utils/asyncHandler');

/**
 * MedicoController
 * Traduce peticiones HTTP hacia llamadas al servicio de dominio y
 * formatea las respuestas. No contiene SQL ni reglas de negocio.
 */
class MedicoController {
  #service;

  constructor() {
    this.#service = new MedicoService();

    // Enlaza "this" para poder pasar los métodos directo a express.Router
    this.listar = asyncHandler(this.listar.bind(this));
    this.obtener = asyncHandler(this.obtener.bind(this));
    this.crear = asyncHandler(this.crear.bind(this));
    this.actualizar = asyncHandler(this.actualizar.bind(this));
    this.desactivar = asyncHandler(this.desactivar.bind(this));
    this.eliminar = asyncHandler(this.eliminar.bind(this));
  }

  async listar(req, res) {
    const { estado, texto, idDepartamento, idEspecialidad, page, pageSize } = req.query;
    const resultado = await this.#service.listar({
      estado, texto, idDepartamento, idEspecialidad, page, pageSize
    });
    res.json(resultado);
  }

  async obtener(req, res) {
    const medico = await this.#service.obtener(req.params.id);
    res.json(medico);
  }

  async crear(req, res) {
    const medico = await this.#service.crear(req.body);
    res.status(201).json(medico);
  }

  async actualizar(req, res) {
    const medico = await this.#service.actualizar(req.params.id, req.body);
    res.json(medico);
  }

  async desactivar(req, res) {
    const medico = await this.#service.desactivar(req.params.id);
    res.json(medico);
  }

  async eliminar(req, res) {
    await this.#service.eliminar(req.params.id);
    res.status(204).send();
  }
}

module.exports = new MedicoController();
