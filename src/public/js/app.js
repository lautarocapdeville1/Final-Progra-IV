/* =============================================================================
   Cafetería Origen — lógica del sitio público
   ============================================================================= */
(function () {
  'use strict';

  var API = '/api';
  var CARRITO_KEY = 'origen.carrito';

  var estado = {
    tipo: '',
    variedad: '',
    q: '',
    carrito: cargarCarrito(),
  };

  /* ---------------------------------------------------------------- utils */
  function $(sel) { return document.querySelector(sel); }

  function money(valor) {
    var n = Number(valor || 0);
    return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

  /**
   * Crea un elemento del DOM sin interpretar nunca texto como HTML.
   * Los textos se asignan con textContent, así que un "<script>" que venga
   * del servidor o del usuario queda como texto plano (corrección de XSS).
   *
   *   crear('span', { clase: 'tag', texto: p.tipo })
   *   crear('button', { clase: 'btn', 'data-id': p.id, texto: 'Agregar' })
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

  function vacio(mensaje) {
    return crear('p', { clase: 'empty', texto: mensaje });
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

  function api(url, opciones, reintento) {
    opciones = Object.assign({ credentials: 'same-origin' }, opciones || {});
    var metodo = (opciones.method || 'GET').toUpperCase();
    var cambiaEstado = ['GET', 'HEAD', 'OPTIONS'].indexOf(metodo) === -1;

    return (cambiaEstado ? obtenerCsrf() : Promise.resolve(null)).then(function (token) {
      if (token) {
        opciones.headers = Object.assign({}, opciones.headers, { 'X-CSRF-Token': token });
      }
      return fetch(API + url, opciones);
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
       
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
  function urlCatalogo() {
    var params = new URLSearchParams();
    if (estado.tipo) params.set('tipo', estado.tipo);
    if (estado.variedad) params.set('variedad', estado.variedad);
    if (estado.q) params.set('q', estado.q);
    var s = params.toString();
    return '/productos' + (s ? '?' + s : '');
  }

  function cargarProductos() {
    return api(urlCatalogo()).then(function (resp) {
      if (!resp.ok) {
        renderErrorProductos(resp.data && resp.data.error);
        return;
      }
      renderProductos(resp.data.productos);
      renderResultado(resp.data.filtros, resp.data.total);
    });
  }

  function renderProductos(productos) {
    var grid = $('#productos-grid');

    if (!productos || productos.length === 0) {
      pintar(grid, [vacio('No encontramos productos con esos filtros.')]);
      return;
    }

    // CORREGIDO (XSS): las tarjetas se arman con nodos y textContent, así
    // que un nombre de producto con HTML se muestra como texto.
    pintar(grid, productos.map(function (p) {
      window.__productos[p.id] = p;
      return crear('article', { clase: 'product-card' }, [
        crear('div', { clase: 'product-top' }, [
          crear('h3', { clase: 'product-name', texto: p.nombre }),
          crear('span', { clase: 'product-price', texto: money(p.precio) }),
        ]),
        crear('div', { clase: 'product-tags' }, [
          crear('span', { clase: 'tag', texto: p.tipo }),
          p.variedad ? crear('span', { clase: 'tag tag-origen', texto: p.variedad }) : null,
          p.tamano ? crear('span', { clase: 'tag', texto: p.tamano }) : null,
        ]),
        crear('p', { clase: 'product-desc', texto: p.descripcion }),
        crear('button', { clase: 'btn btn-ghost btn-agregar', 'data-id': p.id, texto: 'Agregar' }),
      ]);
    }));
  }

  function renderResultado(filtros, total) {
    var el = $('#resultado-busqueda');
  

   // CORREGIDO (VUL-05): se arma con nodos de texto, nunca se interpreta como HTML.
    if (filtros && filtros.q) {
      el.textContent = '';
      el.appendChild(document.createTextNode('Resultados para '));
      var strong = document.createElement('strong');
      strong.textContent = filtros.q;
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
      estado.carrito.push({
        id: productoId,
        nombre: window.__productos[productoId] ? window.__productos[productoId].nombre : 'Producto',
        precio: window.__productos[productoId] ? window.__productos[productoId].precio : 0,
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
    feedback.textContent = 'Enviando…';

    postJSON('/pedidos', {
      mesa: $('#pedido-mesa').value,
      cliente: $('#pedido-cliente').value,
      items: estado.carrito.map(function (item) {
        return { productoId: item.id, cantidad: item.cantidad };
      }),
    }).then(function (resp) {
      if (!resp.ok) {
        // CORREGIDO (XSS reflejado): el mensaje del servidor va con textContent.
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No pudimos enviar el pedido: ' + (resp.data.error || 'error desconocido');
        return;
      }
      feedback.className = 'form-feedback is-ok';
      feedback.textContent = '¡Pedido #' + resp.data.id + ' recibido! Total ' + money(resp.data.total) +
        '. Te atendemos en la mesa ' + resp.data.mesa + '.';
      estado.carrito = [];
      guardarCarrito();
      renderCarrito();
      $('#form-pedido').reset();
    }).catch(function () {
      feedback.className = 'form-feedback is-error';
      feedback.textContent = 'Error de conexión con el servidor.';
    });
  }

  /* --------------------------------------------------------------- reseñas */
  function cargarReseñas() {
    return api('/comentarios').then(function (resp) {
      var cont = $('#lista-resenas');
      if (!resp.ok || !resp.data.comentarios || resp.data.comentarios.length === 0) {
        pintar(cont, [vacio('Todavía no hay reseñas. ¡Sé el primero!')]);
        return;
      }
      // CORREGIDO (VUL-07): autor y texto vienen de la base (datos de usuario)
      // y se insertan con textContent, nunca como HTML.
      pintar(cont, resp.data.comentarios.map(function (c) {
        var estrellas = '';
        var i;
        for (i = 0; i < Number(c.calificacion || 0); i++) estrellas += '★';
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

  function enviarReseña(evento) {
    evento.preventDefault();
    var feedback = $('#resena-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Publicando…';

    postJSON('/comentarios', {
      autor: $('#resena-autor').value,
      texto: $('#resena-texto').value,
      calificacion: Number($('#resena-calificacion').value),
    }).then(function (resp) {
      if (!resp.ok) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No se pudo publicar: ' + (resp.data.error || 'error desconocido');
        return;
      }
      feedback.className = 'form-feedback is-ok';
      feedback.textContent = '¡Gracias por tu reseña!';
      $('#form-resena').reset();
      cargarReseñas();
    });
  }

  /* ------------------------------------------------------------- listeners */
  function init() {
    window.__productos = {};

    // Filtros
    document.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('is-active'); });
        chip.classList.add('is-active');
        estado.tipo = chip.getAttribute('data-tipo');
        cargarProductos();
      });
    });

    $('#filtro-variedad').addEventListener('change', function (e) {
      estado.variedad = e.target.value;
      cargarProductos();
    });

    var temporizador = null;
    $('#filtro-busqueda').addEventListener('input', function (e) {
      estado.q = e.target.value;
      clearTimeout(temporizador);
      temporizador = setTimeout(cargarProductos, 250);
    });

    // Carrito (delegación de eventos)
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
    $('#form-resena').addEventListener('submit', enviarReseña);

    // Carga inicial
    api(urlCatalogo()).then(function (resp) {
      if (resp.ok) {
        (resp.data.productos || []).forEach(function (p) { window.__productos[p.id] = p; });
        renderProductos(resp.data.productos);
        renderResultado(resp.data.filtros, resp.data.total);
      } else {
        renderErrorProductos(resp.data.error);
      }
    });
    cargarReseñas();
    renderCarrito();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());


