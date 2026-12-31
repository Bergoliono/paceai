import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/treino.js';
const b = { idade: 42, saude: ['Nada disso'], remedio: ['Não tomo'], dor: ['Nenhuma'], base: 'Até 10 km', modo: '', hoje: '3 a 4 vezes por semana' };
test('com treino longo próprio, tudo continua nos limites', () => {
  for (const esporte of ['Ciclismo', 'Corrida']) for (const dias of [2, 3, 4, 5, 6]) for (const tempo of [30, 45, 60, 90, 120]) for (const longo of [45, 60, 90, 150, 240]) for (const v of [60, 200, 500, 900]) {
    const p = { ...b, esporte, dias, tempo, longo }, s = T.semanaBase(p, v), id = JSON.stringify({ esporte, dias, tempo, longo, v });
    assert.deepEqual(T.valida(s, p, s), [], id); assert.ok(T.minutos(s[5]) <= T.limites(p).longo + 3, id); assert.ok(T.totalSemana(s) <= T.tetoSemana(p) + 20, id);
  }
});
test('longo cresce com o volume e chega ao que a prova pede', () => { const p = { ...b, esporte: 'Ciclismo', dias: 4, tempo: 60, longo: 180 }; assert.ok(T.minutos(T.semanaBase(p, 200)[5]) < 120); assert.equal(T.minutos(T.semanaBase(p, T.tetoSemana(p))[5]), 180 - 0); });
test('teste: cabe na rotina, longe da prova e só para quem pode', () => {
  const p = { ...b, esporte: 'Ciclismo', dias: 5, tempo: 60 }, pl = { inicio: '2027-01-04', semana: T.semanaBase(p, 300) };
  assert.equal(T.diaDoTeste(pl, p, 0), 1); assert.equal(T.diaDoTeste(pl, { ...p, prova: '2027-01-14' }, 0), -1); assert.ok(T.minutos(T.sessaoTeste(p)) <= 45);
  assert.ok(!T.podeTestar({ ...p, hoje: 'Estou parado' })); assert.ok(!T.podeTestar({ ...p, saude: ['Pressão alta'] })); assert.equal(T.ftpDoTeste(250), 238);
});
