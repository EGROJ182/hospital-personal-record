'use strict';

const AuthService = require('../services/AuthService');
const asyncHandler = require('../utils/asyncHandler');

class AuthController {
  #service;

  constructor() {
    this.#service = new AuthService();
    this.login = asyncHandler(this.login.bind(this));
  }

  async login(req, res) {
    const { nombreUsuario, contrasena } = req.body;
    const resultado = await this.#service.login(nombreUsuario, contrasena);
    res.json(resultado);
  }
}

module.exports = new AuthController();
