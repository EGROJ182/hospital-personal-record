'use strict';

/**
 * ApiService
 * Único punto de comunicación con el backend. Centraliza: la URL base,
 * el envío del token JWT en el header Authorization, y la traducción de
 * respuestas no exitosas en excepciones con mensaje legible.
 *
 * El token se guarda en sessionStorage (se borra al cerrar la pestaña),
 * nunca en una variable global expuesta ni en localStorage persistente,
 * como medida razonable frente a robo de sesión de larga duración.
 * En un entorno de producción real, lo ideal es una cookie httpOnly
 * emitida por el propio backend.
 */
class ApiService {
  #baseUrl;

  constructor(baseUrl) {
    this.#baseUrl = baseUrl;
  }

  #obtenerToken() {
    return sessionStorage.getItem('hc_token');
  }

  guardarToken(token) {
    sessionStorage.setItem('hc_token', token);
  }

  limpiarToken() {
    sessionStorage.removeItem('hc_token');
  }

  hayToken() {
    return Boolean(this.#obtenerToken());
  }

  async #solicitar(ruta, opciones = {}) {
    const token = this.#obtenerToken();
    const headers = { 'Content-Type': 'application/json', ...(opciones.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;

    let respuesta;
    try {
      respuesta = await fetch(`${this.#baseUrl}${ruta}`, { ...opciones, headers });
    } catch (error) {
      throw new Error('No fue posible conectar con el servidor. Verifique su conexión o la URL de la API.');
    }

    if (respuesta.status === 204) return null;

    let cuerpo = null;
    try {
      cuerpo = await respuesta.json();
    } catch (error) {
      cuerpo = null;
    }

    if (!respuesta.ok) {
      const detalle = cuerpo && cuerpo.details && cuerpo.details.length
        ? ` (${cuerpo.details.map((d) => d.mensaje).join(', ')})`
        : '';
      throw new Error(`${(cuerpo && cuerpo.error) || 'Ocurrió un error inesperado.'}${detalle}`);
    }

    return cuerpo;
  }

  get(ruta) {
    return this.#solicitar(ruta, { method: 'GET' });
  }

  post(ruta, datos) {
    return this.#solicitar(ruta, { method: 'POST', body: JSON.stringify(datos) });
  }

  put(ruta, datos) {
    return this.#solicitar(ruta, { method: 'PUT', body: JSON.stringify(datos) });
  }

  patch(ruta, datos) {
    return this.#solicitar(ruta, { method: 'PATCH', body: JSON.stringify(datos || {}) });
  }

  delete(ruta) {
    return this.#solicitar(ruta, { method: 'DELETE' });
  }
}

const api = new ApiService(APP_CONFIG.API_BASE_URL);
