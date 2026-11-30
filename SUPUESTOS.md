# Supuestos y Decisiones de Diseño - Sistema de Citas Medicas CitasMedicasBML

En este documento se detallan los supuestos, reglas de negocio y decisiones tecnicas que se tomaron para desarrollar las capas de Data, Business y Presentation del proyecto.

## 1. Arquitectura y Capas

- Separacion en tres capas: el sistema esta dividido en Data para el acceso a MySQL con Eloquent y procedimientos almacenados, Business como API en PHP Slim que maneja el login JWT, roles y reglas de negocio, y Presentation como interfaz en Angular con Signals y Angular Material.
- Comunicacion interna: Presentation se comunica unicamente con Business. Business valida permisos y datos antes de consultar a Data mediante peticiones HTTP internas usando Guzzle.
- Contenedores: la base de datos base_datos, la capa de datos web_datos y la de negocio web_negocio corren por separado usando Docker Compose. El servicio de presentacion se ejecuta de forma local en modo desarrollo.

## 2. Roles y Seguridad

- Roles del sistema: se definieron tres roles fijos en la base de datos y en el frontend:
  - 1 - Administrador: tiene acceso completo a Medicos, Pacientes, Administrativos y a todas las citas para crear, editar, cancelar y eliminar las canceladas.
  - 2 - Medico: solo puede entrar al inicio y a ver sus propias citas asignadas para marcarlas como atendidas con estado Completada.
  - 3 - Paciente: solo puede entrar al inicio y a ver su historial de citas, pudiendo cancelar las que tenga programadas si cumple con el tiempo minimo.
- Manejo de sesion: la sesion funciona con tokens JWT generados desde Business, validados en cada peticion mediante middleware en PHP e interceptores y guards de ruta en Angular.
- Reglas de contraseña: al crear un usuario, cambiar la clave propia o reiniciarla desde admin, se pide que tenga entre 8 y 12 caracteres, con al menos una mayuscula, una minuscula, un numero y un simbolo como #, $, @ o *.

## 3. Reglas de Citas Medicas

- Agendamiento: solo el Administrador puede registrar o reprogramar citas.
- Fechas futuras: tanto en el formulario de Angular como en los metodos de crear y editar en Data, no se permite guardar citas con fecha y hora pasada o igual al momento actual.
- Evitar choques de horario: un medico no puede tener dos citas en estado Programada a la misma fecha y hora, lo cual se valida en consulta y con el indice unico uq_cita_medico_horario en MySQL. Tampoco se permite que un paciente tenga dos citas programadas al mismo tiempo.
- Estados de la cita:
  - Toda cita nueva se guarda como Programada.
  - Solo las citas en estado Programada se pueden editar, cancelar o marcar como atendidas. Una vez que cambia a Cancelada o Completada ya no se puede modificar.
  - Atencion medica: un medico o administrador solo puede marcar como Completada una cita cuya fecha y hora ya haya llegado o pasado, no se pueden atender citas a futuro.
  - Cancelacion de citas: un Paciente solo puede cancelar sus propias citas si faltan al menos 24 horas para la cita. Este tiempo minimo es configurable mediante la variable de entorno CITAS_HORAS_MIN_CANCELACION en Business/.env con valor por defecto de 24. El Administrador puede cancelar en cualquier momento sin esa restriccion.
  - Eliminacion: solo el Administrador puede eliminar una cita de la base de datos, y unicamente si ya esta en estado Cancelada.

## 4. Catalogos de Usuarios

- Relacion usuario y perfil: cuando se crea o elimina un Paciente, Medico o Administrativo, se maneja la relacion con la tabla usuarios mediante transacciones o procedimientos almacenados para asignar su rol_id correspondiente.
- Restriccion al eliminar: no se permite borrar un Paciente o un Medico si ya tiene citas registradas en el sistema, devolviendo un error 409. Tampoco se permite que un Administrador elimine su propio usuario.
- Datos unicos: la cedula y el username deben ser unicos; si ya existen se devuelve un error de conflicto o validacion.
- Reinicio de contraseña: el Administrador puede reiniciar la clave de cualquier Medico, Paciente o Administrativo sin pedir la clave anterior, poniendole una contraseña temporal valida.

## 5. Respuestas de la API y Manejo de Errores

- Formato de respuesta: los endpoints de lectura en Data devuelven los registros envueltos bajo la llave data, mientras que las operaciones de escritura devuelven message o el registro actualizado.
- Codigos de estado HTTP:
  - 200 y 201 para consultas y creaciones exitosas.
  - 401 cuando el token expira o no es valido.
  - 403 cuando un rol intenta acceder a un recurso o accion que no le corresponde.
  - 404 cuando el registro solicitado no existe.
  - 409 cuando hay conflicto de horario, cedula o usuario duplicado, o intento de borrar un registro con historial asociado.
  - 422 cuando fallan las validaciones de formato, fechas pasadas o la regla de 24 horas para cancelar.
  - 502 cuando Business no logra comunicarse con el servicio Data.

## 6. Instrucciones de Ejecucion y Usuarios de Prueba

- Configuracion previa:
  1. Crear el archivo db_password.txt en la raiz del repositorio con la contraseña para root de MySQL.
  2. Copiar Business/.env.example a Business/.env verificando CITAS_HORAS_MIN_CANCELACION=24 y Data/.env.example a Data/.env con la misma contraseña de base de datos.
- Levantar servicios backend y base de datos:
  - Ejecutar docker compose up --build -d en la raiz del proyecto. Esto levanta MySQL en el puerto 3307 cargando automaticamente db_dump/scripts.sql, Data en el puerto 8080 y Business en el puerto 9090.
- Levantar frontend Angular:
  - Entrar a la carpeta Presentation, instalar dependencias con pnpm install y ejecutar pnpm start para abrir la aplicacion en http://localhost:4200.
- Usuarios de prueba incluidos en db_dump/scripts.sql:
  - Administrador: usuario admin1 y contraseña password. Tambien esta disponible admin2 con la misma clave.
  - Medico: usuario medico1 y contraseña password. Tambien esta disponible medico2 con la misma clave.
  - Paciente: usuario paciente1 y contraseña password. Tambien esta disponible paciente2 con la misma clave.
- Zona horaria: el sistema opera con hora local de Costa Rica America/Costa_Rica para validar las citas futuras, la atencion medica y las 24 horas de anticipacion para cancelar.