'use strict';

const { Router } = require('express');
const { body, param, query } = require('express-validator');
const controller = require('../controllers/RegistroController');
const validar = require('../middlewares/validate');
const { autenticar } = require('../middlewares/auth');

const router = Router();

router.use(autenticar);

router.get(
  '/',
  [
    query('idMedico').optional().isInt({ min: 1 }),
    query('tipoMovimiento').optional().isIn(['INGRESO', 'SALIDA']),
    query('desde').optional().isISO8601(),
    query('hasta').optional().isISO8601(),
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 })
  ],
  validar,
  controller.listar
);

router.get('/estado-actual', controller.estadoActual);

router.post(
  '/',
  [
    body('idMedico').isInt({ min: 1 }),
    body('tipoMovimiento').isIn(['INGRESO', 'SALIDA']),
    body('idTurno').optional({ checkFalsy: true }).isInt({ min: 1 }),
    body('observaciones').optional({ checkFalsy: true }).trim().isLength({ max: 255 })
  ],
  validar,
  controller.registrar
);

router.delete('/:id', [param('id').isInt({ min: 1 })], validar, controller.eliminar);

module.exports = router;
