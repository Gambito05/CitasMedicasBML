-- Tablas del Sistema
SET NAMES utf8mb4;

CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    rol_id INT NOT NULL,
    activo BOOLEAN DEFAULT 1,
    tkRef VARCHAR(255),
    FOREIGN KEY (rol_id) REFERENCES roles(id)
);

CREATE TABLE pacientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT, -- Vinculado para login
    cedula VARCHAR(20) NOT NULL UNIQUE,
    nombre_completo VARCHAR(150) NOT NULL,
    fecha_nacimiento DATE NOT NULL,    
    telefono VARCHAR(20),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE especialidades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL
);

CREATE TABLE medicos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL, -- Vinculado para login
    especialidad_id INT NOT NULL,
    nombre_completo VARCHAR(150) NOT NULL,
    licencia VARCHAR(50) NOT NULL UNIQUE,
    telefono VARCHAR(20),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (especialidad_id) REFERENCES especialidades(id)
);

CREATE TABLE administradores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT, -- Vinculado para login
    nombre_completo VARCHAR(150) NOT NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE citas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    paciente_id INT NOT NULL,
    medico_id INT NOT NULL,
    fecha_hora DATETIME NOT NULL,
    estado ENUM('Programada', 'Completada', 'Cancelada') DEFAULT 'Programada',
    motivo TEXT,
    -- 1 solo cuando la cita está Programada; NULL en otro caso (UNIQUE admite varios NULL),
    -- así un horario cancelado o completado puede volver a agendarse
    slot_activo TINYINT GENERATED ALWAYS AS (IF(estado = 'Programada', 1, NULL)) STORED,
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
    FOREIGN KEY (medico_id) REFERENCES medicos(id),
    -- evita dos citas programadas del mismo médico a la misma hora (incluso con peticiones simultáneas)
    UNIQUE KEY uq_cita_medico_horario (medico_id, fecha_hora, slot_activo),
    UNIQUE KEY uq_cita_paciente_horario (paciente_id,fecha_hora,slot_activo)
);

-- Procedimiento Almacenado: Agendar Cita con validación
DELIMITER //
CREATE PROCEDURE sp_crear_cita(
    IN p_paciente_id INT,
    IN p_medico_id INT,
    IN p_fecha_hora DATETIME,
    IN p_motivo TEXT,
    OUT p_resultado VARCHAR(100)
)
BEGIN
    DECLARE v_existe_medico INT;
    DECLARE v_existe_paciente INT;

    -- Verificar que el médico no tenga otra cita en esa hora exacta
    SELECT COUNT(*) INTO v_existe_medico 
    FROM citas 
    WHERE medico_id = p_medico_id 
      AND fecha_hora = p_fecha_hora 
      AND estado = 'Programada';

    SELECT COUNT(*) INTO v_existe_paciente 
    FROM citas 
    WHERE paciente_id = p_paciente_id 
      AND fecha_hora = p_fecha_hora 
      AND estado = 'Programada';

    IF v_existe_medico > 0 THEN
        SET p_resultado = 'Error: El médico ya tiene una cita en ese horario.';
    ELSE IF v_existe_paciente > 0 THEN
        SET p_resultado = 'Error: El paciente ya tiene una cita en ese horario.';
    ELSE
        INSERT INTO citas (paciente_id, medico_id, fecha_hora, motivo)
        VALUES (p_paciente_id, p_medico_id, p_fecha_hora, p_motivo);
        SET p_resultado = 'Cita agendada exitosamente.';
    END IF;
END //

-- SP para obtener citas de un paciente
CREATE PROCEDURE sp_obtener_citas_paciente(
    IN p_paciente_id INT
)
BEGIN
    SELECT c.id, c.paciente_id, c.medico_id, c.fecha_hora, c.estado, c.motivo, m.nombre_completo AS medico, e.nombre AS especialidad
    FROM citas c
    INNER JOIN medicos m ON c.medico_id = m.id
    INNER JOIN especialidades e ON m.especialidad_id = e.id
    WHERE c.paciente_id = p_paciente_id
    ORDER BY c.fecha_hora DESC;
END //

-- SP para obtener citas de un paciente
CREATE PROCEDURE sp_obtener_citas_medico(
    IN m_medico_id INT
)
BEGIN
    SELECT c.id, c.paciente_id, c.medico_id, c.fecha_hora, c.estado, c.motivo, p.nombre_completo AS paciente
    FROM citas c
    INNER JOIN pacientes p ON c.paciente_id = p.id
    WHERE c.medico_id = m_medico_id
    ORDER BY c.fecha_hora DESC;
END //

DELIMITER ;

-- Esto es temporal

USE citas_medicas;

INSERT INTO roles (nombre) VALUES ('Administrador');
INSERT INTO roles (nombre) VALUES ('Médico');
INSERT INTO roles (nombre) VALUES ('Paciente');

INSERT INTO especialidades (nombre) VALUES ('Cardiología');
INSERT INTO especialidades (nombre) VALUES ('Dermatología');
INSERT INTO especialidades (nombre) VALUES ('Pediatría');
INSERT INTO especialidades (nombre) VALUES ('Medicina General');

INSERT INTO usuarios (username, password, rol_id, activo) VALUES
    ('admin1','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',1,1),
    ('admin2','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',1,1),
    ('medico1','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',2,1),
    ('medico2','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',2,1),
    ('paciente1','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',3,1),
    ('paciente2','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',3,1);

INSERT INTO administradores (usuario_id, nombre_completo) VALUES
    (1. 'Hernán Rodriguez Torres'),
    (2, 'Kattia Villalobos Segura');

INSERT INTO medicos (usuario_id, especialidad_id, nombre_completo, licencia, telefono) VALUES
    (3,1, 'Dr. Juan Pérez', 'LIC12345', '5234-1234'),
    (4,2, 'Dra. María López', 'LIC67890', '4321-5678');

INSERT INTO pacientes (usuario_id, cedula, nombre_completo, fecha_nacimiento, telefono) VALUES
    (5, '701230456', 'Andrés Soto Lopez', '1999-09-19', '8790-3470'),
    (6, '109870654', 'Daniela Vargas Molina', '2000-11-21', '6142-5631');

INSERT INTO citas (paciente_id, medico_id, fecha_hora, estado, motivo) VALUES
    (1,1, DATE_ADD(NOW(), INTERVAL 3 DAY), 'Programada', 'Control general de presion arterial'),
    (1,2, DATE_ADD(NOW(), INTERVAL 5 HOUR), 'Programada', 'Revision dermatologica urgente'),
    (2,1, DATE_ADD(NOW(), INTERVAL 5 DAY), 'Programada', 'Electrocardiograma'),
    (1,1, DATE_SUB(NOW(), INTERVAL 2 DAY), 'Completada', 'Consulta de cardiologia'),
    (2,2, DATE_ADD(NOW(), INTERVAL 2 DAY), 'Cancelada', 'Cancelada por viaje');

