import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/treino.js';
import { limpar } from '../api/planilha.js';
const seg = '2027-01-04', b0 = { idade: 42, peso: 74, altura: 176, saude: ['Nada disso'], remedio: ['Não tomo'], dor: ['Nenhuma'], modo: 'Tempo e sensação', base: 'Até 5 km' };
test('qualquer dia de prova: regras valem dia a dia', () => {
  let n = 0;
  for (const [esporte, meta] of [['Ciclismo', 'Meu primeiro 100 km'], ['Ciclismo', 'Competir'], ['Corrida', '10 km'], ['Corrida', 'Meia maratona'], ['Corrida', 'Maratona']])
    for (const hoje of ['Estou parado', '1 a 2 vezes por semana', '3 a 4 vezes por semana', '5 vezes ou mais']) for (const dias of [2, 3, 4, 5, 6]) for (const tempo of [30, 60, 120]) for (let f = 0; f < 60; f++) {
      const p = { ...b0, esporte, meta, hoje, dias, tempo, prova: T.maisDias(seg, f) }, cheia = T.totalSemana(T.semanaBase(p, 300));
      for (let k = 0, i = seg; k < 10; k++, i = T.maisDias(i, 7)) {
        const s = T.semanaBase(p, 300, { inicio: i }), fase = T.faseDa(p, i), id = JSON.stringify({ esporte, meta, hoje, dias, tempo, f, k, fase });
        assert.deepEqual(T.valida(s, p, s, i), [], id); n++;
        s.forEach((x, d) => { const falta = T.difDias(T.maisDias(i, d), p.prova);
          assert.equal(!!x.prova, falta === 0, id);
          if (falta === 2) assert.equal(x.fases.length, 0, id);
          if (falta === 1) assert.ok(T.minutos(x) <= 40 && !T.ehDuro(x), id);
          if (falta > 0 && falta < 4) assert.ok(!T.ehDuro(x), id);
          if (falta > 0 && falta <= 7) assert.ok(!/longo|longa/.test(x.nome), id);
          if (falta < 0 && falta >= -7) assert.ok(!T.ehDuro(x), id); });
        if (fase === 'prova' && dias >= 4 && tempo >= 60) assert.ok(T.totalSemana(s) < cheia * 0.65, id + T.totalSemana(s) + '/' + cheia);
      }
    }
  assert.ok(n > 100000);
});
test('fases na ordem certa até a meia maratona', () => {
  const p = { ...b0, esporte: 'Corrida', meta: 'Meia maratona', hoje: '3 a 4 vezes por semana', dias: 4, tempo: 60, prova: '2027-03-28' }, c = T.caminho(p, seg, true).map((x) => x.fase);
  assert.equal(c.length, 12); assert.deepEqual(c.slice(-6), ['leve', 'forte', 'forte', 'forte', 'descanso', 'prova']);
});
test('IA não aumenta a semana da prova e não mexe nos últimos dias', () => {
  const p = { ...b0, esporte: 'Ciclismo', meta: 'Meu primeiro 100 km', hoje: '5 vezes ou mais', dias: 5, tempo: 90, prova: '2027-01-10' }, b = T.semanaBase(p, 400, { inicio: seg }), x = structuredClone(b);
  x[5] = { dia: 'Sábado', nome: 'x', fases: [{ nome: 'x', min: 90, zona: 5 }] }; delete x[6].prova;
  assert.deepEqual(T.travaProva(x, b, p, seg)[5], b[5]); assert.ok(T.travaProva(x, b, p, seg)[6].prova);
  const y = structuredClone(b); y[0] = { dia: 'Segunda', nome: 'x', fases: [{ nome: 'x', min: 60, zona: 2 }] }; assert.ok(T.valida(y, p, b, seg).length);
});
test('remarcar não empurra treino para perto da prova', () => { const p = { ...b0, esporte: 'Ciclismo', meta: 'Competir', hoje: '5 vezes ou mais', dias: 4, tempo: 60, prova: '2027-01-10' }, s = T.semanaBase(p, 300, { inicio: seg }), r = T.remarcar(s, 3); assert.equal(r.para, null); });
test('data inválida é descartada', () => { assert.equal(limpar({ prova: '2027-02-31' }).prova, undefined); assert.equal(limpar({ prova: '2027-03-28' }).prova, '2027-03-28'); });
