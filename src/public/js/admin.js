/* =============================================================================
   Cafetería Origen — lógica del panel de administración (GraphQL)
   ============================================================================= */
(function () {
  'use strict';

  var usuario = null;
  var ESTADOS_PEDIDO = ['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO'];
  var ROLES = ['CLIENTE', 'MOZO', 'BARISTA', 'ADMIN'];

  /* ------------------------------------------------------------- operaciones */
  var QUERY_YO =
    'query SesionActual {' +
    '  yo { id usuario rol }' +
    '}';

  var MUTATION_LOGIN =
    'mutation IniciarSesion($usuario: String!, $contrasena: String!) {' +
    '  login(usuario: $usuario, contrasena: $contrasena) { id usuario rol }' +
    '}';

  var MUTATION_LOGOUT =
    'mutation CerrarSesion {' +
    '  logout' +
    '}';

  var QUERY_PEDIDOS =
    'query ListarPedidos($limite: Int, $desplazamiento: Int) {' +
    '  pedidos(limite: $limite, desplazamiento: $desplazamiento) {' +
    '    id' +
    '    estado' +
    '    total' +
    '    creadoEn' +
    '    mesa { numero }' +
    '  }' +
    '}';

  var MUTATION_CAMBIAR_ESTADO =
    'mutation CambiarEstadoPedido($id: ID!, $estado: EstadoPedido!) {' +
    '  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }' +
    '}';

  var QUERY_PRODUCTOS =
    'query ListarProductosAdmin($limite: Int) {' +
    '  productos(limite: $limite) {' +
    '    id' +
    '    nombre' +
    '    tipo' +
    '    precio' +
    '    variedad { nombre }' +
    '  }' +
    '}';

  var QUERY_REPORTE_ORIGEN =
    'query ReportePorOrigen($desde: String, $hasta: String) {' +
    '  reportePorOrigen(desde: $desde, hasta: $hasta) {' +
    '    origen' +
    '    unidades' +
    '    facturado' +
    '  }' +
    '}';

  var QUERY_USUARIOS =
    'query ListarUsuarios($limite: Int) {' +
    '  usuarios(limite: $limite) { id usuario rol }' +
    '}';

  var MUTATION_CAMBIAR_ROL =
    'mutation CambiarRol($usuarioId: ID!, $rol: Rol!) {' +
    '  cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol }' +
    '}';

  var MUTATION_PROBAR_CONEXION =
    'mutation ProbarConexion($host: String!) {' +
    '  probarConexion(host: $host)' +
    '}';

  /* ---------------------------------------------------------------- utils */
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function money(valor) {
    return Number(valor || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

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
    if (!contenedor) return;
    contenedor.textContent = '';
    nodos.forEach(function (nodo) { contenedor.appendChild(nodo); });
  }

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

  function feedback(el, mensaje, ok) {
    if (!el) return;
    el.className = 'form-feedback ' + (ok ? 'is-ok' : 'is-error');
    el.textContent = mensaje;
  }

  /* ------------------------------------------------------------------ login */
  function iniciarSesion(evento) {
    evento.preventDefault();
    var caja = $('#login-feedback');
    caja.className = 'form-feedback';

    window.consultar(MUTATION_LOGIN, {
      usuario: $('#login-usuario').value.trim(),
      contrasena: $('#login-password').value,
    }).then(function (resp) {
      if (!resp.ok) {
        feedback(caja, 'No pudimos iniciar sesión: ' + (resp.error || 'error desconocido'), false);
        return;
      }
      usuario = resp.data.login;
      mostrarPanel();
    });
  }

  function cerrarSesion() {
    window.consultar(MUTATION_LOGOUT, {}).then(function () {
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
      crear('strong', { texto: usuario.usuario }),
      document.createTextNode(' · rol: '),
      crear('strong', { texto: usuario.rol }),
    ]);
    $('#panel-bienvenida').textContent = 'Hola, ' + usuario.usuario;
    cargarTodo();
  }

  function cargarTodo() {
    cargarPedidos();
    cargarProductos();
    cargarReportes();
    cargarUsuarios();
  }

  /* --------------------------------------------------------------- pedidos */
  function tablaPedidos(filas, conAcciones) {
    if (!filas || filas.length === 0) return [crear('p', { clase: 'empty', texto: 'No hay pedidos.' })];

    var encabezados = ['#', 'Mesa', 'Estado', { texto: 'Total', clase: 'num' }, 'Fecha'];
    if (conAcciones) encabezados.push('Acciones');

    return tabla(encabezados, filas.map(function (p) {
      var celdas = [
        crear('td', { texto: p.id }),
        crear('td', { texto: p.mesa ? 'Mesa ' + p.mesa.numero : 'Barra' }),
        crear('td', {}, [crear('span', { clase: 'badge badge-' + p.estado.toLowerCase(), texto: p.estado })]),
        crear('td', { clase: 'num', texto: money(p.total) }),
        crear('td', { texto: new Date(p.creadoEn).toLocaleString('es-AR') }),
      ];
      if (conAcciones) {
        celdas.push(crear('td', {}, [
          crear('select', { 'data-pedido': p.id, clase: 'sel-estado' },
            ESTADOS_PEDIDO.map(function (e) {
              return crear('option', { value: e, selected: e === p.estado, texto: e });
            })),
        ]));
      }
      return celdas;
    }));
  }

  function cargarPedidos() {
    window.consultar(QUERY_PEDIDOS, { limite: 20, desplazamiento: 0 }).then(function (resp) {
      if (!resp.ok) {
        pintar($('#tabla-pedidos'), [crear('p', { clase: 'empty', texto: 'Error: ' + resp.error })]);
        return;
      }
      var pedidos = (resp.data && resp.data.pedidos) || [];
      var puedeCambiar = usuario && (usuario.rol === 'BARISTA' || usuario.rol === 'ADMIN');
      pintar($('#tabla-pedidos'), tablaPedidos(pedidos, puedeCambiar));
      pintar($('#tabla-ultimos'), tablaPedidos(pedidos.slice(0, 5), false));
    });
  }

  function cambiarEstado(evento) {
    var select = evento.target.closest('.sel-estado');
    if (!select) return;
    var id = select.getAttribute('data-pedido');
    window.consultar(MUTATION_CAMBIAR_ESTADO, {
      id: String(id),
      estado: select.value,
    }).then(function (resp) {
      if (!resp.ok) {
        feedback($('#reporte-feedback'), 'No se pudo cambiar el estado: ' + resp.error, false);
        alert('No se pudo cambiar el estado: ' + resp.error);
      }
      cargarPedidos();
    });
  }

  /* ------------------------------------------------------------- productos */
  function cargarProductos() {
    window.consultar(QUERY_PRODUCTOS, { limite: 20 }).then(function (resp) {
      if (!resp.ok) {
        pintar($('#tabla-productos'), [crear('p', { clase: 'empty', texto: 'Error: ' + resp.error })]);
        return;
      }
      var productos = (resp.data && resp.data.productos) || [];
      var encabezados = ['#', 'Nombre', 'Tipo', 'Origen', { texto: 'Precio', clase: 'num' }];

      pintar($('#tabla-productos'), tabla(encabezados, productos.map(function (p) {
        return [
          crear('td', { texto: p.id }),
          crear('td', { texto: p.nombre }),
          crear('td', { texto: p.tipo }),
          crear('td', { texto: p.variedad ? p.variedad.nombre : '—' }),
          crear('td', { clase: 'num', texto: money(p.precio) }),
        ];
      })));
    });
  }

  /* -------------------------------------------------------------- reportes */
  function cargarReportes() {
    window.consultar(QUERY_REPORTE_ORIGEN, {}).then(function (resp) {
      if (!resp.ok) {
        pintar($('#kpis'), kpis([{ label: 'Reporte por origen', value: 'Solo ADMIN' }]));
        pintar($('#kpis-reportes'), kpis([{ label: 'Reporte por origen', value: 'Solo ADMIN' }]));
        return;
      }
      var filas = (resp.data && resp.data.reportePorOrigen) || [];
      var totalFacturado = filas.reduce(function (acc, r) { return acc + Number(r.facturado || 0); }, 0);
      var totalUnidades = filas.reduce(function (acc, r) { return acc + Number(r.unidades || 0); }, 0);

      var resumenKpis = [
        { label: 'Facturación total', value: money(totalFacturado) },
        { label: 'Unidades vendidas', value: String(totalUnidades) },
        { label: 'Orígenes con ventas', value: String(filas.length) },
      ];
      pintar($('#kpis'), kpis(resumenKpis));
      pintar($('#kpis-reportes'), kpis(resumenKpis));

      var encabezados = ['Origen', { texto: 'Unidades', clase: 'num' }, { texto: 'Facturado', clase: 'num' }];
      pintar($('#tabla-ventas'), tabla(encabezados, filas.map(function (r) {
        return [
          crear('td', { texto: r.origen }),
          crear('td', { clase: 'num', texto: r.unidades }),
          crear('td', { clase: 'num', texto: money(r.facturado) }),
        ];
      })));
    });
  }

  /* -------------------------------------------------------------- usuarios */
  function cargarUsuarios() {
    window.consultar(QUERY_USUARIOS, { limite: 20 }).then(function (resp) {
      if (!resp.ok) {
        pintar($('#tabla-usuarios'), [crear('p', { clase: 'empty', texto: 'Solo disponible para ADMIN.' })]);
        return;
      }
      var usuarios = (resp.data && resp.data.usuarios) || [];
      var encabezados = ['#', 'Usuario', 'Rol', 'Acciones'];
      pintar($('#tabla-usuarios'), tabla(encabezados, usuarios.map(function (u) {
        return [
          crear('td', { texto: u.id }),
          crear('td', { texto: u.usuario }),
          crear('td', {}, [crear('span', { clase: 'badge' + (u.rol === 'ADMIN' ? ' badge-admin' : ''), texto: u.rol })]),
          crear('td', {}, [
            crear('select', { 'data-usuario': u.id, clase: 'sel-rol' },
              ROLES.map(function (r) {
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

    window.consultar(MUTATION_CAMBIAR_ROL, {
      usuarioId: String(id),
      rol: select.value,
    }).then(function (resp) {
      if (!resp.ok) {
        alert('No se pudo actualizar el rol: ' + resp.error);
      }
      cargarUsuarios();
    });
  }

  /* ----------------------------------------------------------- herramientas */
  function probarConexion(evento) {
    evento.preventDefault();
    var salida = $('#salida-conexion');
    salida.textContent = 'Probando…';

    window.consultar(MUTATION_PROBAR_CONEXION, {
      host: $('#conexion-host').value.trim(),
    }).then(function (resp) {
      if (!resp.ok) {
        salida.textContent = 'Error: ' + resp.error;
        return;
      }
      var ok = resp.data && resp.data.probarConexion;
      salida.textContent = ok
        ? 'Conexión exitosa con el host.'
        : 'No se pudo conectar con el host.';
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
    $('#btn-reporte-variedad').addEventListener('click', cargarReportes);
    $('#tabla-usuarios').addEventListener('change', cambiarRol);
    $('#form-conexion').addEventListener('submit', probarConexion);

    window.consultar(QUERY_YO, {}).then(function (resp) {
      if (resp.ok && resp.data && resp.data.yo) {
        usuario = resp.data.yo;
        mostrarPanel();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());