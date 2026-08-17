'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/AuthController');
const validar = require('../middlewares/validate');
const { authRateLimitMiddleware } = require('../middlewares/security');

const router = Router();

router.post(
  '/login',
  authRateLimitMiddleware,
  [
    body('nombreUsuario').trim().notEmpty().isLength({ max: 50 }),
    body('contrasena').notEmpty().isLength({ min: 6, max: 100 })
  ],
  validar,
  controller.login
);

module.exports = router;
