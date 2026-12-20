/* =============================================================================
   Cafetería Origen — cola de barra (refresco cada 10 segundos)
   ============================================================================= */
(function () {
  'use strict';

  var INTERVALO_MS = 10000;
  var QUERY_COLA_BARRA =
    'query ColaBarra($limite: Int) {' +
    '  pedidos(limite: $limite) {' +
    '    id' +
    '    estado' +
    '    total' +
    '    creadoEn' +
    '    mesa { numero }' +
    '    items {' +
    '      cantidad' +
    '      producto { nombre }' +
    '    }' +
    '  }' +
    '}';

  function $(sel) { return document.querySelector(sel); }

  function crear(tag, props, hijos) {
    var nodo = document.createElement(tag);
    Object.keys(props || {}).forEach(function (clave) {
      var valor = props[clave];
      if (valor == null || valor === false) return;
      if (clave === 'texto') nodo.textContent = String(valor);
      else if (clave === 'clase') nodo.className = valor;
      else nodo.setAttribute(clave, valor === true ? '' : String(valor));
    });
    (hijos || []).forEach(function (hijo) {
      if (hijo == null) return;
      nodo.appendChild(typeof hijo === 'string' ? document.createTextNode(hijo) : hijo);
    });
    return nodo;
  }

  function pintar(contenedor, nodos) {
    contenedor.textContent = '';
    nodos.forEach(function (nodo) { contenedor.appendChild(nodo); });
  }

  function cargarCola() {
    var fb = $('#barra-feedback');
    fb.className = 'form-feedback';
    fb.textContent = '';

    window.consultar(QUERY_COLA_BARRA, { limite: 20 }).then(function (resp) {
      if (!resp.ok) {
        fb.className = 'form-feedback is-error';
        fb.textContent = 'No se pudo cargar la cola: ' + (resp.error || 'iniciá sesión como personal.');
        pintar($('#tabla-barra'), []);
        return;
      }

      var pedidos = (resp.data && resp.data.pedidos) || [];
      var activos = pedidos.filter(function (p) {
        return p.estado === 'PENDIENTE' || p.estado === 'EN_PREPARACION' || p.estado === 'LISTO';
      });

      $('#barra-ultima-actualizacion').textContent =
        'Última actualización: ' + new Date().toLocaleTimeString('es-AR') + ' · refresco cada 10 s';

      if (activos.length === 0) {
        pintar($('#tabla-barra'), [crear('p', { clase: 'empty', texto: 'No hay pedidos activos en la barra.' })]);
        return;
      }

      var encabezados = ['#', 'Destino', 'Estado', 'Detalle', 'Hora'];
      var filas = activos.map(function (p) {
        var detalle = (p.items || []).map(function (it) {
          return it.cantidad + '× ' + it.producto.nombre;
        }).join(', ');

        return [
          crear('td', { texto: p.id }),
          crear('td', { texto: p.mesa ? 'Mesa ' + p.mesa.numero : 'Para retirar' }),
          crear('td', {}, [crear('span', { clase: 'badge badge-' + p.estado.toLowerCase(), texto: p.estado })]),
          crear('td', { texto: detalle || '—' }),
          crear('td', { texto: new Date(p.creadoEn).toLocaleTimeString('es-AR') }),
        ];
      });

      pintar($('#tabla-barra'), [
        crear('thead', {}, [crear('tr', {}, encabezados.map(function (h) { return crear('th', { texto: h }); }))]),
        crear('tbody', {}, filas.map(function (celdas) { return crear('tr', {}, celdas); })),
      ]);
    });
  }

  function init() {
    $('#btn-refrescar-barra').addEventListener('click', cargarCola);
    cargarCola();
    setInterval(cargarCola, INTERVALO_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());