'use strict';

const { Router } = require('express');
const controller = require('../controllers/CatalogoController');
const { autenticar } = require('../middlewares/auth');

const router = Router();

router.get('/', autenticar, controller.obtenerTodos);

module.exports = router;
