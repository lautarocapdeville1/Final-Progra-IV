import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { describe, expect, test } from 'vitest';

const RAIZ = path.join(__dirname, '..', '..');
const GENERADO = path.join(RAIZ, 'src', 'graphql', 'generated', 'tipos.ts');

describe('tipos generados con GraphQL Code Generator', () => {
  test('existe el archivo de tipos generado desde el esquema', () => {
    expect(fs.existsSync(GENERADO)).toBe(true);
  });

  test('los tipos están al día con schema.graphql (npm run codegen ya se corrió)', () => {
    // --check falla (exit != 0) si regenerar cambiaría el archivo.
    expect(() =>
      execFileSync(process.execPath, [path.join(RAIZ, 'node_modules', '.bin', 'graphql-codegen'), '--check'], {
        cwd: RAIZ,
        stdio: 'pipe',
      })
    ).not.toThrow();
  }, 60000);

  test('los resolvers se tipan con el Contexto de la API', () => {
    const contenido = fs.readFileSync(GENERADO, 'utf8');
    expect(contenido).toMatch(/import type \{ Contexto \} from '\.\.\/contexto'/);
  });
});
