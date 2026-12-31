import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/treino.js';
import { METODO, metodoPara } from '../api/metodo.js';
const b = { idade: 45, saude: ['Nada disso'], remedio: ['Não tomo'], dor: ['Nenhuma'], base: 'Até 2 horas', modo: '', dias: 4, tempo: 60, longo: 120 };
test('ex-atleta parado 2 anos: sem forte na adaptação, depois moderado, depois forte', () => {
  const p = (n) => ({ ...b, esporte: 'Ciclismo', hoje: '3 a 4 vezes por semana', volta: 'Estou voltando agora', pausa: 'Mais de 2 anos', semanaPlano: n }), z = (n) => Math.max(...T.semanaBase(p(n), 220).flatMap((s) => s.fases.map((f) => f.zona)));
  for (let n = 1; n <= 10; n++) assert.ok(z(n) <= 2, 'semana ' + n);
  assert.ok(Math.max(...T.semanaBase({ ...p(1), longo: 240 }, 400).map(T.minutos)) <= 100, 'longo curto na volta');
  assert.equal(T.faseVolta(p(11)).fase, 'transicao'); assert.equal(T.limites(p(11)).zonaMax, 3); assert.equal(T.faseVolta(p(13)), null); assert.equal(z(13), 4);
  const s = T.semanaBase(p(1), 220), ia = structuredClone(s); ia[1].fases[0].zona = 4; assert.ok(T.valida(ia, p(1), s).length);
});
test('quem voltou há 5 meses e quem nunca parou não ficam presos na base', () => {
  assert.equal(T.faseVolta({ ...b, esporte: 'Ciclismo', hoje: '3 a 4 vezes por semana', volta: 'Mais de 6 meses' }), null);
  assert.equal(T.faseVolta({ ...b, esporte: 'Ciclismo', hoje: '3 a 4 vezes por semana', volta: '3 a 6 meses', pausa: '6 meses a 2 anos' }), null);
  assert.equal(T.faseVolta({ ...b, esporte: 'Ciclismo', hoje: '3 a 4 vezes por semana' }), null);
});
test('corrida: nenhuma sessão passa de 10% da maior recente, com ou sem prova', () => {
  for (const maior of [20, 30, 45, 60, 90]) for (const v of [100, 250, 400]) for (const prova of [undefined, '2027-03-28', '2027-01-17']) {
    const p = { ...b, esporte: 'Corrida', base: 'Até 10 km', meta: 'Meia maratona', hoje: '5 vezes ou mais', prova }, s = T.semanaBase(p, v, { inicio: '2027-01-04', maior });
    s.forEach((x) => assert.ok(T.minutos(x) <= Math.max(20, maior * 1.1) + 1 || x.nome === 'Ativação curta', JSON.stringify({ maior, v, prova, n: x.nome, m: T.minutos(x) })));
    assert.deepEqual(T.valida(s, p, s, '2027-01-04', maior), []);
  }
  assert.equal(T.maiorRecente([{ inicio: '2026-12-21', semana: [{ como: 'ok', fases: [{ min: 50, zona: 2 }] }, { como: 'nao', fases: [{ min: 90, zona: 2 }] }] }], [{ data: '2026-10-01', min: '120' }], '2027-01-01'), 50);
});
test('método: tudo com fonte, e cada esporte recebe só o seu', () => {
  METODO.forEach((m) => { assert.ok(m.f && ['forte', 'medio', 'pratica'].includes(m.n)); });
  const c = metodoPara({ esporte: 'Ciclismo', tipo: 'Estrada' }, null); assert.ok(!/descida, que machuca|arrancadas|10% da mais longa|parada longa refaz/.test(c));
  assert.match(metodoPara({ esporte: 'Ciclismo', tipo: 'Mountain bike' }, null), /arrancadas/); assert.match(metodoPara({ esporte: 'Corrida', tipo: 'Trilha' }, { fase: 'adaptacao' }), /parada longa/);
});
