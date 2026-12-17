/* =============================================================================
   Cafetería Origen — lógica del panel de administración
   ============================================================================= */
(function () {
  'use strict';

  var API = '/api';
  var usuario = null;
  var productosCache = {};

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function money(valor) {
    return Number(valor || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

  /**
   * Crea un elemento del DOM sin interpretar nunca texto como HTML.
   * Los textos se asignan con textContent (corrección de XSS).
   */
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

  /** Reemplaza el contenido de un contenedor por los nodos indicados. */
  function pintar(contenedor, nodos) {
    contenedor.textContent = '';
    nodos.forEach(function (nodo) { contenedor.appendChild(nodo); });
  }

  /** Arma una tabla: encabezados (texto o {texto, clase}) y filas de celdas. */
  function tabla(encabezados, filas) {
    var celdaEncabezado = function (h) {
      return typeof h === 'string' ? crear('th', { texto: h }) : crear('th', { clase: h.clase, texto: h.texto });
    };
    return [
      crear('thead', {}, [crear('tr', {}, encabezados.map(celdaEncabezado))]),
      crear('tbody', {}, filas.map(function (celdas) { return crear('tr', {}, celdas); })),
    ];
  }

  function kpis(lista) {
    return lista.map(function (k) {
      return crear('div', { clase: 'kpi' }, [
        crear('div', { clase: 'kpi-label', texto: k.label }),
        crear('div', { clase: 'kpi-value', texto: k.value }),
      ]);
    });
  }

  // Token anti-CSRF de la sesión actual (se pide al servidor, no se fija en el HTML).
  var csrfToken = null;

  function obtenerCsrf() {
    if (csrfToken) return Promise.resolve(csrfToken);
    return fetch(API + '/csrf-token', { credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : {}; })
      .then(function (data) {
        csrfToken = data.token || null; // null si no hay sesión
        return csrfToken;
      })
      .catch(function () { return null; });
  }

  /**
   * Llama a la API. En POST/PUT/PATCH/DELETE manda el token anti-CSRF en la
   * cabecera X-CSRF-Token; si el servidor lo rechaza (por ejemplo porque la
   * sesión cambió), lo vuelve a pedir y reintenta una sola vez.
   */
  function api(url, opciones, reintento) {
    opciones = Object.assign({ credentials: 'same-origin' }, opciones || {});
    var metodo = (opciones.method || 'GET').toUpperCase();
    var cambiaDatos = ['GET', 'HEAD', 'OPTIONS'].indexOf(metodo) === -1;

    return (cambiaDatos ? obtenerCsrf() : Promise.resolve(null)).then(function (token) {
      if (token) {
        opciones.headers = Object.assign({}, opciones.headers, { 'X-CSRF-Token': token });
      }
      return fetch(API + url, opciones);
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        // Login y logout cambian la sesión: el token anterior deja de valer.
        if (url === '/auth/login' || url === '/auth/logout') csrfToken = null;

        if (res.status === 403 && data.codigo === 'CSRF' && !reintento) {
          csrfToken = null;
          return api(url, opciones, true);
        }
        return { ok: res.ok, status: res.status, data: data };
      });
    });
  }

  function postJSON(url, cuerpo) {
    return api(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo || {}),
    });
  }

  function putJSON(url, cuerpo) {
    return api(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo || {}),
    });
  }

  function patchJSON(url, cuerpo) {
    return api(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo || {}),
    });
  }

  function feedback(el, mensaje, ok) {
    el.className = 'form-feedback ' + (ok ? 'is-ok' : 'is-error');
    // CORREGIDO (XSS reflejado): el mensaje (que puede venir del servidor)
    // se muestra como texto, nunca como HTML.
    el.textContent = mensaje;
  }

  /* ------------------------------------------------------------------ login */
  function iniciarSesion(evento) {
    evento.preventDefault();
    var caja = $('#login-feedback');
    caja.className = 'form-feedback';

    postJSON('/auth/login', {
      username: $('#login-usuario').value,
      password: $('#login-password').value,
    }).then(function (resp) {
      if (!resp.ok) {
        feedback(caja, 'No pudimos iniciar sesión: ' + (resp.data.error || 'error desconocido'), false);
        return;
      }
      usuario = resp.data.usuario;
      mostrarPanel();
    });
  }

  function cerrarSesion() {
    postJSON('/auth/logout', {}).then(function () {
      usuario = null;
      $('#vista-login').hidden = false;
      $('#vista-panel').hidden = true;
      $('#admin-user').textContent = '';
    });
  }

  function mostrarPanel() {
    $('#vista-login').hidden = true;
    $('#vista-panel').hidden = false;
    pintar($('#admin-user'), [
      document.createTextNode('Sesión de '),
      crear('strong', { texto: usuario.nombre }),
      document.createTextNode(' · rol: '),
      crear('strong', { texto: usuario.rol }),
    ]);
    $('#panel-bienvenida').textContent = 'Hola, ' + usuario.nombre;
    cargarTodo();
  }

  function cargarTodo() {
    cargarResumen();
    cargarPedidos();
    cargarProductos();
    cargarReportes();
    cargarUsuarios();
  }

  /* ---------------------------------------------------------------- resumen */
  function cargarResumen() {
    api('/reportes/facturacion').then(function (f) {
      api('/reportes/mas-vendido').then(function (m) {
        api('/reportes/cantidad-vendida').then(function (c) {
          var mas = m.data.producto;
          var datos = [
            { label: 'Facturación total', value: money(f.data.facturado) },
            { label: 'Pedidos registrados', value: f.data.pedidos },
            {
              label: 'Producto más vendido',
              value: mas ? mas.nombre : '—',
            },
            {
              label: 'Unidades por tipo',
              value: Object.keys(c.data.cantidadVendida || {})
                .map(function (k) { return k + ': ' + c.data.cantidadVendida[k]; })
                .join(' · ') || '—',
            },
          ];

          pintar($('#kpis'), kpis(datos));
        });
      });
    });
  }

  /* --------------------------------------------------------------- pedidos */
  function tablaPedidos(filas, conAcciones) {
    if (!filas || filas.length === 0) return [crear('p', { clase: 'empty', texto: 'No hay pedidos.' })];

    var encabezados = ['#', 'Mesa', 'Cliente', 'Estado', { texto: 'Total', clase: 'num' }, 'Fecha'];
    if (conAcciones) encabezados.push('Acciones');

    return tabla(encabezados, filas.map(function (p) {
      var celdas = [
        crear('td', { texto: p.id }),
        crear('td', { texto: p.mesa }),
        crear('td', { texto: p.cliente }),
        crear('td', {}, [crear('span', { clase: 'badge badge-' + p.estado, texto: p.estado })]),
        crear('td', { clase: 'num', texto: money(p.total) }),
        crear('td', { texto: new Date(p.creado_en).toLocaleString('es-AR') }),
      ];
      if (conAcciones) {
        celdas.push(crear('td', {}, [
          crear('select', { 'data-pedido': p.id, clase: 'sel-estado' },
            ['abierto', 'preparando', 'listo', 'entregado'].map(function (e) {
              return crear('option', { value: e, selected: e === p.estado, texto: e });
            })),
        ]));
      }
      return celdas;
    }));
  }

  function cargarPedidos() {
    api('/pedidos').then(function (resp) {
      var pedidos = resp.data.pedidos || [];
      pintar($('#tabla-pedidos'), tablaPedidos(pedidos, true));
      pintar($('#tabla-ultimos'), tablaPedidos(pedidos.slice(0, 5), false));
    });
  }

  function cambiarEstado(evento) {
    var select = evento.target.closest('.sel-estado');
    if (!select) return;
    var id = select.getAttribute('data-pedido');
    patchJSON('/pedidos/' + id + '/estado', { estado: select.value }).then(function (resp) {
      if (!resp.ok) {
        alert('No se pudo cambiar el estado: ' + (resp.data.error || 'error'));
      }
      cargarPedidos();
    });
  }

  /* ------------------------------------------------------------- productos */
  function cargarProductos() {
    api('/productos').then(function (resp) {
      var productos = resp.data.productos || [];
      productosCache = {};
      var encabezados = ['#', 'Nombre', 'Tipo', 'Origen', { texto: 'Precio', clase: 'num' }, 'Acciones'];

      pintar($('#tabla-productos'), tabla(encabezados, productos.map(function (p) {
        productosCache[p.id] = p;
        return [
          crear('td', { texto: p.id }),
          crear('td', { texto: p.nombre }),
          crear('td', { texto: p.tipo }),
          crear('td', { texto: p.variedad || '—' }),
          crear('td', { clase: 'num', texto: money(p.precio) }),
          crear('td', {}, [crear('button', { clase: 'link-danger', 'data-borrar': p.id, texto: 'Borrar' })]),
        ];
      })));
    });
  }

  function guardarProducto(evento) {
    evento.preventDefault();
    var caja = $('#producto-feedback');
    var id = $('#producto-id').value;

    var cuerpo = {
      nombre: $('#p-nombre').value,
      tipo: $('#p-tipo').value,
      variedad: $('#p-variedad').value || null,
      tamano: $('#p-tamano').value || null,
      gramos: $('#p-gramos').value ? Number($('#p-gramos').value) : null,
      precio_base: Number($('#p-precio-base').value || 0),
      precio_por_gramo: Number($('#p-precio-gramo').value || 0),
      descripcion: $('#p-descripcion').value,
    };

    var peticion = id ? putJSON('/admin/productos/' + id, cuerpo) : postJSON('/admin/productos', cuerpo);

    peticion.then(function (resp) {
      if (!resp.ok) {
        feedback(caja, 'No se pudo guardar: ' + (resp.data.error || 'error desconocido'), false);
        return;
      }
      feedback(caja, 'Producto guardado correctamente.', true);
      $('#form-producto').reset();
      $('#producto-id').value = '';
      cargarProductos();
    });
  }

  function borrarProducto(evento) {
    var btn = evento.target.closest('[data-borrar]');
    if (!btn) return;
    var id = btn.getAttribute('data-borrar');
    if (!confirm('¿Borrar el producto #' + id + '?')) return;

    api('/admin/productos/' + id, { method: 'DELETE' }).then(function (resp) {
      if (!resp.ok) alert('No se pudo borrar: ' + (resp.data.error || 'error'));
      cargarProductos();
    });
  }

  function limpiarFormularioProducto() {
    $('#form-producto').reset();
    $('#producto-id').value = '';
  }

  /* ---------------------------------------------------------------- upload */
  function subirArchivo(evento) {
    evento.preventDefault();
    var caja = $('#upload-feedback');
    var input = $('#archivo-subida');
    if (!input.files || !input.files[0]) {
      feedback(caja, 'Elegí un archivo primero.', false);
      return;
    }

    var archivo = input.files[0];
    var lector = new FileReader();

    lector.onload = function () {
      var base64 = String(lector.result).split(',')[1] || '';
      postJSON('/admin/subir-archivo', {
        nombre: archivo.name,
        contenidoBase64: base64,
      }).then(function (resp) {
        if (!resp.ok) {
          feedback(caja, 'No se pudo subir: ' + (resp.data.error || 'error desconocido'), false);
          return;
        }
        feedback(caja, 'Archivo subido a ' + resp.data.url, true);
      });
    };

    lector.readAsDataURL(archivo);
  }

  /* -------------------------------------------------------------- reportes */
  function cargarReportes() {
    api('/reportes/facturacion').then(function (f) {
      api('/reportes/ticket-promedio').then(function (t) {
        api('/reportes/mas-vendido').then(function (m) {
          var mas = m.data.producto;
          pintar($('#kpis-reportes'), kpis([
            { label: 'Facturación', value: money(f.data.facturado) },
            { label: 'Pedidos', value: f.data.pedidos },
            { label: 'Ticket promedio', value: money(t.data.promedio) },
            { label: 'Más vendido', value: mas ? mas.nombre + ' (' + mas.unidades + ')' : '—' },
          ]));
        });
      });
    });
  }

  function consultarVentas() {
    var caja = $('#reporte-feedback');
    var variedad = $('#reporte-variedad').value;

    api('/reportes/ventas-por-variedad?variedad=' + encodeURIComponent(variedad)).then(function (resp) {
      if (!resp.ok) {
        feedback(caja, 'Error: ' + (resp.data.error || 'desconocido'), false);
        pintar($('#tabla-ventas'), []);
        return;
      }
      var ventas = resp.data.ventas || [];
      var encabezados = ['Origen', 'Producto', { texto: 'Unidades', clase: 'num' }, { texto: 'Total', clase: 'num' }];
      pintar($('#tabla-ventas'), tabla(encabezados, ventas.map(function (v) {
        return [
          crear('td', { texto: v.variedad }),
          crear('td', { texto: v.nombre }),
          crear('td', { clase: 'num', texto: v.unidades }),
          crear('td', { clase: 'num', texto: money(v.total) }),
        ];
      })));
      feedback(caja, 'Consulta realizada.', true);
    });
  }

  /* -------------------------------------------------------------- usuarios */
  function cargarUsuarios() {
    api('/admin/usuarios').then(function (resp) {
      var usuarios = resp.data.usuarios || [];
      var encabezados = ['#', 'Usuario', 'Nombre', 'Rol', 'Acciones'];
      pintar($('#tabla-usuarios'), tabla(encabezados, usuarios.map(function (u) {
        return [
          crear('td', { texto: u.id }),
          crear('td', { texto: u.username }),
          crear('td', { texto: u.nombre }),
          crear('td', {}, [crear('span', { clase: 'badge' + (u.rol === 'admin' ? ' badge-admin' : ''), texto: u.rol })]),
          crear('td', {}, [
            crear('select', { 'data-usuario': u.id, clase: 'sel-rol' },
              ['cliente', 'mozo', 'barista', 'admin'].map(function (r) {
                return crear('option', { value: r, selected: r === u.rol, texto: r });
              })),
          ]),
        ];
      })));
    });
  }

  function cambiarRol(evento) {
    var select = evento.target.closest('.sel-rol');
    if (!select) return;
    var id = select.getAttribute('data-usuario');

    putJSON('/admin/usuarios/' + id, { rol: select.value }).then(function (resp) {
      if (!resp.ok) alert('No se pudo actualizar: ' + (resp.data.error || 'error'));
      cargarUsuarios();
    });
  }

  function cambiarPassword(evento) {
    evento.preventDefault();
    var caja = $('#password-feedback');
    postJSON('/admin/cambiar-contrasena', { nueva: $('#nueva-password').value }).then(function (resp) {
      if (!resp.ok) {
        feedback(caja, 'No se pudo cambiar: ' + (resp.data.error || 'error desconocido'), false);
        return;
      }
      feedback(caja, 'Contraseña actualizada.', true);
      $('#nueva-password').value = '';
    });
  }

  /* ----------------------------------------------------------- herramientas */
  function probarConexion(evento) {
    evento.preventDefault();
    var salida = $('#salida-conexion');
    salida.textContent = 'Probando…';

    postJSON('/admin/probar-conexion', { host: $('#conexion-host').value }).then(function (resp) {
      if (!resp.ok) {
        salida.textContent = 'Error: ' + (resp.data.error || 'desconocido');
        return;
      }
      salida.textContent =
        '$ ' + resp.data.comando + '\n\n' +
        (resp.data.salida || '') +
        (resp.data.error ? '\n[stderr]\n' + resp.data.error : '');
    });
  }

  function verDiagnostico() {
    var salida = $('#salida-diagnostico');
    salida.textContent = 'Cargando…';
    api('/_diagnostico').then(function (resp) {
      salida.textContent = JSON.stringify(resp.data, null, 2);
    });
  }

  /* ------------------------------------------------------------------ tabs */
  function activarTab(evento) {
    var tab = evento.target.closest('.tab');
    if (!tab) return;
    var vista = tab.getAttribute('data-vista');
    $$('.tab').forEach(function (t) { t.classList.remove('is-active'); });
    tab.classList.add('is-active');
    $$('.tab-panel').forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-panel') === vista);
    });
  }

  /* ------------------------------------------------------------------ init */
  function init() {
    // CORREGIDO (VUL-08): se usa textContent, que nunca interpreta el valor
    // como HTML, asi que un <script> en el parametro queda como texto plano.
    var params = new URLSearchParams(window.location.search);
    var objetivo = params.get('vista');
    if (objetivo) {
      $('#panel-bienvenida').textContent = 'Panel ' + objetivo;
    }

    $('#form-login').addEventListener('submit', iniciarSesion);
    $('#btn-logout').addEventListener('click', cerrarSesion);
    $('#btn-refrescar').addEventListener('click', cargarTodo);
    $('#tabs').addEventListener('click', activarTab);
    $('#tabla-pedidos').addEventListener('change', cambiarEstado);
    $('#tabla-productos').addEventListener('click', borrarProducto);
    $('#form-producto').addEventListener('submit', guardarProducto);
    $('#btn-limpiar-producto').addEventListener('click', limpiarFormularioProducto);
    $('#form-upload').addEventListener('submit', subirArchivo);
    $('#form-password').addEventListener('submit', cambiarPassword);
    $('#btn-reporte-variedad').addEventListener('click', consultarVentas);
    $('#tabla-usuarios').addEventListener('change', cambiarRol);
    $('#form-conexion').addEventListener('submit', probarConexion);
    $('#btn-diagnostico').addEventListener('click', verDiagnostico);

    // ¿Ya hay sesión?
    api('/auth/yo').then(function (resp) {
      if (resp.ok) {
        usuario = resp.data.usuario;
        mostrarPanel();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
