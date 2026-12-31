import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/treino.js';
// Caso real que devolveu 20 minutos por dia para quem tem 2 h por dia e 4 h no fim de semana.
const p = { esporte: 'Ciclismo', tipo: 'Estrada', idade: 46, peso: 64, altura: 177, hoje: 'Estou parado', pausa: 'Mais de 2 anos', antes: ['Já fui atleta', 'Já fiz provas'], base: 'Até 2 horas', dias: 6, tempo: 120, longo: 240, meta: 'Competir', kmProva: '111', prova: '2027-04-04', saude: ['Nada disso'], remedio: ['Não tomo'], dor: ['Nenhuma'], modo: 'Batimentos (bpm)', semanaZero: 0 };
export function simula(p, inicio, n) {
  let ref, ant; const l = [];
  for (let i = 1; i <= n; i++) {
    const q = { ...p, semanaPlano: i }, ini = T.maisDias(inicio, (i - 1) * 7);
    if (ant) { const total = T.totalSemana(ant), v = T.proximoVolume({ semana: ant }, q).volume; ref = Math.min(ref * Math.min(1.1, v / total), T.tetoSemana(q) * 1.15); } else ref = T.volumeInicial(q);
    const s = T.semanaBase(q, ref, { inicio: ini, primeira: i === 1 });
    assert.deepEqual(T.valida(s, q, s, ini), [], 'semana ' + i);
    l.push({ fase: T.faseDa(q, ini, i === 1), min: s.map(T.minutos), total: T.totalSemana(s), z: Math.max(...s.flatMap((x) => x.fases.map((f) => f.zona))) }); ant = s.map((x) => ({ ...x, como: 'ok' }));
  }
  return l;
}
test('ex-atleta com tempo de sobra: base de verdade, 6 dias, horas leves, depois subida', () => {
  const l = simula(p, '2027-01-04', 13), a = l[0];
  if (process.env.VER) console.log(l.map((x, i) => `${i + 1} ${x.fase} ${x.min} = ${x.total} z${x.z}`).join('\n'));
  assert.ok(a.min.filter(Boolean).length === 6 && a.min.filter(Boolean).every((m) => m >= 60) && a.total >= 420 && a.total <= 510 && a.z <= 2, JSON.stringify(a));
  for (let i = 0; i < 5; i++) assert.ok(l[i].z <= 2); assert.ok(l[6].z === 3 && l[10].z === 4);
  for (let i = 1; i < 11; i++) assert.ok(l[i].total <= l[i - 1].total * 1.35, 'salto na semana ' + (i + 1));
  assert.ok(l[4].total >= 580 && Math.max(...l.map((x) => x.min[5])) >= 230); assert.ok(l[12].total < l[10].total * 0.45);
  assert.ok(T.prazoCurto(p, '2026-12-31'));
  const v = T.previsao(p, { n: 1, inicio: '2027-01-04', ref: T.volumeInicial(p), semana: T.semanaBase(p, undefined, { inicio: '2027-01-04', primeira: true }) }); assert.deepEqual(v.map((x) => x.total), l.map((x) => x.total));
});
test('subida cresce até o simulado e cai antes da prova', () => {
  const q = { ...p, subidaProva: '2400' }; let ref = T.volumeInicial(q); const v = T.previsao(q, { n: 1, inicio: '2027-01-04', ref, semana: T.semanaBase(q, ref, { inicio: '2027-01-04', primeira: true }) }), s = v.map((x) => x.sobe);
  if (process.env.VER) console.log(s.join(' '));
  assert.equal(s[0], 0); assert.equal(s[1], 0); for (let i = 3; i < 10; i++) assert.ok(s[i] >= s[i - 1]); assert.ok(s[9] >= 1800 && s[10] < s[9] && s[11] < s[10] && s[12] === 0, s.join());
  const sem = (n) => T.semanaBase({ ...q, semanaPlano: n }, 780, { inicio: T.maisDias('2027-01-04', (n - 1) * 7) });
  assert.equal(sem(10)[5].nome, 'Simulado da prova'); assert.equal(sem(6)[3].nome, 'Força na subida'); assert.ok(!sem(5).some((x) => /subida/i.test(x.nome)));
  if (process.env.VER) for (const n of [6, 7, 9, 10, 11]) console.log(n, sem(n).map((x) => x.nome + ' ' + T.minutos(x)).join(' | '));
  for (let n = 1; n < 14; n++) { const x = sem(n), i = T.maisDias('2027-01-04', (n - 1) * 7); assert.deepEqual(T.valida(x, { ...q, semanaPlano: n }, x, i), []); assert.ok(x.every((d) => d.fases.every((f) => f.min > 0))); }
  assert.equal(T.semanaBase({ ...q, esporte: 'Corrida' }, 200, { inicio: '2027-02-01' }).some((x) => x.sobe), false);
});
test('quem só fez provas, tem dor ou cuidado médico não recebe a carga de ex-atleta', () => {
  for (const x of [{ antes: ['Já fiz provas'] }, { dor: ['Joelho'] }, { saude: ['Pressão alta'], liberado: true }, { base: 'Até 1 hora' }, { idade: 66 }]) assert.ok(T.totalSemana(T.semanaBase({ ...p, prova: undefined, ...x })) <= 330, JSON.stringify(x));
});
test('ninguém recebe pedal picado; iniciante e caso médico continuam leves', () => {
  for (const hoje of ['Estou parado', '1 a 2 vezes por semana', '3 a 4 vezes por semana']) for (const base of ['Ainda não pedalo', 'Até 1 hora', 'Até 3 horas']) for (const dias of [2, 4, 6]) for (const tempo of [30, 60, 120]) {
    const q = { ...p, hoje, base, dias, tempo, longo: tempo * 2, prova: undefined, antes: ['Nunca treinei'], pausa: 'É minha primeira vez' }, s = T.semanaBase(q);
    assert.ok(s.every((x) => !x.fases.length || T.minutos(x) >= Math.min(tempo, 30)), JSON.stringify([hoje, base, dias, tempo, s.map(T.minutos)]));
    assert.deepEqual(T.valida(s, q, s), []);
  }
  const q = { ...p, base: 'Ainda não pedalo', dias: 3, antes: ['Nunca treinei'], prova: undefined };
  assert.ok(T.totalSemana(T.semanaBase(q)) <= 130); assert.ok(T.totalSemana(T.semanaBase({ ...p, prova: undefined, saude: ['Problema no coração'], liberado: true })) <= 200);
});
test('IA não pode devolver treino de 20 minutos', () => {
  const s = T.semanaBase(p), ia = structuredClone(s); ia[1].fases = [{ nome: 'Leve', min: 20, zona: 1 }]; assert.ok(T.valida(ia, p, s).includes('Treino curto demais'));
});
