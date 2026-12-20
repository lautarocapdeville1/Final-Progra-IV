/* =============================================================================
   Cafetería Origen — cliente GraphQL mínimo
   ============================================================================= */
(function () {
  'use strict';

  var ENDPOINT = '/graphql';

  /**
   * Ejecuta una operación GraphQL contra /graphql.
   * Envía cookies de sesión (same-origin) y devuelve { ok, data, errors, error }.
   *
   * @param {string} operacion - Query o Mutation con nombre.
   * @param {Object} [variables={}] - Variables de la operación.
   * @returns {Promise<{ok: boolean, data: any, errors: Array, error: string|null}>}
   */
  function consultar(operacion, variables) {
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'same-origin',
      body: JSON.stringify({
        query: operacion,
        variables: variables || {},
      }),
    })
      .then(function (res) {
        return res.json().catch(function () {
          return { errors: [{ message: 'Respuesta inválida del servidor (' + res.status + ').' }] };
        }).then(function (json) {
          var errors = Array.isArray(json.errors) ? json.errors : [];
          if (!res.ok || errors.length > 0) {
            var mensaje = errors.length > 0
              ? errors.map(function (e) { return e.message; }).join(' | ')
              : 'Error de red (' + res.status + ').';
            return {
              ok: false,
              data: json.data || null,
              errors: errors,
              error: mensaje,
            };
          }
          return {
            ok: true,
            data: json.data || null,
            errors: [],
            error: null,
          };
        });
      })
      .catch(function () {
        return {
          ok: false,
          data: null,
          errors: [{ message: 'Error de conexión con el servidor.' }],
          error: 'Error de conexión con el servidor.',
        };
      });
  }

  window.consultar = consultar;
}());
