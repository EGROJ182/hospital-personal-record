# Turnos & Bitácora — Control de ingresos y salidas del personal médico

Aplicación web para registrar el ingreso y la salida del personal médico de un
hospital, con CRUD completo de médicos, bitácora de movimientos, indicadores
en tiempo real y una base de datos relacional en MySQL.

```
hospital-personal-record/
├── database/
│   └── schema.sql          # Script MySQL: tablas, vistas, trigger, datos semilla
├── backend/                # API REST (Node.js + Express + MySQL)
│   ├── config/              # Entorno y conexión (pool singleton)
│   ├── models/               # Entidades de dominio (Medico, RegistroAcceso)
│   ├── repositories/          # Acceso a datos (SQL parametrizado)
│   ├── services/              # Reglas de negocio y validaciones
│   ├── controllers/           # Capa HTTP (request → service → response)
│   ├── routes/                 # Endpoints + validación de entrada
│   ├── middlewares/            # Seguridad, auth, errores
│   └── utils/                   # ApiError, asyncHandler, hash de contraseñas
└── frontend/                # Interfaz (HTML + CSS + JavaScript, sin frameworks)
    ├── css/styles.css
    └── js/  (config, api, ui, app)
```

> Este repositorio (`hospital-personal-record`) es la raíz del proyecto: las
> rutas de este documento (`database/...`, `backend/...`, `frontend/...`) son
> relativas a la raíz del repo, no a una subcarpeta.

## 1. Arquitectura y por qué

El backend sigue una arquitectura en capas (patrón **Repository + Service +
Controller**, con Programación Orientada a Objetos en cada capa):

- **Repositorio** (`repositories/`): la única capa que toca SQL. Todas las
  consultas usan `?` (sentencias preparadas de `mysql2`), por lo que los
  valores del usuario **nunca** se concatenan al SQL → previene inyección SQL.
- **Servicio** (`services/`): reglas de negocio (p. ej. "un médico no puede
  registrar dos ingresos seguidos"), independientes de HTTP y de SQL.
- **Controlador** (`controllers/`): traduce HTTP ↔ servicio, sin lógica de
  negocio ni SQL.
- **Modelo** (`models/`): entidades de dominio que dan forma consistente a
  los datos devueltos al frontend.

Esta separación permite cambiar el motor de base de datos o la forma de
exponer la API sin tocar la lógica de negocio, y facilita las pruebas.

## 2. Base de datos (MySQL, relacional — 3FN)

Ejecute el script para crear todo desde cero:

```bash
mysql -u root -p < database/schema.sql
```

**Tablas principales:**

| Tabla | Propósito |
|---|---|
| `medicos` | Datos del personal médico (documento único, registro profesional único) |
| `registros_acceso` | Cada ingreso/salida, con fecha/hora y turno |
| `departamentos`, `especialidades`, `turnos` | Catálogos normalizados (evitan texto libre repetido) |
| `usuarios` | Cuentas de acceso al sistema (contraseñas con hash `bcrypt`) |

**Reglas de integridad ya incorporadas en el script:**
- Llaves foráneas con `ON DELETE RESTRICT` en catálogos (no se puede borrar
  una especialidad en uso) y `ON DELETE CASCADE` en registros del médico.
- Llaves únicas en documento, registro profesional y correo.
- Un **trigger** (`trg_valida_secuencia_movimiento`) impide guardar dos
  "INGRESO" o dos "SALIDA" consecutivas para el mismo médico, como segunda
  barrera además de la validación que hace el backend.
- Una **vista** (`vw_estado_actual_medicos`) resuelve "quién está en el
  hospital ahora mismo" sin duplicar lógica en el backend.

Créditos de acceso: usuario `admin`, contraseña `Admin#2026` (cámbiela con
`node backend/utils/hashPassword.js "SuNuevaClave"` y actualizando la fila en
`usuarios`).

## 3. Puesta en marcha

### Backend

```bash
cd backend
cp .env.example .env      # edite DB_USER, DB_PASSWORD, JWT_SECRET, etc.
```

Elija **uno** de los dos gestores de paquetes (no mezcle ambos en la misma
carpeta: cada uno genera su propio archivo de bloqueo — `package-lock.json`
para npm, `pnpm-lock.yaml` para pnpm — y usar los dos puede dejar
`node_modules` inconsistente).

**Con npm:**
```bash
npm install
npm run dev                # http://localhost:3000
```

**Con pnpm:**
```bash
pnpm install
pnpm dev                   # http://localhost:3000
```

> El proyecto usa `bcryptjs` (implementación en JavaScript puro) en vez de
> `bcrypt` a propósito: `bcrypt` requiere compilar un módulo nativo en cada
> máquina, lo que suele fallar en Windows con pnpm si no tienes las
> herramientas de compilación de C++ instaladas. `bcryptjs` implementa el
> mismo algoritmo y la misma API (`hash`, `compare`), sin ese problema.

Si arranca bien, la consola debe mostrar:
```
✔ Conexión a MySQL verificada correctamente.
✔ API escuchando en http://localhost:3000 [development]
```

### Frontend

Ábralo con cualquier servidor estático (Live Server de VS Code, `npx serve`,
etc.) — no puede abrirse con `file://` porque el navegador bloquea `fetch`
hacia otro origen sin servidor. Si cambia el puerto/host del backend, ajuste
`frontend/js/config.js` (`API_BASE_URL`).

**Importante con `CORS_ORIGIN`:** debe coincidir *exactamente* (protocolo +
host + puerto) con el origen que use su servidor de estáticos. Live Server,
por ejemplo, suele abrir en `http://127.0.0.1:5500`, no en
`http://localhost:5500` — aunque apunten al mismo sitio, para CORS son
orígenes distintos y el navegador bloqueará la petición si no coinciden
letra por letra. Revise la barra de direcciones del navegador y copie ese
mismo valor a `CORS_ORIGIN` en el `.env`, luego reinicie el backend (`Ctrl+C`
y `npm run dev` / `pnpm dev` de nuevo — no basta con guardar el archivo).

### Solución de problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `pnpm install` falla con `[ERR_PNPM_IGNORED_BUILDS]` | pnpm bloquea por defecto los scripts de compilación de dependencias nativas | Ya no debería ocurrir (se usa `bcryptjs`, sin módulos nativos); si aparece con otra dependencia, corra `pnpm approve-builds` |
| `Cannot find module '...bcrypt_lib.node'` al iniciar | Quedó `bcrypt` (nativo) a medio instalar de un intento anterior | Borre `node_modules` y el lockfile, confirme que `package.json` diga `bcryptjs` y reinstale |
| Error de CORS en la consola del navegador (`has been blocked by CORS policy`) | `CORS_ORIGIN` del `.env` no coincide con el origen real del frontend | Ajuste `CORS_ORIGIN` como se explica arriba y reinicie el backend |
| `500 Internal Server Error` al listar médicos o registros | Bug conocido de `mysql2`: no acepta `?` como placeholder dentro de `LIMIT`/`OFFSET` en sentencias preparadas | Ya corregido en el código: `LIMIT`/`OFFSET` se interpolan como enteros ya validados (`Number`), nunca como texto del usuario, en `MedicoRepository` y `RegistroRepository` |
| `Access denied for user 'hospital_app'@'localhost'` | El usuario de MySQL no existe o la contraseña no coincide con el `.env` | Ejecute el `CREATE USER` / `GRANT` de la sección 2 con la contraseña exacta del `.env` |
| GET a `http://localhost:3000/` o `/favicon.ico` responde 404 | Es esperado: la API no sirve nada en `/`, solo expone rutas bajo `/api/...` | Pruebe `http://localhost:3000/api/health`, no la raíz |

## 4. Seguridad aplicada

| Riesgo | Mitigación |
|---|---|
| Inyección SQL | Consultas 100% parametrizadas (`?`) en cada repositorio; nunca concatenación de strings |
| Contraseñas | `bcrypt` (costo 12), nunca texto plano, nunca comparación directa |
| Sesión | JWT firmado (`jsonwebtoken`), expiración configurable, verificado en cada ruta protegida |
| Autorización | Middleware `autorizar(...roles)` — p. ej. solo `ADMIN`/`RECEPCION` pueden crear médicos |
| Fuerza bruta en login | `express-rate-limit` con límite estricto (10 intentos / 15 min) |
| Abuso general de la API | `express-rate-limit` global (200 solicitudes / 15 min por IP) |
| Cabeceras HTTP | `helmet` (X-Frame-Options, X-Content-Type-Options, CSP básica) |
| CORS | Origen explícito por variable de entorno, no `*` |
| Payloads abusivos | `express.json({ limit: '100kb' })` |
| Entrada inválida | `express-validator` en cada ruta, antes de llegar al servicio o a la BD |
| Fuga de errores internos | El middleware central de errores nunca expone stack traces ni mensajes crudos del motor en producción |
| XSS en el frontend | Toda inserción de datos dinámicos pasa por `ui.escapar()` antes de ir al DOM |
| Secretos | `.env` fuera del repositorio (`.gitignore`); `.env.example` como plantilla |

## 5. Preguntas del ejercicio

### a) ¿Qué peticiones puede realizar la interfaz a la base de datos? (en orden de importancia)

1. **Registrar ingreso / salida de un médico** (`POST /api/registros`) — Es la
   razón de ser del sistema: sin este registro no existe control de acceso
   del personal. Es la operación que se ejecuta con mayor frecuencia
   (varias veces por médico por turno) y la que tiene la regla de negocio
   más crítica (no permitir dos ingresos o dos salidas seguidas).
2. **Consultar quién está actualmente en el hospital** (`GET
   /api/registros/estado-actual`) — Es la pregunta operativa más urgente
   para un supervisor o para seguridad: "¿quién está adentro ahora?". Se
   resuelve con una vista SQL para que sea instantánea.
3. **Listar y buscar médicos** (`GET /api/medicos` con filtros) — Necesaria
   para encontrar al médico correcto antes de registrar su movimiento o de
   editarlo; se usa constantemente como apoyo de las otras operaciones.
4. **Crear / editar médico** (`POST` y `PUT /api/medicos`) — Mantiene el
   directorio actualizado (altas y cambios de especialidad, correo,
   turno). Es menos frecuente que registrar movimientos, pero indispensable
   para que el resto del sistema tenga datos correctos.
5. **Consultar historial de movimientos con filtros** (`GET /api/registros`
   por médico, tipo o rango de fechas) — Útil para auditoría y reportes,
   pero de uso más esporádico (por ejemplo, al cierre de mes).
6. **Dar de baja / eliminar un médico** (`PATCH .../desactivar`, `DELETE
   /api/medicos/:id`) — La menos frecuente: un médico deja de trabajar en
   el hospital muy pocas veces comparado con el resto de operaciones, y por
   eso además está restringida al rol `ADMIN`.

El orden refleja tanto la **frecuencia de uso** como el **impacto** de que
la operación falle: registrar un movimiento es diario y crítico; eliminar un
médico es raro y de bajo impacto si se retrasa un día.

### b) ¿Qué funciones/tecnologías de HTML permitieron la conexión con la base de datos?

Estrictamente, **HTML por sí solo no se conecta a una base de datos**: un
navegador nunca habla directamente con MySQL por razones de seguridad (eso
expondría las credenciales de la BD a cualquier visitante). La conexión real
ocurre en el backend (Node.js + `mysql2`). Lo que hace HTML/JavaScript en el
navegador es **recolectar los datos y disparar la petición** que termina
insertando/consultando en la base de datos:

- **`<form>` y sus controles** (`<input>`, `<select>`, atributos `required`,
  `type="email"`, `maxlength`, `pattern`): capturan y validan los datos del
  usuario en el cliente antes de enviarlos (primera línea de validación,
  complementaria a la del servidor).
- **El evento `submit`** del formulario, interceptado en JavaScript con
  `addEventListener('submit', ...)` y `event.preventDefault()`, evita el
  envío tradicional de HTML (que recargaría la página) y permite controlar
  el envío por script.
- **La API `FormData`**, para leer todos los campos de un formulario en un
  solo objeto (`new FormData(form)`), que luego se transforma en JSON.
- **La API `fetch()`** (parte del estándar de la plataforma web, no de HTML,
  pero es la pieza que finalmente "conecta" el HTML con la API): envía la
  petición HTTP (`GET`, `POST`, `PUT`, `DELETE`) al backend, con el método,
  las cabeceras (`Authorization`, `Content-Type: application/json`) y el
  cuerpo JSON construido a partir del formulario.
- **`async` / `await` y `Promise`**, para esperar la respuesta del servidor
  sin bloquear la interfaz, y actualizar el DOM (tablas, indicadores,
  notificaciones) solo cuando la respuesta llega.

En resumen: HTML aporta la **captura y validación básica de datos**;
JavaScript (con `fetch`) aporta el **transporte** hacia una API REST; y esa
API —no el navegador— es la que ejecuta el SQL parametrizado contra MySQL.

## 6. Alcance del proyecto: ejercicio académico vs. producción real

Este repositorio se hizo como **ejercicio académico** (asignatura de bases
de datos / desarrollo web). Aplica buenas prácticas de fondo —SQL
parametrizado, capas separadas, JWT, bcrypt, validación de entrada—, pero
**no está listo para producción real en un hospital**, y no debería
usarse así sin lo que se lista abajo. Se deja documentado explícitamente
para que quede claro qué es simplificación intencional del alcance del
ejercicio y qué haría falta en un entorno real.

### 6.1 Lo que NO se implementó aquí, y por qué (alcance del ejercicio)

| Tema | Qué falta | Por qué no se hizo aquí |
|---|---|---|
| Pruebas automatizadas | Sin unit tests, sin tests de integración, sin CI | Fuera del alcance del ejercicio; se validó manualmente |
| Refresh tokens / revocación | El JWT no se puede invalidar antes de expirar; no hay logout real en el servidor | Añade una tabla de sesiones/blacklist y un flujo extra que no pedía el ejercicio |
| Auditoría de cambios | No queda registro de quién editó o eliminó un médico, solo quién registró un movimiento | Requeriría una tabla `auditoria` con triggers o middleware dedicado |
| Gestión de usuarios desde la UI | Los usuarios del sistema (`usuarios`) solo se crean por SQL directo | El CRUD pedido era de médicos, no de cuentas de acceso |
| Recuperación de contraseña | No hay flujo de "olvidé mi contraseña" (que requeriría envío de correo) | Fuera del alcance de un ejercicio sin servidor de correo |
| Internacionalización | Todo en español, sin soporte multi-idioma | No era un requisito |
| Documentación de API formal | No hay OpenAPI/Swagger | Suficiente con el README para el ejercicio |

### 6.2 Checklist para llevarlo a producción real

Si este proyecto fuera a manejar datos reales de personal médico en un
hospital, faltaría al menos:

**Seguridad y cumplimiento**
- [ ] Cifrado en tránsito obligatorio: servir todo por **HTTPS** (certificado TLS), nunca HTTP plano.
- [ ] Cifrado en reposo de la base de datos (o del volumen donde vive MySQL).
- [ ] Revisión legal de protección de datos personales/de salud aplicable (en Colombia, Ley 1581 de 2012 y su reglamentación; en otros países, la norma equivalente — p. ej. HIPAA en EE. UU.), incluyendo consentimiento informado y política de retención de datos.
- [ ] Refresh tokens con expiración corta del access token + revocación real (blacklist o rotación) en vez de un JWT único de larga duración.
- [ ] Autenticación multifactor (MFA) al menos para el rol `ADMIN`.
- [ ] Tabla y proceso de **auditoría** (quién hizo qué, cuándo, desde dónde) para todas las operaciones sensibles, no solo los registros de ingreso/salida.
- [ ] Rotación de secretos (`JWT_SECRET`, credenciales de BD) gestionada por un vault (AWS Secrets Manager, HashiCorp Vault, etc.), no en un archivo `.env` en el servidor.
- [ ] Escaneo de dependencias (`npm audit`, Dependabot/Snyk) y actualización periódica de librerías.
- [ ] Pruebas de penetración / auditoría de seguridad externa antes de salir a producción.

**Infraestructura y operación**
- [ ] Contenerización (Docker) + orquestación (Docker Compose o Kubernetes) para desplegar backend, base de datos y frontend de forma reproducible.
- [ ] Variables de entorno separadas por ambiente (desarrollo, pruebas, producción) con pipeline de despliegue (CI/CD).
- [ ] Backups automáticos y probados de la base de datos (con prueba periódica de restauración real, no solo el respaldo).
- [ ] Alta disponibilidad: réplica de base de datos, balanceo de carga del backend, health checks.
- [ ] Monitoreo y alertas (logs centralizados, métricas de errores 5xx, latencia, uso de CPU/memoria — p. ej. con Prometheus/Grafana o un APM).
- [ ] Manejo de migraciones de esquema versionadas (Flyway, Liquibase o migraciones de un ORM) en vez de un único `schema.sql` que se ejecuta a mano.
- [ ] Límite de tamaño de conexión y *connection pooling* afinado para carga real concurrente (el pool actual usa valores de ejemplo).

**Producto**
- [ ] Recuperación de contraseña y política de expiración/complejidad de contraseñas.
- [ ] Panel de administración de usuarios del sistema (crear/editar/desactivar cuentas desde la UI, no por SQL).
- [ ] Exportación de reportes (Excel/PDF) para nómina, control de horas u auditorías externas.
- [ ] Notificaciones (p. ej. si un médico no marca salida al cerrar su turno).
- [ ] Pruebas automatizadas (unitarias, integración y end-to-end) y un pipeline de CI que las corra en cada cambio.
- [ ] Accesibilidad (WCAG) revisada con herramientas y, si aplica, usuarios reales.

## 7. Flujo de uso rápido

1. Inicie sesión con `admin` / `Admin#2026`.
2. Cree un médico desde "Personal médico → + Nuevo médico".
3. En "Ticket de turno", selecciónelo y presione "Marcar ingreso".
4. Verifique que aparece en "En el hospital ahora" y en la bitácora.
5. Presione "Marcar salida" para cerrar el ciclo; intente marcar salida dos
   veces seguidas para ver la regla de negocio en acción.

# Capturas de visualización APP

## Pantalla de acceso (login con JWT):
<img width="1362" height="724" alt="image" src="https://github.com/user-attachments/assets/a9e822a3-5538-4729-8f35-b027e921bd39" />

## Panel principal — KPIs, reloj de turno y registro de ingreso/salida:
<img width="1365" height="727" alt="image" src="https://github.com/user-attachments/assets/219261c7-33c9-48e8-b8b5-087ce5e7a3a6" />

## Directorio de médicos (CRUD funcionando):
<img width="1365" height="727" alt="image" src="https://github.com/user-attachments/assets/6d67c815-db7c-4dd7-b7e4-6952ad3d8b35" />

<img width="1365" height="729" alt="image" src="https://github.com/user-attachments/assets/07ac3301-3cb9-4b50-9194-6892e930cf6f" />

## Bitácora de movimientos, con la regla de negocio de ingresos/salidas ya en acción:
<img width="1365" height="727" alt="image" src="https://github.com/user-attachments/assets/a3d987a7-64e0-4eca-b00c-9e775d9c4107" />
