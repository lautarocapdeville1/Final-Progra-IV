/**
 * Tests unitarios del limitador de intentos de login (fuerza bruta).
 *
 * El limitador cuenta INTENTOS de login fallidos, no peticiones HTTP: así
 * sirve igual para la ruta REST y para el resolver de GraphQL, donde una sola
 * petición puede traer muchos `login` con alias.
 */
import { describe, test } from 'vitest';
import assert from 'node:assert/strict';

import { crearRateLimitLogin } from '../../src/seguridad/rateLimitLogin';

/** Reloj falso para poder "adelantar" el tiempo en los tests. */
function relojFalso(inicio = 1_000_000) {
  let ahora = inicio;
  return {
    ahora: () => ahora,
    avanzar: (ms: number) => {
      ahora += ms;
    },
  };
}

const OPCIONES = { maxPorCuenta: 3, maxPorIp: 5, ventanaMs: 60_000 };

describe('rateLimitLogin', () => {
  test('sin intentos fallidos no hay bloqueo', () => {
    const limite = crearRateLimitLogin(OPCIONES);
    assert.equal(limite.consultar('1.1.1.1', 'ana').bloqueado, false);
  });

  test('bloquea la cuenta al llegar al máximo de fallos', () => {
    const limite = crearRateLimitLogin(OPCIONES);
    limite.registrarFallo('1.1.1.1', 'ana');
    limite.registrarFallo('1.1.1.1', 'ana');
    assert.equal(limite.consultar('1.1.1.1', 'ana').bloqueado, false);

    limite.registrarFallo('1.1.1.1', 'ana');
    const estado = limite.consultar('1.1.1.1', 'ana');
    assert.equal(estado.bloqueado, true);
    assert.ok(estado.reintentarEnSegundos > 0);
  });

  test('el bloqueo por cuenta vale aunque el atacante cambie de IP', () => {
    const limite = crearRateLimitLogin(OPCIONES);
    limite.registrarFallo('1.1.1.1', 'ana');
    limite.registrarFallo('2.2.2.2', 'ana');
    limite.registrarFallo('3.3.3.3', 'ana');
    assert.equal(limite.consultar('4.4.4.4', 'ana').bloqueado, true);
  });

  test('el nombre de usuario no distingue mayúsculas ni espacios', () => {
    const limite = crearRateLimitLogin(OPCIONES);
    limite.registrarFallo('1.1.1.1', 'Ana');
    limite.registrarFallo('1.1.1.1', ' ana ');
    limite.registrarFallo('1.1.1.1', 'ANA');
    assert.equal(limite.consultar('1.1.1.1', 'ana').bloqueado, true);
  });

  test('bloquea la IP que prueba muchas cuentas distintas', () => {
    const limite = crearRateLimitLogin(OPCIONES);
    for (let i = 0; i < OPCIONES.maxPorIp; i++) {
      limite.registrarFallo('1.1.1.1', `usuario${i}`);
    }
    assert.equal(limite.consultar('1.1.1.1', 'otra-cuenta').bloqueado, true);
    // Otra IP con otra cuenta sigue pudiendo entrar.
    assert.equal(limite.consultar('9.9.9.9', 'otra-cuenta').bloqueado, false);
  });

  test('el bloqueo se levanta cuando vence la ventana', () => {
    const reloj = relojFalso();
    const limite = crearRateLimitLogin({ ...OPCIONES, ahora: reloj.ahora });
    for (let i = 0; i < OPCIONES.maxPorCuenta; i++) limite.registrarFallo('1.1.1.1', 'ana');
    assert.equal(limite.consultar('1.1.1.1', 'ana').bloqueado, true);

    reloj.avanzar(OPCIONES.ventanaMs + 1);
    assert.equal(limite.consultar('1.1.1.1', 'ana').bloqueado, false);
  });

  test('un login correcto reinicia el contador de la cuenta', () => {
    const limite = crearRateLimitLogin(OPCIONES);
    limite.registrarFallo('1.1.1.1', 'ana');
    limite.registrarFallo('1.1.1.1', 'ana');
    limite.registrarExito('1.1.1.1', 'ana');
    limite.registrarFallo('1.1.1.1', 'ana');
    assert.equal(limite.consultar('1.1.1.1', 'ana').bloqueado, false);
  });

  test('reiniciar() borra todos los contadores', () => {
    const limite = crearRateLimitLogin(OPCIONES);
    for (let i = 0; i < OPCIONES.maxPorCuenta; i++) limite.registrarFallo('1.1.1.1', 'ana');
    limite.reiniciar();
    assert.equal(limite.consultar('1.1.1.1', 'ana').bloqueado, false);
  });
});
