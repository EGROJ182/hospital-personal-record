-- =====================================================================
-- Sistema de Control de Ingresos y Salidas del Personal Médico
-- Motor: MySQL 8.0+
-- Autor: Generado con arquitectura relacional normalizada (3FN)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Base de datos
-- ---------------------------------------------------------------------
DROP DATABASE IF EXISTS hospital_control;
CREATE DATABASE hospital_control
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE hospital_control;

-- ---------------------------------------------------------------------
-- 1. Tabla: departamentos
-- Catálogo de áreas/servicios del hospital (Urgencias, Pediatría, etc.)
-- ---------------------------------------------------------------------
CREATE TABLE departamentos (
    id_departamento     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre              VARCHAR(80)  NOT NULL,
    ubicacion           VARCHAR(120) NULL,
    estado              TINYINT(1)   NOT NULL DEFAULT 1,
    creado_en           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_departamento_nombre (nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. Tabla: especialidades
-- Catálogo de especialidades médicas
-- ---------------------------------------------------------------------
CREATE TABLE especialidades (
    id_especialidad     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre               VARCHAR(80) NOT NULL,
    UNIQUE KEY uq_especialidad_nombre (nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. Tabla: turnos
-- Catálogo de turnos de trabajo (mañana, tarde, noche, 12h, etc.)
-- ---------------------------------------------------------------------
CREATE TABLE turnos (
    id_turno            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre               VARCHAR(40) NOT NULL,
    hora_inicio          TIME NOT NULL,
    hora_fin             TIME NOT NULL,
    UNIQUE KEY uq_turno_nombre (nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. Tabla: medicos
-- Entidad principal del personal médico
-- ---------------------------------------------------------------------
CREATE TABLE medicos (
    id_medico            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    numero_documento     VARCHAR(20)  NOT NULL,
    tipo_documento       ENUM('CC','CE','PA','TI') NOT NULL DEFAULT 'CC',
    nombres              VARCHAR(80)  NOT NULL,
    apellidos            VARCHAR(80)  NOT NULL,
    correo               VARCHAR(120) NOT NULL,
    telefono             VARCHAR(20)  NULL,
    registro_profesional VARCHAR(30)  NOT NULL COMMENT 'Registro médico / tarjeta profesional',
    id_especialidad      INT UNSIGNED NOT NULL,
    id_departamento      INT UNSIGNED NOT NULL,
    id_turno             INT UNSIGNED NULL,
    estado               ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
    creado_en            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_medico_documento (numero_documento),
    UNIQUE KEY uq_medico_registro_prof (registro_profesional),
    UNIQUE KEY uq_medico_correo (correo),

    CONSTRAINT fk_medico_especialidad
        FOREIGN KEY (id_especialidad) REFERENCES especialidades(id_especialidad)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_medico_departamento
        FOREIGN KEY (id_departamento) REFERENCES departamentos(id_departamento)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_medico_turno
        FOREIGN KEY (id_turno) REFERENCES turnos(id_turno)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_medico_apellidos ON medicos (apellidos);
CREATE INDEX idx_medico_estado ON medicos (estado);

-- ---------------------------------------------------------------------
-- 5. Tabla: usuarios
-- Cuentas de acceso al sistema (autenticación e integridad de auditoría)
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
    id_usuario           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_usuario        VARCHAR(50)  NOT NULL,
    contrasena_hash       VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt, nunca texto plano',
    rol                   ENUM('ADMIN','RECEPCION','MEDICO') NOT NULL DEFAULT 'RECEPCION',
    id_medico             INT UNSIGNED NULL COMMENT 'Solo si el usuario también es médico',
    estado                TINYINT(1) NOT NULL DEFAULT 1,
    creado_en             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_usuario_nombre (nombre_usuario),

    CONSTRAINT fk_usuario_medico
        FOREIGN KEY (id_medico) REFERENCES medicos(id_medico)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. Tabla: registros_acceso
-- Registro de ingresos y salidas (núcleo funcional del sistema)
-- ---------------------------------------------------------------------
CREATE TABLE registros_acceso (
    id_registro           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_medico             INT UNSIGNED NOT NULL,
    tipo_movimiento        ENUM('INGRESO','SALIDA') NOT NULL,
    fecha_hora              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_turno               INT UNSIGNED NULL,
    observaciones           VARCHAR(255) NULL,
    registrado_por          INT UNSIGNED NULL COMMENT 'Usuario que digitó el registro',
    creado_en                TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_registro_medico
        FOREIGN KEY (id_medico) REFERENCES medicos(id_medico)
        ON UPDATE CASCADE ON DELETE CASCADE,

    CONSTRAINT fk_registro_turno
        FOREIGN KEY (id_turno) REFERENCES turnos(id_turno)
        ON UPDATE CASCADE ON DELETE SET NULL,

    CONSTRAINT fk_registro_usuario
        FOREIGN KEY (registrado_por) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_registro_medico_fecha ON registros_acceso (id_medico, fecha_hora);
CREATE INDEX idx_registro_tipo ON registros_acceso (tipo_movimiento);
CREATE INDEX idx_registro_fecha ON registros_acceso (fecha_hora);

-- ---------------------------------------------------------------------
-- 7. Datos semilla (catálogos + un usuario administrador)
-- ---------------------------------------------------------------------
INSERT INTO departamentos (nombre, ubicacion) VALUES
    ('Urgencias', 'Piso 1 - Torre A'),
    ('Pediatría', 'Piso 3 - Torre B'),
    ('Cirugía', 'Piso 4 - Torre A'),
    ('Medicina Interna', 'Piso 2 - Torre A'),
    ('Ginecología', 'Piso 3 - Torre A');

INSERT INTO especialidades (nombre) VALUES
    ('Medicina General'),
    ('Pediatría'),
    ('Cirugía General'),
    ('Cardiología'),
    ('Ginecología y Obstetricia'),
    ('Ortopedia');

INSERT INTO turnos (nombre, hora_inicio, hora_fin) VALUES
    ('Mañana', '06:00:00', '14:00:00'),
    ('Tarde',  '14:00:00', '22:00:00'),
    ('Noche',  '22:00:00', '06:00:00');

-- Contraseña por defecto: "Admin#2026" (CAMBIARLA tras el primer ingreso).
-- Hash bcrypt real (costo 12); regenérelo con: node backend/utils/hashPassword.js "NuevaClave"
INSERT INTO usuarios (nombre_usuario, contrasena_hash, rol) VALUES
    ('admin', '$2b$12$bljog.jW0o5OAiW8MoFv2e1CbN9LjNdr7aHecByPF4kfJ0DnIPPQO', 'ADMIN');

-- ---------------------------------------------------------------------
-- 8. Vista de apoyo: estado actual de cada médico (dentro/fuera)
-- Útil para el tablero principal de la interfaz sin exponer lógica
-- de negocio adicional a la capa de presentación.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_estado_actual_medicos AS
SELECT
    m.id_medico,
    CONCAT(m.nombres, ' ', m.apellidos)      AS nombre_completo,
    m.numero_documento,
    e.nombre                                   AS especialidad,
    d.nombre                                   AS departamento,
    ra.tipo_movimiento                         AS ultimo_movimiento,
    ra.fecha_hora                              AS fecha_ultimo_movimiento
FROM medicos m
JOIN especialidades e ON e.id_especialidad = m.id_especialidad
JOIN departamentos  d ON d.id_departamento = m.id_departamento
LEFT JOIN registros_acceso ra ON ra.id_registro = (
    SELECT r2.id_registro
    FROM registros_acceso r2
    WHERE r2.id_medico = m.id_medico
    ORDER BY r2.fecha_hora DESC, r2.id_registro DESC
    LIMIT 1
)
WHERE m.estado = 'ACTIVO';

-- ---------------------------------------------------------------------
-- 9. Regla de integridad de negocio a nivel de base de datos:
-- impedir dos "INGRESO" consecutivos (o dos "SALIDA" consecutivas)
-- para el mismo médico, usando un TRIGGER (defensa en profundidad,
-- complementaria a la validación que hace el backend).
-- ---------------------------------------------------------------------
DELIMITER $$

CREATE TRIGGER trg_valida_secuencia_movimiento
BEFORE INSERT ON registros_acceso
FOR EACH ROW
BEGIN
    DECLARE v_ultimo_tipo ENUM('INGRESO','SALIDA');

    SELECT tipo_movimiento INTO v_ultimo_tipo
    FROM registros_acceso
    WHERE id_medico = NEW.id_medico
    ORDER BY fecha_hora DESC, id_registro DESC
    LIMIT 1;

    IF v_ultimo_tipo IS NOT NULL AND v_ultimo_tipo = NEW.tipo_movimiento THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Secuencia inválida: el médico ya tiene ese mismo tipo de movimiento como último registro.';
    END IF;
END$$

DELIMITER ;
