import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/treino.js';
const b = { idade: 40, saude: ['Nada disso'], remedio: ['Não tomo'], dor: ['Nenhuma'], base: 'Até 10 km', modo: '', dias: 4, tempo: 60, longo: 90, hoje: '3 a 4 vezes por semana' }, seg = '2027-01-04';
const forte = (s) => s.fases.filter((f) => f.zona >= 4).reduce((a, f) => a + f.min, 0);
test('sem prova, a cada 4 semanas vem uma leve, sem treino forte', () => {
  for (const esporte of ['Ciclismo', 'Corrida']) for (let n = 1; n <= 12; n++) { const p = { ...b, esporte, semanaPlano: n }, s = T.semanaBase(p, 240, { inicio: seg });
    assert.equal(T.faseDa(p, seg), n % 4 ? null : 'leve'); if (n % 4 === 0) { assert.ok(!s.some(T.ehDuro)); assert.ok(T.totalSemana(s) < 240 * 0.8, T.totalSemana(s) + ''); } assert.deepEqual(T.valida(s, p, s, seg), []); }
});
test('corrida: minutos fortes por sessão até 12% da semana', () => {
  for (const hoje of ['3 a 4 vezes por semana', '5 vezes ou mais']) for (const dias of [3, 4, 5, 6]) for (const v of [90, 110, 150, 200, 300, 400]) for (const s of T.semanaBase({ ...b, esporte: 'Corrida', hoje, dias }, v)) assert.ok(forte(s) <= v * 0.12 + 0.1, JSON.stringify({ hoje, dias, v, n: s.nome, f: forte(s) }));
});
test('transição da volta usa ritmo moderado, nunca forte', () => { const p = { ...b, esporte: 'Ciclismo', volta: 'Estou voltando agora', pausa: 'Mais de 2 anos', semanaPlano: 11 }, s = T.semanaBase(p, 240, { inicio: seg }), z = s.flatMap((x) => x.fases.map((f) => f.zona)); assert.equal(Math.max(...z), 3); });
test('comida só no treino longo, e diabetes vai para o médico', () => { const s = { fases: [{ min: 120, zona: 2 }] }; assert.match(T.abastecer(b, s), /30 g/); assert.equal(T.abastecer(b, { fases: [{ min: 60, zona: 2 }] }), ''); assert.match(T.abastecer({ ...b, saude: ['Diabetes'] }, s), /médico/); });
