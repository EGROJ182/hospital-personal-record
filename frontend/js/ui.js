'use strict';

/**
 * UiHelper
 * Agrupa utilidades de presentación reutilizables: notificaciones toast,
 * apertura/cierre de modales y saneamiento de texto antes de inyectarlo
 * en el DOM (defensa contra XSS al pintar datos que vienen de la API).
 */
class UiHelper {
  constructor() {
    this.contenedorToasts = document.getElementById('toasts');
  }

  /** Convierte texto arbitrario en HTML seguro para insertar con innerHTML. */
  escapar(texto) {
    if (texto === null || texto === undefined) return '';
    return String(texto)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  toast(mensaje, tipo = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${tipo === 'error' ? 'toast--error' : tipo === 'exito' ? 'toast--exito' : ''}`;
    el.textContent = mensaje;
    this.contenedorToasts.appendChild(el);

    setTimeout(() => {
      el.classList.add('saliendo');
      setTimeout(() => el.remove(), 200);
    }, 3800);
  }

  abrirModal(idFondo) {
    document.getElementById(idFondo).classList.remove('oculto');
  }

  cerrarModal(idFondo) {
    document.getElementById(idFondo).classList.add('oculto');
  }
}

const ui = new UiHelper();
