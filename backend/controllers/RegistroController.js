'use strict';

const RegistroService = require('../services/RegistroService');
const asyncHandler = require('../utils/asyncHandler');

class RegistroController {
  #service;

  constructor() {
    this.#service = new RegistroService();

    this.listar = asyncHandler(this.listar.bind(this));
    this.registrar = asyncHandler(this.registrar.bind(this));
    this.eliminar = asyncHandler(this.eliminar.bind(this));
    this.estadoActual = asyncHandler(this.estadoActual.bind(this));
  }

  async listar(req, res) {
    const { idMedico, tipoMovimiento, desde, hasta, page, pageSize } = req.query;
    const resultado = await this.#service.listar({
      idMedico, tipoMovimiento, desde, hasta, page, pageSize
    });
    res.json(resultado);
  }

  async registrar(req, res) {
    const registradoPor = req.user ? req.user.sub : null;
    const registro = await this.#service.registrarMovimiento({ ...req.body, registradoPor });
    res.status(201).json(registro);
  }

  async eliminar(req, res) {
    await this.#service.eliminar(req.params.id);
    res.status(204).send();
  }

  async estadoActual(req, res) {
    const estado = await this.#service.estadoActual();
    res.json(estado);
  }
}

module.exports = new RegistroController();
