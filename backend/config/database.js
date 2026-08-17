'use strict';

const mysql = require('mysql2/promise');
const env = require('./env');

/**
 * Database
 * Implementa el patrón Singleton para exponer un único pool de conexiones
 * reutilizable en toda la aplicación. Usar un pool (en vez de una conexión
 * por petición) evita el agotamiento de conexiones y mejora el rendimiento
 * bajo concurrencia.
 */
class Database {
  static #instance = null;
  #pool;

  constructor() {
    if (Database.#instance) {
      throw new Error('Database ya fue instanciada. Use Database.getInstance().');
    }

    this.#pool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.database,
      waitForConnections: true,
      connectionLimit: env.db.connectionLimit,
      queueLimit: 0,
      namedPlaceholders: false,
      dateStrings: true,
      // Fuerza el uso de consultas preparadas del lado del cliente por
      // defecto en mysql2; los valores SIEMPRE se envían como parámetros
      // (placeholders "?"), nunca concatenados, previniendo inyección SQL.
      enableKeepAlive: true
    });

    Database.#instance = this;
  }

  static getInstance() {
    if (!Database.#instance) {
      Database.#instance = new Database();
    }
    return Database.#instance;
  }

  /**
   * Ejecuta una consulta parametrizada.
   * @param {string} sql - Sentencia SQL con placeholders "?".
   * @param {Array} params - Valores a enlazar de forma segura.
   */
  async query(sql, params = []) {
    const [rows] = await this.#pool.execute(sql, params);
    return rows;
  }

  /**
   * Entrega una conexión dedicada para ejecutar una transacción manual.
   * El invocador es responsable de liberar la conexión (connection.release()).
   */
  async getConnection() {
    return this.#pool.getConnection();
  }

  async ping() {
    await this.#pool.query('SELECT 1');
    return true;
  }

  async close() {
    await this.#pool.end();
  }
}

module.exports = Database;
