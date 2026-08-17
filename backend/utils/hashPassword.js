'use strict';

/**
 * Utilidad de línea de comandos para generar el hash bcrypt de una
 * contraseña, útil para crear usuarios manualmente en la base de datos.
 * Uso: node utils/hashPassword.js "MiClaveSegura123!"
 */
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

async function main() {
  const plainPassword = process.argv[2];

  if (!plainPassword) {
    console.error('Uso: node utils/hashPassword.js "<contraseña>"');
    process.exit(1);
  }

  const hash = await bcrypt.hash(plainPassword, SALT_ROUNDS);
  console.log(hash);
}

main();
