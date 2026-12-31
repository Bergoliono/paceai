import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/treino.js';
const base = { esporte: 'Ciclismo', idade: 42, peso: 74, altura: 176, hoje: '3 a 4 vezes por semana', base: 'Até 2 horas', dias: 5, tempo: 60, saude: ['Nada disso'], remedio: ['Não tomo'], dor: ['Nenhuma'], modo: 'Potência (watts)', ftp: 230 };
test('toda combinação gera semana dentro das próprias regras', () => {
  let n = 0;
  for (const esporte of ['Ciclismo', 'Corrida']) for (const hoje of ['Estou parado', '1 a 2 vezes por semana', '3 a 4 vezes por semana', '5 vezes ou mais'])
    for (const dias of [2, 3, 4, 5, 6]) for (const tempo of [30, 45, 60, 90, 120]) for (const dor of ['Nenhuma', 'Joelho']) for (const saude of ['Nada disso', 'Pressão alta']) for (const b of ['Ainda não corro', 'Até 2 km', 'Até 5 km', 'Mais de 10 km']) {
      const p = { ...base, esporte, hoje, dias, tempo, dor: [dor], saude: [saude], base: b }, s = T.semanaBase(p);
      assert.deepEqual(T.valida(s, p, s), [], JSON.stringify({ esporte, hoje, dias, tempo, dor, saude, b })); n++;
      if (saude === 'Pressão alta') assert.ok(!s.some(T.ehDuro));
    }
  assert.ok(n > 1000);
});
test('batimentos: 42 anos', () => { assert.equal(T.fcMax({ idade: 42 }), 179); assert.deepEqual(T.zonasFC({ idade: 42 })[1], { z: 2, nome: 'Leve', de: 107, ate: 125 }); });
test('betabloqueador nunca usa batimentos', () => assert.equal(T.modoReal({ ...base, modo: 'Batimentos (bpm)', remedio: ['Betabloqueador'] }), 'esforco'));
test('potência sem FTP cai para esforço', () => assert.equal(T.modoReal({ ...base, ftp: '' }), 'esforco'));
test('coração sem liberação bloqueia', () => { assert.ok(T.triagem({ saude: ['Problema no coração'] }).bloqueado); assert.ok(!T.triagem({ saude: ['Problema no coração'], liberado: true }).bloqueado); });
test('IA fora do limite não passa', () => { const b = T.semanaBase(base), x = structuredClone(b); x[0] = { dia: 'Segunda', nome: 'x', fases: [{ nome: 'x', min: 200, zona: 5 }] }; assert.ok(T.valida(x, base, b).length); });
test('próxima semana respeita o retorno', () => {
  const s = T.semanaBase(base), v = T.totalSemana(s), com = (c, dor) => ({ semana: s.map((x) => (x.fases.length ? { ...x, como: c, dor } : x)) });
  assert.ok(T.proximoVolume(com('facil')).volume <= v * 1.08 + 1); assert.ok(T.proximoVolume(com('pesado')).volume < v); assert.ok(T.proximoVolume(com('ok', true)).volume < v * 0.8); assert.ok(T.proximoVolume({ semana: s }).volume < v);
});
test('remarcar mantém o total e não junta dois fortes', () => { const s = T.semanaBase(base), r = T.remarcar(s, 1); assert.equal(T.totalSemana(r.semana), T.totalSemana(s)); r.semana.forEach((x, i) => i && assert.ok(!(T.ehDuro(x) && T.ehDuro(r.semana[i - 1])))); });
