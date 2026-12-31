import test from 'node:test';
import assert from 'node:assert/strict';
import { limpar } from '../api/planilha.js';
test('vírgula brasileira nos treinos', () => assert.deepEqual(limpar({ treinos: [{ data: '2026-12-29', km: '6,2', min: '41' }] }).treinos[0], { data: '2026-12-29', km: 6.2, min: 41 }));
test('história cortada em 1000 letras e nome nunca vai para a IA', () => { const p = limpar({ historia: 'a'.repeat(5000), nome: 'Fulano', email: 'x@y.z' }); assert.equal(p.historia.length, 1000); assert.ok(!('nome' in p) && !('email' in p)); });
