'use strict';

const { Router } = require('express');
const { body, param, query } = require('express-validator');
const controller = require('../controllers/MedicoController');
const validar = require('../middlewares/validate');
const { autenticar, autorizar } = require('../middlewares/auth');

const router = Router();

const reglasMedico = [
  body('numeroDocumento').trim().notEmpty().isLength({ max: 20 }).matches(/^[A-Za-z0-9-]+$/)
    .withMessage('Documento inválido (solo letras, números y guiones).'),
  body('tipoDocumento').isIn(['CC', 'CE', 'PA', 'TI']),
  body('nombres').trim().notEmpty().isLength({ max: 80 }),
  body('apellidos').trim().notEmpty().isLength({ max: 80 }),
  body('correo').trim().isEmail().withMessage('Correo electrónico inválido.').normalizeEmail(),
  body('telefono').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
  body('registroProfesional').trim().notEmpty().isLength({ max: 30 }),
  body('idEspecialidad').isInt({ min: 1 }),
  body('idDepartamento').isInt({ min: 1 }),
  body('idTurno').optional({ checkFalsy: true }).isInt({ min: 1 })
];

router.use(autenticar);

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('estado').optional().isIn(['ACTIVO', 'INACTIVO'])
  ],
  validar,
  controller.listar
);

router.get('/:id', [param('id').isInt({ min: 1 })], validar, controller.obtener);

router.post('/', autorizar('ADMIN', 'RECEPCION'), reglasMedico, validar, controller.crear);

router.put(
  '/:id',
  autorizar('ADMIN', 'RECEPCION'),
  [param('id').isInt({ min: 1 }), ...reglasMedico, body('estado').isIn(['ACTIVO', 'INACTIVO'])],
  validar,
  controller.actualizar
);

router.patch(
  '/:id/desactivar',
  autorizar('ADMIN'),
  [param('id').isInt({ min: 1 })],
  validar,
  controller.desactivar
);

router.delete(
  '/:id',
  autorizar('ADMIN'),
  [param('id').isInt({ min: 1 })],
  validar,
  controller.eliminar
);

module.exports = router;
