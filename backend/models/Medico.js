'use strict';

/**
 * Entidad de dominio: Médico.
 * Encapsula la forma de los datos y una fábrica para mapear filas
 * crudas de MySQL hacia un objeto de dominio consistente.
 */
class Medico {
  constructor({
    id_medico,
    numero_documento,
    tipo_documento,
    nombres,
    apellidos,
    correo,
    telefono,
    registro_profesional,
    id_especialidad,
    especialidad,
    id_departamento,
    departamento,
    id_turno,
    turno,
    estado,
    creado_en,
    actualizado_en
  }) {
    this.id = id_medico;
    this.numeroDocumento = numero_documento;
    this.tipoDocumento = tipo_documento;
    this.nombres = nombres;
    this.apellidos = apellidos;
    this.nombreCompleto = `${nombres} ${apellidos}`;
    this.correo = correo;
    this.telefono = telefono;
    this.registroProfesional = registro_profesional;
    this.idEspecialidad = id_especialidad;
    this.especialidad = especialidad;
    this.idDepartamento = id_departamento;
    this.departamento = departamento;
    this.idTurno = id_turno;
    this.turno = turno;
    this.estado = estado;
    this.creadoEn = creado_en;
    this.actualizadoEn = actualizado_en;
  }

  static fromRow(row) {
    return new Medico(row);
  }

  static fromRows(rows) {
    return rows.map(Medico.fromRow);
  }
}

module.exports = Medico;
