'use strict';

/**
 * App
 * Controlador principal de la interfaz. Coordina: autenticación, carga
 * de catálogos, y los tres módulos funcionales (KPIs, CRUD de médicos,
 * bitácora de movimientos). Cada método de renderizado es responsable
 * únicamente de su propia sección del DOM.
 */
class App {
  constructor() {
    this.catalogos = { departamentos: [], especialidades: [], turnos: [] };
    this.medicosPagina = 1;
    this.registrosPagina = 1;
    this.medicoEnEdicion = null;
    this.confirmarAccionPendiente = null;

    this.#registrarEventos();
    this.#iniciarReloj();

    if (api.hayToken()) {
      this.#mostrarApp();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Arranque de sesión                                                  */
  /* ------------------------------------------------------------------ */

  #registrarEventos() {
    document.getElementById('form-login').addEventListener('submit', (e) => this.#manejarLogin(e));
    document.getElementById('btn-salir').addEventListener('click', () => this.#cerrarSesion());

    document.getElementById('btn-nuevo-medico').addEventListener('click', () => this.#abrirModalMedico());
    document.getElementById('modal-medico-cerrar').addEventListener('click', () => ui.cerrarModal('modal-medico-fondo'));
    document.getElementById('btn-cancelar-medico').addEventListener('click', () => ui.cerrarModal('modal-medico-fondo'));
    document.getElementById('form-medico').addEventListener('submit', (e) => this.#guardarMedico(e));

    document.getElementById('btn-cancelar-confirmar').addEventListener('click', () => ui.cerrarModal('modal-confirmar-fondo'));
    document.getElementById('btn-aceptar-confirmar').addEventListener('click', () => this.#ejecutarConfirmacion());

    document.querySelectorAll('#form-movimiento [data-tipo]').forEach((btn) => {
      btn.addEventListener('click', () => this.#registrarMovimiento(btn.dataset.tipo));
    });

    document.getElementById('filtro-texto').addEventListener('input', debounce(() => this.#cargarMedicos(1), 350));
    document.getElementById('filtro-departamento').addEventListener('change', () => this.#cargarMedicos(1));
    document.getElementById('filtro-estado').addEventListener('change', () => this.#cargarMedicos(1));

    document.getElementById('filtro-tipo-movimiento').addEventListener('change', () => this.#cargarRegistros(1));
    document.getElementById('filtro-desde').addEventListener('change', () => this.#cargarRegistros(1));
    document.getElementById('filtro-hasta').addEventListener('change', () => this.#cargarRegistros(1));
  }

  async #manejarLogin(evento) {
    evento.preventDefault();
    const errorEl = document.getElementById('login-error');
    errorEl.textContent = '';

    const datos = Object.fromEntries(new FormData(evento.target).entries());
    try {
      const resultado = await api.post('/auth/login', datos);
      api.guardarToken(resultado.token);
      this.usuario = resultado.usuario;
      this.#mostrarApp();
    } catch (error) {
      errorEl.textContent = error.message;
    }
  }

  #cerrarSesion() {
    api.limpiarToken();
    location.reload();
  }

  async #mostrarApp() {
    document.getElementById('pantalla-login').classList.add('oculto');
    document.getElementById('app').classList.remove('oculto');

    if (this.usuario) {
      document.getElementById('usuario-nombre').textContent = this.usuario.nombreUsuario;
      document.getElementById('usuario-rol').textContent = this.usuario.rol.toLowerCase();
    }

    try {
      await this.#cargarCatalogos();
      await Promise.all([this.#cargarMedicos(1), this.#cargarRegistros(1), this.#cargarKpis()]);
    } catch (error) {
      ui.toast(error.message, 'error');
      if (error.message.toLowerCase().includes('token')) this.#cerrarSesion();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Reloj de turno (elemento firma de la interfaz)                      */
  /* ------------------------------------------------------------------ */

  #iniciarReloj() {
    const actualizar = () => {
      const ahora = new Date();
      document.getElementById('reloj-hora').textContent = ahora.toLocaleTimeString('es-CO', { hour12: false });
      document.getElementById('reloj-fecha').textContent = ahora.toLocaleDateString('es-CO', {
        weekday: 'long', day: 'numeric', month: 'long'
      });

      const turnoActual = this.#calcularTurnoActual(ahora);
      document.getElementById('reloj-turno-actual').innerHTML =
        `<span class="punto-pulso" aria-hidden="true"></span> Turno ${ui.escapar(turnoActual)}`;
    };
    actualizar();
    setInterval(actualizar, 1000);
  }

  #calcularTurnoActual(ahora) {
    if (!this.catalogos.turnos.length) return 'sin definir';
    const minutosActuales = ahora.getHours() * 60 + ahora.getMinutes();

    for (const turno of this.catalogos.turnos) {
      const [hi, mi] = turno.hora_inicio.split(':').map(Number);
      const [hf, mf] = turno.hora_fin.split(':').map(Number);
      const inicio = hi * 60 + mi;
      const fin = hf * 60 + mf;

      const dentroDelRango = inicio < fin
        ? minutosActuales >= inicio && minutosActuales < fin
        : minutosActuales >= inicio || minutosActuales < fin; // turno que cruza medianoche

      if (dentroDelRango) return turno.nombre;
    }
    return 'sin definir';
  }

  /* ------------------------------------------------------------------ */
  /* Catálogos                                                           */
  /* ------------------------------------------------------------------ */

  async #cargarCatalogos() {
    this.catalogos = await api.get('/catalogos');

    this.#llenarSelect('movimiento-turno', this.catalogos.turnos, 'id_turno', 'nombre', 'Automático');
    this.#llenarSelect('medico-turno', this.catalogos.turnos, 'id_turno', 'nombre', 'Sin asignar');
    this.#llenarSelect('medico-especialidad', this.catalogos.especialidades, 'id_especialidad', 'nombre', 'Seleccione…');
    this.#llenarSelect('medico-departamento', this.catalogos.departamentos, 'id_departamento', 'nombre', 'Seleccione…');
    this.#llenarSelect('filtro-departamento', this.catalogos.departamentos, 'id_departamento', 'nombre', 'Todos los departamentos');
  }

  #llenarSelect(idSelect, items, campoValor, campoTexto, textoVacio) {
    const select = document.getElementById(idSelect);
    const valorPrevio = select.value;
    select.innerHTML = '';

    const opcionVacia = document.createElement('option');
    opcionVacia.value = '';
    opcionVacia.textContent = textoVacio;
    select.appendChild(opcionVacia);

    items.forEach((item) => {
      const opcion = document.createElement('option');
      opcion.value = item[campoValor];
      opcion.textContent = item[campoTexto];
      select.appendChild(opcion);
    });

    if (valorPrevio) select.value = valorPrevio;
  }

  /* ------------------------------------------------------------------ */
  /* KPIs                                                                 */
  /* ------------------------------------------------------------------ */

  async #cargarKpis() {
    const hoy = new Date().toISOString().slice(0, 10);

    const [medicosActivos, estadoActual, ingresosHoy, salidasHoy] = await Promise.all([
      api.get('/medicos?estado=ACTIVO&pageSize=1'),
      api.get('/registros/estado-actual'),
      api.get(`/registros?tipoMovimiento=INGRESO&desde=${hoy}T00:00:00&pageSize=1`),
      api.get(`/registros?tipoMovimiento=SALIDA&desde=${hoy}T00:00:00&pageSize=1`)
    ]);

    const presentes = estadoActual.filter((m) => m.ultimo_movimiento === 'INGRESO').length;

    document.getElementById('kpi-activos').textContent = medicosActivos.total;
    document.getElementById('kpi-presentes').textContent = presentes;
    document.getElementById('kpi-ingresos-hoy').textContent = ingresosHoy.total;
    document.getElementById('kpi-salidas-hoy').textContent = salidasHoy.total;
  }

  /* ------------------------------------------------------------------ */
  /* Registrar movimiento (ingreso / salida)                             */
  /* ------------------------------------------------------------------ */

  async #registrarMovimiento(tipo) {
    const errorEl = document.getElementById('movimiento-error');
    errorEl.textContent = '';

    const form = document.getElementById('form-movimiento');
    const datos = Object.fromEntries(new FormData(form).entries());

    if (!datos.idMedico) {
      errorEl.textContent = 'Seleccione un médico antes de registrar el movimiento.';
      return;
    }

    try {
      await api.post('/registros', { ...datos, tipoMovimiento: tipo });
      ui.toast(`Movimiento de ${tipo.toLowerCase()} registrado.`, 'exito');
      form.reset();
      await Promise.all([this.#cargarRegistros(1), this.#cargarKpis()]);
    } catch (error) {
      errorEl.textContent = error.message;
    }
  }

  /* ------------------------------------------------------------------ */
  /* CRUD de médicos                                                      */
  /* ------------------------------------------------------------------ */

  async #cargarMedicos(pagina) {
    this.medicosPagina = pagina;
    const texto = document.getElementById('filtro-texto').value.trim();
    const idDepartamento = document.getElementById('filtro-departamento').value;
    const estado = document.getElementById('filtro-estado').value;

    const params = new URLSearchParams({ page: pagina, pageSize: 10 });
    if (texto) params.set('texto', texto);
    if (idDepartamento) params.set('idDepartamento', idDepartamento);
    if (estado) params.set('estado', estado);

    const resultado = await api.get(`/medicos?${params.toString()}`);
    this.#renderizarMedicos(resultado);
    this.#renderizarSelectMedicos(resultado);
  }

  #renderizarSelectMedicos(resultado) {
    const select = document.getElementById('movimiento-medico');
    const valorPrevio = select.value;
    select.innerHTML = '<option value="">Seleccione un médico…</option>';
    resultado.data
      .filter((m) => m.estado === 'ACTIVO')
      .forEach((m) => {
        const opcion = document.createElement('option');
        opcion.value = m.id;
        opcion.textContent = `${m.nombreCompleto} · ${m.especialidad}`;
        select.appendChild(opcion);
      });
    if (valorPrevio) select.value = valorPrevio;
  }

  #renderizarMedicos(resultado) {
    const cuerpo = document.getElementById('tabla-medicos-cuerpo');
    cuerpo.innerHTML = '';

    if (!resultado.data.length) {
      cuerpo.innerHTML = '<tr><td colspan="6" class="tabla__vacio">No se encontraron médicos con esos filtros.</td></tr>';
    } else {
      resultado.data.forEach((m) => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
          <td><strong>${ui.escapar(m.nombreCompleto)}</strong><br><span style="color:var(--ink-suave);font-size:12px">${ui.escapar(m.correo)}</span></td>
          <td>${ui.escapar(m.numeroDocumento)}</td>
          <td>${ui.escapar(m.especialidad)}</td>
          <td>${ui.escapar(m.departamento)}</td>
          <td><span class="etiqueta ${m.estado === 'ACTIVO' ? 'etiqueta--activo' : 'etiqueta--inactivo'}">${ui.escapar(m.estado)}</span></td>
          <td class="tabla__acciones-col">
            <button class="boton boton--icono" title="Editar" data-accion="editar" data-id="${m.id}">✎</button>
            <button class="boton boton--icono" title="Eliminar" data-accion="eliminar" data-id="${m.id}">🗑</button>
          </td>
        `;
        cuerpo.appendChild(fila);
      });

      cuerpo.querySelectorAll('[data-accion="editar"]').forEach((btn) =>
        btn.addEventListener('click', () => this.#abrirModalMedico(btn.dataset.id)));
      cuerpo.querySelectorAll('[data-accion="eliminar"]').forEach((btn) =>
        btn.addEventListener('click', () => this.#confirmarEliminarMedico(btn.dataset.id)));
    }

    this.#renderizarPaginacion('paginacion-medicos', resultado, (p) => this.#cargarMedicos(p));
  }

  async #abrirModalMedico(id) {
    const form = document.getElementById('form-medico');
    form.reset();
    document.getElementById('medico-error').textContent = '';
    document.getElementById('campo-medico-estado').hidden = !id;
    this.medicoEnEdicion = id || null;

    document.getElementById('modal-medico-titulo').textContent = id ? 'Editar médico' : 'Nuevo médico';

    if (id) {
      const medico = await api.get(`/medicos/${id}`);
      document.getElementById('medico-id').value = medico.id;
      document.getElementById('medico-tipo-doc').value = medico.tipoDocumento;
      document.getElementById('medico-documento').value = medico.numeroDocumento;
      document.getElementById('medico-nombres').value = medico.nombres;
      document.getElementById('medico-apellidos').value = medico.apellidos;
      document.getElementById('medico-correo').value = medico.correo;
      document.getElementById('medico-telefono').value = medico.telefono || '';
      document.getElementById('medico-registro-prof').value = medico.registroProfesional;
      document.getElementById('medico-especialidad').value = medico.idEspecialidad;
      document.getElementById('medico-departamento').value = medico.idDepartamento;
      document.getElementById('medico-turno').value = medico.idTurno || '';
      document.getElementById('medico-estado').value = medico.estado;
    }

    ui.abrirModal('modal-medico-fondo');
  }

  async #guardarMedico(evento) {
    evento.preventDefault();
    const errorEl = document.getElementById('medico-error');
    errorEl.textContent = '';

    const datos = Object.fromEntries(new FormData(evento.target).entries());
    delete datos.id;

    try {
      if (this.medicoEnEdicion) {
        await api.put(`/medicos/${this.medicoEnEdicion}`, datos);
        ui.toast('Médico actualizado correctamente.', 'exito');
      } else {
        await api.post('/medicos', datos);
        ui.toast('Médico registrado correctamente.', 'exito');
      }
      ui.cerrarModal('modal-medico-fondo');
      await Promise.all([this.#cargarMedicos(this.medicosPagina), this.#cargarKpis()]);
    } catch (error) {
      errorEl.textContent = error.message;
    }
  }

  #confirmarEliminarMedico(id) {
    this.#pedirConfirmacion(
      'Esta acción eliminará al médico de forma permanente. ¿Desea continuar?',
      async () => {
        await api.delete(`/medicos/${id}`);
        ui.toast('Médico eliminado.', 'exito');
        await Promise.all([this.#cargarMedicos(this.medicosPagina), this.#cargarKpis()]);
      }
    );
  }

  /* ------------------------------------------------------------------ */
  /* Historial de movimientos                                            */
  /* ------------------------------------------------------------------ */

  async #cargarRegistros(pagina) {
    this.registrosPagina = pagina;
    const tipoMovimiento = document.getElementById('filtro-tipo-movimiento').value;
    const desde = document.getElementById('filtro-desde').value;
    const hasta = document.getElementById('filtro-hasta').value;

    const params = new URLSearchParams({ page: pagina, pageSize: 10 });
    if (tipoMovimiento) params.set('tipoMovimiento', tipoMovimiento);
    if (desde) params.set('desde', `${desde}T00:00:00`);
    if (hasta) params.set('hasta', `${hasta}T23:59:59`);

    const resultado = await api.get(`/registros?${params.toString()}`);
    this.#renderizarRegistros(resultado);
  }

  #renderizarRegistros(resultado) {
    const cuerpo = document.getElementById('tabla-registros-cuerpo');
    cuerpo.innerHTML = '';

    if (!resultado.data.length) {
      cuerpo.innerHTML = '<tr><td colspan="6" class="tabla__vacio">No hay movimientos registrados con esos filtros.</td></tr>';
    } else {
      resultado.data.forEach((r) => {
        const fecha = new Date(r.fechaHora).toLocaleString('es-CO');
        const fila = document.createElement('tr');
        fila.innerHTML = `
          <td>${ui.escapar(r.nombreCompleto)}</td>
          <td><span class="etiqueta ${r.tipoMovimiento === 'INGRESO' ? 'etiqueta--ingreso' : 'etiqueta--salida'}">${ui.escapar(r.tipoMovimiento)}</span></td>
          <td>${ui.escapar(fecha)}</td>
          <td>${ui.escapar(r.turno || '—')}</td>
          <td>${ui.escapar(r.observaciones || '—')}</td>
          <td class="tabla__acciones-col">
            <button class="boton boton--icono" title="Eliminar" data-accion="eliminar-registro" data-id="${r.id}">🗑</button>
          </td>
        `;
        cuerpo.appendChild(fila);
      });

      cuerpo.querySelectorAll('[data-accion="eliminar-registro"]').forEach((btn) =>
        btn.addEventListener('click', () => this.#confirmarEliminarRegistro(btn.dataset.id)));
    }

    this.#renderizarPaginacion('paginacion-registros', resultado, (p) => this.#cargarRegistros(p));
  }

  #confirmarEliminarRegistro(id) {
    this.#pedirConfirmacion(
      'Se eliminará este registro de la bitácora de forma permanente. ¿Desea continuar?',
      async () => {
        await api.delete(`/registros/${id}`);
        ui.toast('Registro eliminado.', 'exito');
        await Promise.all([this.#cargarRegistros(this.registrosPagina), this.#cargarKpis()]);
      }
    );
  }

  /* ------------------------------------------------------------------ */
  /* Utilidades comunes: paginación y confirmaciones                     */
  /* ------------------------------------------------------------------ */

  #renderizarPaginacion(idContenedor, resultado, alCambiarPagina) {
    const contenedor = document.getElementById(idContenedor);
    const totalPaginas = Math.max(1, Math.ceil(resultado.total / resultado.pageSize));

    contenedor.innerHTML = `
      <span>Página ${resultado.page} de ${totalPaginas} · ${resultado.total} registros</span>
      <button ${resultado.page <= 1 ? 'disabled' : ''} id="${idContenedor}-prev">‹ Anterior</button>
      <button ${resultado.page >= totalPaginas ? 'disabled' : ''} id="${idContenedor}-next">Siguiente ›</button>
    `;

    const prev = document.getElementById(`${idContenedor}-prev`);
    const next = document.getElementById(`${idContenedor}-next`);
    if (prev) prev.addEventListener('click', () => alCambiarPagina(resultado.page - 1));
    if (next) next.addEventListener('click', () => alCambiarPagina(resultado.page + 1));
  }

  #pedirConfirmacion(mensaje, accion) {
    document.getElementById('modal-confirmar-texto').textContent = mensaje;
    this.confirmarAccionPendiente = accion;
    ui.abrirModal('modal-confirmar-fondo');
  }

  async #ejecutarConfirmacion() {
    const accion = this.confirmarAccionPendiente;
    ui.cerrarModal('modal-confirmar-fondo');
    if (!accion) return;
    try {
      await accion();
    } catch (error) {
      ui.toast(error.message, 'error');
    } finally {
      this.confirmarAccionPendiente = null;
    }
  }
}

/** Evita disparar la búsqueda en cada tecla; espera una pausa del usuario. */
function debounce(fn, esperaMs) {
  let temporizador;
  return (...args) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => fn(...args), esperaMs);
  };
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
