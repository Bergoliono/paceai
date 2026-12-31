// Regras do treino. Usado pelo aplicativo e pelo servidor. Sem IA aqui: é a base segura.
export const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const tem = (l, x) => Array.isArray(l) && l.includes(x);
const num = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export function nivel(p) {
  return Math.max(0, ['Estou parado', '1 a 2 vezes por semana', '3 a 4 vezes por semana', '5 vezes ou mais'].indexOf(p.hoje));
}

export function triagem(p) {
  const s = p.saude || [], r = p.remedio || [];
  const grave = s.some((x) => ['Problema no coração', 'Dor no peito ou desmaio no esforço', 'Gravidez ou pós-parto'].includes(x));
  const cuidado = s.some((x) => ['Pressão alta', 'Diabetes', 'Asma ou falta de ar'].includes(x))
    || r.some((x) => ['Betabloqueador', 'Outro para pressão ou coração', 'Para diabetes'].includes(x));
  return { grave, cuidado, bloqueado: grave && !p.liberado, leve: (grave || cuidado) && !p.liberado };
}

// 208 - 0,7 x idade (Tanaka, 2001). Estimativa: erra por volta de 10 batimentos.
export function fcMax(p) { return num(p.fcmax) || Math.round(208 - 0.7 * num(p.idade)); }

export function zonasFC(p) {
  const max = fcMax(p), rep = num(p.fcrep);
  const nomes = ['Bem leve', 'Leve', 'Moderado', 'Forte', 'Muito forte'];
  return nomes.map((nome, i) => {
    const a = 0.5 + i * 0.1, b = a + 0.1;
    const f = (x) => Math.round(rep ? rep + (max - rep) * x : max * x);
    return { z: i + 1, nome, de: f(a), ate: f(b) };
  });
}

const FTP = [[0, 0.55], [0.56, 0.75], [0.76, 0.9], [0.91, 1.05], [1.06, 1.2]];
const RITMO = [[1.4, 1.55], [1.25, 1.4], [1.12, 1.22], [1.04, 1.1], [0.97, 1.02]];
const SENTIR = ['Bem solto, respirando pelo nariz', 'Leve, dá para conversar', 'Moderado, fala em frases curtas', 'Forte, só palavras soltas', 'Muito forte, não dá para falar'];
export const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

// Como a pessoa vai seguir a planilha de verdade (o pedido dela pode não ser possível).
export function modoReal(p) {
  const m = p.modo || '';
  if (m.startsWith('Potência') && num(p.ftp)) return 'potencia';
  if (m.startsWith('Batimentos') && !tem(p.remedio, 'Betabloqueador')) return 'fc';
  if (m.startsWith('Ritmo') && num(p.t5k)) return 'ritmo';
  return 'esforco';
}
export function alvo(z, p, esporte = p.esporte) {
  let m = modoReal(p);
  if (esporte !== p.esporte && m !== 'fc') m = 'esforco';
  const i = lim(z, 1, 5) - 1;
  if (m === 'potencia') { const [a, b] = FTP[i], f = num(p.ftp); return i ? `${Math.round(f * a)} a ${Math.round(f * b)} W` : `até ${Math.round(f * b)} W`; }
  if (m === 'fc') { const q = zonasFC(p)[i]; return `${q.de} a ${q.ate} bpm`; }
  if (m === 'ritmo') { const s = num(p.t5k) * 60 / 5, [a, b] = RITMO[i]; return `${mmss(s * a)} a ${mmss(s * b)} por km`; }
  return SENTIR[i];
}

export function resumoTreinos(p) {
  const l = (p.treinos || []).filter((t) => num(t.km) > 0 && num(t.min) > 0);
  if (!l.length) return null;
  const km = l.reduce((a, t) => a + num(t.km), 0), min = l.reduce((a, t) => a + num(t.min), 0);
  const d = l.map((t) => Date.parse(t.data)).filter(Boolean);
  const vao = d.length > 1 ? (Math.max(...d) - Math.min(...d)) / 864e5 : 0;
  // 5 treinos cobrem (n-1) intervalos; projeta para 7 dias.
  const semana = vao >= 1 ? (min / l.length) * Math.min(7, ((d.length - 1) / vao) * 7) : 0;
  return { n: l.length, km, min, media: km / (min / 60), ritmo: (min * 60) / km, semana };
}

const SEMANAS = { 'Correr 5 km sem parar': [10, 8, 4, 4], '5 km abaixo de 30 min': [16, 10, 8, 6], '10 km': [14, 10, 8, 6], 'Meia maratona': [24, 16, 12, 10], Maratona: [40, 26, 18, 16], 'Meu primeiro 100 km': [20, 12, 8, 6], 'Trail de 12 km': [16, 12, 8, 6], 'Trail de 21 km': [26, 18, 12, 10], 'Trail de 50 km': [52, 36, 24, 18] };
export function prazoCurto(p) {
  const tem_ = { 'Em 2 meses': 8, 'Em 3 a 4 meses': 14, 'Em 6 meses ou mais': 26 }[p.prazo];
  const pede = (SEMANAS[p.meta] || [])[nivel(p)];
  return tem_ && pede && pede > tem_ ? { tem: tem_, pede } : null;
}

export function limites(p) {
  const n = nivel(p), t = triagem(p), dor = (p.dor || []).some((x) => x !== 'Nenhuma');
  const dias = lim(num(p.dias) || 3, 2, 6), tempo = lim(num(p.tempo) || 45, 20, 180);
  let duros = [0, 1, 1, 2][n];
  if (t.leve || (dor && p.esporte === 'Corrida')) duros = 0;
  else if (dor) duros = Math.min(duros, 1);
  if (dias <= 2) duros = Math.min(duros, 1);
  return { dias, tempo, duros, zonaMax: t.leve ? 2 : duros === 0 ? 3 : n === 1 ? 4 : 5, longo: Math.round(tempo * (p.esporte === 'Ciclismo' ? 1.8 : 1.4)) };
}

export function volumeInicial(p) {
  const l = limites(p), n = nivel(p), teto = l.dias * l.tempo, r = resumoTreinos(p);
  const usual = [60, 90, 180, 300][n] * (p.esporte === 'Ciclismo' ? 1.3 : 1);
  const atual = r && r.n >= 3 && p.semanaNormal !== 'Não, treinei menos' && r.semana ? (p.semanaNormal === 'Não, treinei mais' ? r.semana * 0.8 : r.semana) : usual;
  return Math.round(lim(atual * (n === 0 ? 1 : 1.05), l.dias * 20, teto) / 5) * 5;
}

const QUAIS = { 2: [1, 5], 3: [1, 3, 5], 4: [1, 3, 5, 6], 5: [1, 2, 3, 5, 6], 6: [0, 1, 2, 3, 5, 6] };
const r5 = (x) => Math.max(5, Math.round(x / 5) * 5);

function sessao(tipo, min, p) {
  const novato = p.esporte === 'Corrida' && ['Ainda não corro', 'Até 2 km'].includes(p.base);
  if (novato) {
    const corre = p.base === 'Até 2 km' ? 2 : 1, voltas = lim(Math.floor((min - 10) / (corre + 2)), 4, 15);
    const f = [{ nome: 'Caminhada', min: 5, zona: 1 }];
    for (let i = 0; i < voltas; i++) f.push({ nome: 'Trote', min: corre, zona: 2 }, { nome: 'Caminhada', min: 2, zona: 1 });
    f.push({ nome: 'Caminhada', min: 5, zona: 1 });
    return { nome: 'Caminhada com trote', fases: f, porque: 'Alternar caminhada e trote deixa tendão e joelho se acostumarem com o impacto.' };
  }
  const aq = Math.min(12, r5(min * 0.2)), meio = min - aq * 2;
  const entre = (n, forte, leve, z) => { const f = []; for (let i = 0; i < n; i++) f.push({ nome: `Tiro ${i + 1} de ${n}`, min: forte, zona: z }, { nome: 'Respira', min: leve, zona: 1 }); return f; };
  const monta = (f) => { const sobra = Math.max(5, min - aq - f.reduce((a, x) => a + x.min, 0)), solto = sobra > aq + 9; return [{ nome: 'Aquecimento', min: aq, zona: 2 }, ...f, ...(solto ? [{ nome: 'Ritmo de conversa', min: sobra - aq, zona: 2 }] : []), { nome: 'Volta à calma', min: solto ? aq : sobra, zona: 1 }]; };
  if (tipo === 'limiar') { const n = lim(Math.floor(meio / 9), 2, 4); return { nome: `${n} tiros de 6 min`, fases: monta(entre(n, 6, 3, 4)), porque: 'Tiros longos ensinam o corpo a segurar um esforço forte por mais tempo.' }; }
  if (tipo === 'tiros') { const n = lim(Math.floor(meio / 5), 3, 6); return { nome: `${n} tiros de 2 min`, fases: monta(entre(n, 2, 3, 5)), porque: 'Tiros curtos e bem fortes aumentam o seu fôlego máximo.' }; }
  if (tipo === 'longo') return { nome: p.esporte === 'Ciclismo' ? 'Pedal longo' : 'Corrida longa', fases: [{ nome: 'Começo solto', min: aq, zona: 1 }, { nome: 'Ritmo de conversa', min: min - aq, zona: 2 }], porque: 'O treino longo é a base da sua resistência. Se estiver ofegante, diminua.' };
  if (tipo === 'solto') return { nome: p.esporte === 'Ciclismo' ? 'Giro solto' : 'Trote solto', fases: [{ nome: 'Bem solto', min, zona: 1 }], porque: 'Movimento leve ajuda a recuperar sem cansar mais.' };
  return { nome: p.esporte === 'Ciclismo' ? 'Giro constante' : 'Corrida leve', fases: [{ nome: 'Aquecimento', min: aq, zona: 1 }, { nome: 'Ritmo de conversa', min: min - aq - 5, zona: 2 }, { nome: 'Volta à calma', min: 5, zona: 1 }], porque: 'Treino leve de verdade é o que mais constrói fôlego.' };
}

export const minutos = (s) => (s.fases || []).reduce((a, f) => a + f.min, 0);
export const totalSemana = (semana) => semana.reduce((a, s) => a + minutos(s), 0);
export const ehDuro = (s) => (s.fases || []).some((f) => f.zona >= 4);

export function semanaBase(p, volume = volumeInicial(p)) {
  const l = limites(p), dias = QUAIS[l.dias], pesos = dias.map((d) => (d === 5 ? 1.5 : d === 6 || d === 0 ? 0.75 : 1)), soma = pesos.reduce((a, b) => a + b, 0);
  return DIAS.map((dia, d) => {
    const i = dias.indexOf(d);
    if (i < 0) return { dia, nome: 'Descanso', fases: [], porque: 'Descansar também é treino: é aqui que o corpo melhora.' };
    const longo = d === 5, min = r5(lim((volume * pesos[i]) / soma, 20, longo ? l.longo : l.tempo));
    const n = nivel(p);
    const tipo = longo ? 'longo' : d === 1 && l.duros >= 1 && min >= 35 ? 'limiar' : d === 3 && l.duros >= 2 && min >= 35 ? (n >= 2 ? 'tiros' : 'leve') : d === 6 || d === 0 ? 'solto' : 'leve';
    return { dia, ...sessao(tipo, min, p) };
  });
}

// Confere a planilha que veio da IA. Fora dos limites, não passa.
export function valida(semana, p, base) {
  const l = limites(p), erros = [];
  if (!Array.isArray(semana) || semana.length !== 7) return ['A semana precisa ter 7 dias'];
  semana.forEach((s, i) => {
    if (s.dia !== DIAS[i]) erros.push('Dia fora de ordem');
    for (const f of s.fases) if (!(f.min > 0 && f.min <= 300) || !(f.zona >= 1 && f.zona <= 5)) erros.push('Fase inválida');
    const m = minutos(s);
    if (m > Math.max(l.tempo, l.longo) * 1.1 || (i < 5 && m > l.tempo * 1.1 + 5)) erros.push(s.dia + ' longo demais');
    if (s.fases.some((f) => f.zona > l.zonaMax)) erros.push(s.dia + ' forte demais');
    if (i && ehDuro(s) && ehDuro(semana[i - 1])) erros.push('Dois dias fortes seguidos');
  });
  if (semana.filter((s) => s.fases.length).length > l.dias) erros.push('Dias demais');
  if (semana.filter(ehDuro).length > l.duros) erros.push('Treinos fortes demais');
  if (totalSemana(semana) > totalSemana(base) * 1.1 + 5) erros.push('Volume acima do limite');
  return erros;
}

// Próxima semana a partir do que a pessoa respondeu. Nunca sobe mais de 8%.
export function proximoVolume(plano) {
  const treinos = plano.semana.filter((s) => s.fases.length), v = totalSemana(plano.semana);
  const r = treinos.map((s) => s.como).filter(Boolean), feito = treinos.filter((s) => s.como && s.como !== 'nao').length / (treinos.length || 1);
  const q = (x) => r.filter((y) => y === x).length;
  if (treinos.some((s) => s.dor)) return { volume: Math.round(v * 0.75), motivo: 'Você sentiu dor. A semana ficou mais curta e sem treino forte.' };
  if (feito < 0.5) return { volume: Math.round(v * 0.9), motivo: 'Você fez menos da metade, então a semana ficou mais fácil de cumprir.' };
  if (q('pesado') >= 2 || q('pesado') > r.length / 2) return { volume: Math.round(v * 0.9), motivo: 'Ficou pesado. Tirei um pouco para você recuperar.' };
  if (q('facil') > r.length / 2 && feito >= 0.8) return { volume: Math.round(v * 1.08), motivo: 'Você fez quase tudo e achou fácil. Subi um pouco.' };
  if (feito >= 0.8) return { volume: Math.round(v * 1.05), motivo: 'Boa semana. Subi só um pouquinho.' };
  return { volume: v, motivo: 'Mantive o tamanho da semana para você firmar o ritmo.' };
}

// Furou o treino de hoje: passa para o próximo descanso sem juntar dois dias fortes.
export function remarcar(semana, i) {
  const s = semana.map((x) => ({ ...x })), t = s[i];
  if (!t.fases.length || t.como) return null;
  for (let j = i + 1; j < 7; j++) {
    if (s[j].fases.length) continue;
    if (ehDuro(t) && ((s[j - 1] && j - 1 !== i && ehDuro(s[j - 1])) || (s[j + 1] && ehDuro(s[j + 1])))) continue;
    const a = s[j]; s[j] = { ...t, dia: s[j].dia }; s[i] = { ...a, dia: t.dia };
    return { semana: s, para: s[j].dia };
  }
  s[i] = { ...t, como: 'nao' };
  return { semana: s, para: null };
}

// ---------- gravação do treino
export function faseEm(fases, seg) {
  let t = 0;
  for (let i = 0; i < fases.length; i++) { const d = fases[i].min * 60; if (seg < t + d) return { i, passou: seg - t, falta: t + d - seg, dura: d, fim: t + d }; t += d; }
  return { i: fases.length, passou: 0, falta: 0, dura: 0, fim: t };
}
export function distancia(a, b) {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(x)));
}
// Junta um ponto do GPS. Descarta sinal ruim, tremida parado e saltos impossíveis.
export function pontoGPS(g, p, esporte) {
  if (p.erro > 35) return g;
  if (!g.ult) return { ...g, ult: p };
  const m = distancia(g.ult, p), s = (p.t - g.ult.t) / 1000;
  if (s <= 0) return g;
  if (m / s > (esporte === 'Ciclismo' ? 30 : 9)) return { ...g, ruins: (g.ruins || 0) + 1, ult: (g.ruins || 0) >= 2 ? p : g.ult };
  if (m < Math.max(5, p.erro * 0.4)) return s > 6 ? { ...g, ms: 0 } : g;
  return { m: g.m + m, ms: m / s, ult: p, ruins: 0 };
}
// ---------- evolução
export const feitoMin = (s) => (!s.como || s.como === 'nao' ? 0 : s.feito?.seg ? Math.round(s.feito.seg / 60) : minutos(s));
export function evolucao(planos) {
  const semanas = planos.map((p) => ({ n: p.n, inicio: p.inicio, plano: totalSemana(p.semana), feito: p.semana.reduce((a, s) => a + feitoMin(s), 0) }));
  const treinos = planos.flatMap((p) => p.semana.map((s, i) => ({ ...s, i, inicio: p.inicio }))).filter((s) => feitoMin(s) > 0);
  return { semanas, treinos, km: treinos.reduce((a, s) => a + (s.feito?.km || 0), 0), min: treinos.reduce((a, s) => a + feitoMin(s), 0), fortes: treinos.filter(ehDuro).length };
}
