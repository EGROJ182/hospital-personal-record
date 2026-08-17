'use strict';

const Database = require('../config/database');
const Medico = require('../models/Medico');

const SELECT_BASE = `
  SELECT
    m.id_medico, m.numero_documento, m.tipo_documento, m.nombres, m.apellidos,
    m.correo, m.telefono, m.registro_profesional,
    m.id_especialidad, esp.nombre AS especialidad,
    m.id_departamento, dep.nombre AS departamento,
    m.id_turno, tur.nombre AS turno,
    m.estado, m.creado_en, m.actualizado_en
  FROM medicos m
  JOIN especialidades esp ON esp.id_especialidad = m.id_especialidad
  JOIN departamentos  dep ON dep.id_departamento = m.id_departamento
  LEFT JOIN turnos    tur ON tur.id_turno = m.id_turno
`;

/**
 * MedicoRepository
 * Responsable exclusivamente del acceso a datos de la tabla `medicos`.
 * Toda entrada de usuario viaja como parámetro enlazado ("?"), nunca
 * concatenada dentro del SQL, lo que elimina la superficie de
 * inyección SQL en esta capa.
 */
class MedicoRepository {
  #db;

  constructor() {
    this.#db = Database.getInstance();
  }

  async findAll({ estado, texto, idDepartamento, idEspecialidad, page, pageSize }) {
    const condiciones = [];
    const params = [];

    if (estado) {
      condiciones.push('m.estado = ?');
      params.push(estado);
    }
    if (idDepartamento) {
      condiciones.push('m.id_departamento = ?');
      params.push(idDepartamento);
    }
    if (idEspecialidad) {
      condiciones.push('m.id_especialidad = ?');
      params.push(idEspecialidad);
    }
    if (texto) {
      condiciones.push(
        '(m.nombres LIKE ? OR m.apellidos LIKE ? OR m.numero_documento LIKE ? OR m.registro_profesional LIKE ?)'
      );
      const like = `%${texto}%`;
      params.push(like, like, like, like);
    }

    const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    const limit = Math.max(1, Math.min(Number(pageSize) || 20, 100));
    const offset = Math.max(0, (Number(page) || 1) - 1) * limit;

    // LIMIT/OFFSET se interpolan directamente (no como "?"): mysql2 falla
    // con sentencias preparadas al enlazar placeholders en LIMIT/OFFSET
    // (error "Incorrect arguments to mysqld_stmt_execute"). Es seguro
    // porque limit/offset ya fueron forzados a Number y acotados arriba,
    // nunca contienen texto proveniente directamente del usuario.
    const rows = await this.#db.query(
      `${SELECT_BASE} ${where} ORDER BY m.apellidos, m.nombres LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    const [{ total }] = await this.#db.query(
      `SELECT COUNT(*) AS total FROM medicos m ${where}`,
      params
    );

    return { data: Medico.fromRows(rows), total, page: Number(page) || 1, pageSize: limit };
  }

  async findById(id) {
    const rows = await this.#db.query(`${SELECT_BASE} WHERE m.id_medico = ?`, [id]);
    return rows.length ? Medico.fromRow(rows[0]) : null;
  }

  async findByDocumento(numeroDocumento) {
    const rows = await this.#db.query(
      `${SELECT_BASE} WHERE m.numero_documento = ?`,
      [numeroDocumento]
    );
    return rows.length ? Medico.fromRow(rows[0]) : null;
  }

  async create(datos) {
    const {
      numeroDocumento, tipoDocumento, nombres, apellidos, correo, telefono,
      registroProfesional, idEspecialidad, idDepartamento, idTurno
    } = datos;

    const result = await this.#db.query(
      `INSERT INTO medicos
        (numero_documento, tipo_documento, nombres, apellidos, correo, telefono,
         registro_profesional, id_especialidad, id_departamento, id_turno)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        numeroDocumento, tipoDocumento, nombres, apellidos, correo, telefono || null,
        registroProfesional, idEspecialidad, idDepartamento, idTurno || null
      ]
    );

    return this.findById(result.insertId);
  }

  async update(id, datos) {
    const {
      numeroDocumento, tipoDocumento, nombres, apellidos, correo, telefono,
      registroProfesional, idEspecialidad, idDepartamento, idTurno, estado
    } = datos;

    await this.#db.query(
      `UPDATE medicos SET
         numero_documento = ?, tipo_documento = ?, nombres = ?, apellidos = ?,
         correo = ?, telefono = ?, registro_profesional = ?,
         id_especialidad = ?, id_departamento = ?, id_turno = ?, estado = ?
       WHERE id_medico = ?`,
      [
        numeroDocumento, tipoDocumento, nombres, apellidos, correo, telefono || null,
        registroProfesional, idEspecialidad, idDepartamento, idTurno || null,
        estado, id
      ]
    );

    return this.findById(id);
  }

  async softDelete(id) {
    await this.#db.query('UPDATE medicos SET estado = ? WHERE id_medico = ?', ['INACTIVO', id]);
    return this.findById(id);
  }

  async delete(id) {
    await this.#db.query('DELETE FROM medicos WHERE id_medico = ?', [id]);
  }
}

module.exports = MedicoRepository;
