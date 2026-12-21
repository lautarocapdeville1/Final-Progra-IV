/* =============================================================================
   Cafetería Origen — lógica del sitio público (GraphQL)
   ============================================================================= */
(function () {
  'use strict';

  var CARRITO_KEY = 'origen.carrito';

  var estado = {
    tipo: '',
    origen: '',
    texto: '',
    carrito: cargarCarrito(),
  };

  /* ------------------------------------------------------------- operaciones */
  var QUERY_PRODUCTOS =
    'query ListarProductos($filtro: FiltroProductos, $limite: Int, $desplazamiento: Int) {' +
    '  productos(filtro: $filtro, limite: $limite, desplazamiento: $desplazamiento) {' +
    '    id' +
    '    tipo' +
    '    nombre' +
    '    tamanio' +
    '    gramosCafe' +
    '    precio' +
    '    variedad {' +
    '      nombre' +
    '      descripcion' +
    '    }' +
    '  }' +
    '}';

  var MUTATION_CREAR_PEDIDO =
    'mutation CrearPedido($input: NuevoPedidoInput!) {' +
    '  crearPedido(input: $input) {' +
    '    id' +
    '    estado' +
    '    total' +
    '    mesa {' +
    '      numero' +
    '    }' +
    '  }' +
    '}';

  var QUERY_RESENAS =
    'query ListarResenas($limite: Int, $desplazamiento: Int) {' +
    '  resenas(limite: $limite, desplazamiento: $desplazamiento) {' +
    '    id' +
    '    autor' +
    '    texto' +
    '    puntaje' +
    '    creadaEn' +
    '  }' +
    '}';

  var MUTATION_CREAR_RESENA =
    'mutation CrearResena($texto: String!, $puntaje: Int!) {' +
    '  crearResena(texto: $texto, puntaje: $puntaje) {' +
    '    id' +
    '    autor' +
    '    texto' +
    '    puntaje' +
    '  }' +
    '}';

  /* ---------------------------------------------------------------- utils */
  function $(sel) { return document.querySelector(sel); }

  function money(valor) {
    var n = Number(valor || 0);
    return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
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
    contenedor.textContent = '';
    nodos.forEach(function (nodo) { contenedor.appendChild(nodo); });
  }

  function vacio(mensaje) {
    return crear('p', { clase: 'empty', texto: mensaje });
  }

  function guardarCarrito() {
    try {
      localStorage.setItem(CARRITO_KEY, JSON.stringify(estado.carrito));
    } catch (e) { /* almacenamiento no disponible */ }
  }

  function cargarCarrito() {
    try {
      return JSON.parse(localStorage.getItem(CARRITO_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  /* ------------------------------------------------------------- catálogo */
  function cargarProductos() {
    var filtro = {};
    if (estado.tipo) filtro.tipo = estado.tipo;
    if (estado.origen) filtro.origen = estado.origen;
    if (estado.texto) filtro.texto = estado.texto;

    var variables = {
      filtro: Object.keys(filtro).length > 0 ? filtro : null,
      limite: 20,
      desplazamiento: 0,
    };

    return window.consultar(QUERY_PRODUCTOS, variables).then(function (resp) {
      if (!resp.ok) {
        renderErrorProductos(resp.error);
        return;
      }
      var productos = (resp.data && resp.data.productos) || [];
      renderProductos(productos);
      renderResultado(filtro, productos.length);
    });
  }

  function renderProductos(productos) {
    var grid = $('#productos-grid');

    if (!productos || productos.length === 0) {
      pintar(grid, [vacio('No encontramos productos con esos filtros.')]);
      return;
    }

    pintar(grid, productos.map(function (p) {
      window.__productos[p.id] = p;
      var origenNombre = p.variedad ? p.variedad.nombre : null;
      var desc = p.variedad && p.variedad.descripcion ? p.variedad.descripcion : '';

      return crear('article', { clase: 'product-card' }, [
        crear('div', { clase: 'product-top' }, [
          crear('h3', { clase: 'product-name', texto: p.nombre }),
          crear('span', { clase: 'product-price', texto: money(p.precio) }),
        ]),
        crear('div', { clase: 'product-tags' }, [
          crear('span', { clase: 'tag', texto: p.tipo }),
          origenNombre ? crear('span', { clase: 'tag tag-origen', texto: origenNombre }) : null,
          p.tamanio ? crear('span', { clase: 'tag', texto: p.tamanio }) : null,
        ]),
        desc ? crear('p', { clase: 'product-desc', texto: desc }) : null,
        crear('button', { clase: 'btn btn-ghost btn-agregar', 'data-id': p.id, texto: 'Agregar' }),
      ]);
    }));
  }

  function renderResultado(filtros, total) {
    var el = $('#resultado-busqueda');
    if (filtros && filtros.texto) {
      el.textContent = '';
      el.appendChild(document.createTextNode('Resultados para '));
      var strong = document.createElement('strong');
      strong.textContent = filtros.texto;
      el.appendChild(strong);
      el.appendChild(document.createTextNode(' — ' + total + ' producto(s)'));
    } else {
      el.textContent = total + ' producto(s) en el menú';
    }
  }

  function renderErrorProductos(mensaje) {
    pintar($('#productos-grid'), [vacio('No se pudo cargar el menú: ' + (mensaje || 'error desconocido'))]);
  }

  /* --------------------------------------------------------------- carrito */
  function agregarAlCarrito(productoId) {
    var existente = null;
    for (var i = 0; i < estado.carrito.length; i++) {
      if (String(estado.carrito[i].id) === String(productoId)) existente = estado.carrito[i];
    }
    if (existente) {
      existente.cantidad += 1;
    } else {
      var prod = window.__productos[productoId];
      estado.carrito.push({
        id: productoId,
        nombre: prod ? prod.nombre : 'Producto',
        precio: prod ? prod.precio : 0,
        cantidad: 1,
      });
    }
    guardarCarrito();
    renderCarrito();
  }

  function cambiarCantidad(indice, delta) {
    var item = estado.carrito[indice];
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function quitarDelCarrito(indice) {
    estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function renderCarrito() {
    var cont = $('#carrito');
    var lista = $('#resumen-carrito');
    var total = 0;

    if (estado.carrito.length === 0) {
      pintar(cont, [vacio('El carrito está vacío.')]);
      pintar(lista, []);
      $('#resumen-total').textContent = money(0);
      return;
    }

    pintar(cont, estado.carrito.map(function (item, i) {
      var subtotal = item.precio * item.cantidad;
      total += subtotal;
      return crear('div', { clase: 'cart-item' }, [
        crear('div', {}, [
          crear('div', { clase: 'cart-item-name', texto: item.nombre }),
          crear('div', { clase: 'cart-item-meta', texto: money(item.precio) + ' c/u' }),
        ]),
        crear('div', { clase: 'qty-control' }, [
          crear('button', { type: 'button', 'data-acc': 'menos', 'data-i': i, texto: '\u2212' }),
          crear('span', { texto: item.cantidad }),
          crear('button', { type: 'button', 'data-acc': 'mas', 'data-i': i, texto: '+' }),
        ]),
        crear('div', {}, [
          crear('div', { clase: 'cart-item-price', texto: money(subtotal) }),
          crear('button', { type: 'button', clase: 'link-danger', 'data-acc': 'quitar', 'data-i': i, texto: 'Quitar' }),
        ]),
      ]);
    }));

    pintar(lista, estado.carrito.map(function (item) {
      return crear('li', {}, [
        crear('span', { texto: item.nombre + ' × ' + item.cantidad }),
        crear('span', { texto: money(item.precio * item.cantidad) }),
      ]);
    }));

    $('#resumen-total').textContent = money(total);
  }

  /* ---------------------------------------------------------------- pedidos */
  function enviarPedido(evento) {
    evento.preventDefault();
    var feedback = $('#pedido-feedback');
    feedback.className = 'form-feedback';

    if (estado.carrito.length === 0) {
      feedback.className = 'form-feedback is-error';
      feedback.textContent = 'Agregá al menos un producto antes de enviar el pedido.';
      return;
    }

    var mesaRaw = $('#pedido-mesa').value.trim();
    var mesaId = null;
    if (mesaRaw !== '') {
      mesaId = Number(mesaRaw);
      if (!Number.isInteger(mesaId) || mesaId <= 0) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'El número de mesa debe ser un entero positivo (o dejalo vacío para retirar en barra).';
        return;
      }
    }

    feedback.textContent = 'Enviando…';

    var input = {
      items: estado.carrito.map(function (item) {
        return { productoId: String(item.id), cantidad: item.cantidad };
      }),
    };
    if (mesaId !== null) input.mesaId = mesaId;

    window.consultar(MUTATION_CREAR_PEDIDO, { input: input }).then(function (resp) {
      if (!resp.ok) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No pudimos enviar el pedido: ' + (resp.error || 'error desconocido');
        return;
      }
      var pedido = resp.data.crearPedido;
      var destino = pedido.mesa ? 'mesa ' + pedido.mesa.numero : 'retiro en barra';
      feedback.className = 'form-feedback is-ok';
      feedback.textContent = '¡Pedido #' + pedido.id + ' recibido! Total ' + money(pedido.total) +
        ' (' + destino + ', estado: ' + pedido.estado + ').';
      estado.carrito = [];
      guardarCarrito();
      renderCarrito();
      $('#form-pedido').reset();
    });
  }

  /* --------------------------------------------------------------- reseñas */
  function cargarResenas() {
    return window.consultar(QUERY_RESENAS, { limite: 20, desplazamiento: 0 }).then(function (resp) {
      var cont = $('#lista-resenas');
      if (!resp.ok) {
        pintar(cont, [vacio('No se pudieron cargar las reseñas: ' + (resp.error || 'error desconocido'))]);
        return;
      }
      var resenas = (resp.data && resp.data.resenas) || [];
      if (resenas.length === 0) {
        pintar(cont, [vacio('Todavía no hay reseñas. ¡Sé el primero!')]);
        return;
      }
      pintar(cont, resenas.map(function (c) {
        var estrellas = '';
        for (var i = 0; i < Number(c.puntaje || 0); i++) estrellas += '★';
        return crear('article', { clase: 'review' }, [
          crear('div', { clase: 'review-head' }, [
            crear('span', { clase: 'review-author', texto: c.autor }),
            crear('span', { clase: 'review-stars', texto: estrellas }),
          ]),
          crear('p', { clase: 'review-text', texto: c.texto }),
        ]);
      }));
    });
  }

  function enviarResena(evento) {
    evento.preventDefault();
    var feedback = $('#resena-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Publicando…';

    var variables = {
      texto: $('#resena-texto').value.trim(),
      puntaje: Number($('#resena-calificacion').value),
    };

    window.consultar(MUTATION_CREAR_RESENA, variables).then(function (resp) {
      if (!resp.ok) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No se pudo publicar: ' + (resp.error || 'error desconocido');
        return;
      }
      feedback.className = 'form-feedback is-ok';
      feedback.textContent = '¡Gracias por tu reseña!';
      $('#form-resena').reset();
      cargarResenas();
    });
  }

  /* ------------------------------------------------------------- listeners */
  function init() {
    window.__productos = {};

    document.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('is-active'); });
        chip.classList.add('is-active');
        estado.tipo = chip.getAttribute('data-tipo');
        cargarProductos();
      });
    });

    $('#filtro-variedad').addEventListener('change', function (e) {
      estado.origen = e.target.value;
      cargarProductos();
    });

    var temporizador = null;
    $('#filtro-busqueda').addEventListener('input', function (e) {
      estado.texto = e.target.value;
      clearTimeout(temporizador);
      temporizador = setTimeout(cargarProductos, 250);
    });

    $('#productos-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-agregar');
      if (!btn) return;
      agregarAlCarrito(btn.getAttribute('data-id'));
    });

    $('#carrito').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var i = Number(btn.getAttribute('data-i'));
      var accion = btn.getAttribute('data-acc');
      if (accion === 'mas') cambiarCantidad(i, 1);
      else if (accion === 'menos') cambiarCantidad(i, -1);
      else if (accion === 'quitar') quitarDelCarrito(i);
    });

    $('#form-pedido').addEventListener('submit', enviarPedido);
    $('#form-resena').addEventListener('submit', enviarResena);

    cargarProductos();
    cargarResenas();
    renderCarrito();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());