'use strict';

const CatalogoService = require('../services/CatalogoService');
const asyncHandler = require('../utils/asyncHandler');

class CatalogoController {
  #service;

  constructor() {
    this.#service = new CatalogoService();
    this.obtenerTodos = asyncHandler(this.obtenerTodos.bind(this));
  }

  async obtenerTodos(req, res) {
    const catalogos = await this.#service.obtenerTodos();
    res.json(catalogos);
  }
}

module.exports = new CatalogoController();
