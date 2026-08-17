'use strict';

/**
 * Entidad de dominio: Registro de Acceso (ingreso/salida).
 */
class RegistroAcceso {
  constructor({
    id_registro,
    id_medico,
    nombre_completo,
    tipo_movimiento,
    fecha_hora,
    id_turno,
    turno,
    observaciones,
    registrado_por,
    creado_en
  }) {
    this.id = id_registro;
    this.idMedico = id_medico;
    this.nombreCompleto = nombre_completo;
    this.tipoMovimiento = tipo_movimiento;
    this.fechaHora = fecha_hora;
    this.idTurno = id_turno;
    this.turno = turno;
    this.observaciones = observaciones;
    this.registradoPor = registrado_por;
    this.creadoEn = creado_en;
  }

  static fromRow(row) {
    return new RegistroAcceso(row);
  }

  static fromRows(rows) {
    return rows.map(RegistroAcceso.fromRow);
  }
}

module.exports = RegistroAcceso;
