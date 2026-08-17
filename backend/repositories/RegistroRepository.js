'use strict';

const Database = require('../config/database');
const RegistroAcceso = require('../models/RegistroAcceso');

const SELECT_BASE = `
  SELECT
    ra.id_registro, ra.id_medico,
    CONCAT(m.nombres, ' ', m.apellidos) AS nombre_completo,
    ra.tipo_movimiento, ra.fecha_hora,
    ra.id_turno, tur.nombre AS turno,
    ra.observaciones, ra.registrado_por, ra.creado_en
  FROM registros_acceso ra
  JOIN medicos m       ON m.id_medico = ra.id_medico
  LEFT JOIN turnos tur ON tur.id_turno = ra.id_turno
`;

/**
 * RegistroRepository
 * Acceso a datos exclusivo de la tabla `registros_acceso`.
 * Todas las consultas usan parámetros enlazados.
 */
class RegistroRepository {
  #db;

  constructor() {
    this.#db = Database.getInstance();
  }

  async findUltimoMovimiento(idMedico) {
    const rows = await this.#db.query(
      `SELECT tipo_movimiento FROM registros_acceso
       WHERE id_medico = ? ORDER BY fecha_hora DESC, id_registro DESC LIMIT 1`,
      [idMedico]
    );
    return rows.length ? rows[0].tipo_movimiento : null;
  }

  async create({ idMedico, tipoMovimiento, idTurno, observaciones, registradoPor }) {
    const result = await this.#db.query(
      `INSERT INTO registros_acceso (id_medico, tipo_movimiento, id_turno, observaciones, registrado_por)
       VALUES (?, ?, ?, ?, ?)`,
      [idMedico, tipoMovimiento, idTurno || null, observaciones || null, registradoPor || null]
    );
    return this.findById(result.insertId);
  }

  async findById(id) {
    const rows = await this.#db.query(`${SELECT_BASE} WHERE ra.id_registro = ?`, [id]);
    return rows.length ? RegistroAcceso.fromRow(rows[0]) : null;
  }

  async findAll({ idMedico, tipoMovimiento, desde, hasta, page, pageSize }) {
    const condiciones = [];
    const params = [];

    if (idMedico) {
      condiciones.push('ra.id_medico = ?');
      params.push(idMedico);
    }
    if (tipoMovimiento) {
      condiciones.push('ra.tipo_movimiento = ?');
      params.push(tipoMovimiento);
    }
    if (desde) {
      condiciones.push('ra.fecha_hora >= ?');
      params.push(desde);
    }
    if (hasta) {
      condiciones.push('ra.fecha_hora <= ?');
      params.push(hasta);
    }

    const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    const limit = Math.max(1, Math.min(Number(pageSize) || 20, 100));
    const offset = Math.max(0, (Number(page) || 1) - 1) * limit;

    // Ver nota en MedicoRepository: LIMIT/OFFSET se interpolan (ya
    // validados como Number) en vez de usar "?" por el bug de mysql2
    // con placeholders en sentencias preparadas para LIMIT/OFFSET.
    const rows = await this.#db.query(
      `${SELECT_BASE} ${where} ORDER BY ra.fecha_hora DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    const [{ total }] = await this.#db.query(
      `SELECT COUNT(*) AS total FROM registros_acceso ra ${where}`,
      params
    );

    return { data: RegistroAcceso.fromRows(rows), total, page: Number(page) || 1, pageSize: limit };
  }

  async delete(id) {
    await this.#db.query('DELETE FROM registros_acceso WHERE id_registro = ?', [id]);
  }

  async findEstadoActual() {
    const rows = await this.#db.query('SELECT * FROM vw_estado_actual_medicos');
    return rows;
  }
}

module.exports = RegistroRepository;
