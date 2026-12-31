// Regras do treino. Usado pelo aplicativo e pelo servidor. Sem IA aqui: é a base segura.
export const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const tem = (l, x) => Array.isArray(l) && l.includes(x);
const num = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export function nivel(p) {
  const n = Math.max(0, ['Estou parado', '1 a 2 vezes por semana', '3 a 4 vezes por semana', '5 vezes ou mais'].indexOf(p.hoje));
  // Quem começou parado e já cumpriu a volta não é mais "parado".
  return n === 0 && p.hoje === 'Estou parado' && PAUSA[p.pausa] && !faseVolta(p) ? 1 : n;
}
const bici = (p) => p.esporte === 'Ciclismo';
// Coração, pressão ou remédio para isso: mesmo liberada pelo médico, a pessoa começa e cresce mais devagar.
const comCuidado = (p) => { const t = triagem(p); return !!(t.leve || t.grave || t.cuidado); };
const semanasFeitas = (p) => Math.max(0, (num(p.semanaPlano) || 1) - 1 - num(p.semanaZero));
// Ex-atleta de bicicleta que já pedala 2 horas: base clássica, 6 dias, muitas horas leves e blocos de cerca de 11 dias com 3 leves.
export const exAtleta = (p) => rodado(p) && (p.antes || []).includes('Já fui atleta') && conforto(p) >= 120 && num(p.idade) < 60 && !(p.dor || []).some((x) => x !== 'Nenhuma');
// O menor treino que vale a pena: ninguém se arruma, enche pneu e sai para pedalar 20 minutos.
export function minSessao(p) {
  const tempo = lim(num(p.tempo) || 45, 20, 180);
  return Math.min(tempo, !bici(p) ? 30 : comCuidado(p) || p.base === 'Ainda não pedalo' ? 30 : exAtleta(p) ? 60 : 45);
}
// Quanto a pessoa diz que pedala sem parar, em minutos.
const conforto = (p) => ({ 'Ainda não pedalo': 40, 'Até 1 hora': 60, 'Até 2 horas': 120, 'Até 3 horas': 180, 'Mais de 3 horas': 240 })[p.base] || 60;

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

// Marca antiga é história, não alvo de hoje. De 2 a 12 meses entra com desconto; mais velha não vira faixa de treino.
export const QUANDO = ['Últimos 2 meses', '2 a 12 meses atrás', '1 a 3 anos atrás', 'Mais de 3 anos atrás'];
export function marcaAtual(p, k) {
  const v = num(p[k]), q = QUANDO.indexOf(p.marcaQuando);
  return !v || q > 1 ? 0 : q === 1 ? (k === 'ftp' ? Math.round(v * 0.9) : Math.round(v * 1.05 * 10) / 10) : v;
}
// Como a pessoa vai seguir a planilha de verdade (o pedido dela pode não ser possível).
export function modoReal(p) {
  const m = p.modo || '';
  if (m.startsWith('Potência') && marcaAtual(p, 'ftp')) return 'potencia';
  if (m.startsWith('Batimentos') && !tem(p.remedio, 'Betabloqueador')) return 'fc';
  if (m.startsWith('Ritmo') && marcaAtual(p, 't5k')) return 'ritmo';
  return 'esforco';
}
export function alvo(z, p, esporte = p.esporte) {
  let m = modoReal(p);
  if (esporte !== p.esporte && m !== 'fc') m = 'esforco';
  const i = lim(z, 1, 5) - 1;
  if (m === 'potencia') { const [a, b] = FTP[i], f = marcaAtual(p, 'ftp'); return i ? `${Math.round(f * a)} a ${Math.round(f * b)} W` : `até ${Math.round(f * b)} W`; }
  if (m === 'fc') { const q = zonasFC(p)[i]; return `${q.de} a ${q.ate} bpm`; }
  if (m === 'ritmo') { const s = marcaAtual(p, 't5k') * 60 / 5, [a, b] = RITMO[i]; return `${mmss(s * a)} a ${mmss(s * b)} por km`; }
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

// ---------- data da prova: tudo é contado de trás para frente a partir dela
export const hojeISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const ehData = (x) => /^20\d\d-\d\d-\d\d$/.test(x || '') && new Date(x + 'T00:00Z').toJSON()?.slice(0, 10) === x;
export const difDias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const maisDias = (a, n) => new Date(Date.parse(a) + n * 864e5).toISOString().slice(0, 10);
export const provaDe = (p) => (ehData(p.prova) ? p.prova : null);
const KM = { 'Correr 5 km sem parar': 5, '5 km abaixo de 30 min': 5, '10 km': 10, 'Meia maratona': 21.1, Maratona: 42.2, 'Meu primeiro 100 km': 100, 'Trail de 12 km': 12, 'Trail de 21 km': 21, 'Trail de 50 km': 50 };
export const kmDaMeta = (p) => KM[p.meta] || 0;
export const kmProva = (p) => kmDaMeta(p) || num(p.kmProva);
// Semanas de descanso antes da prova. Estudos: cerca de 2 semanas, cortando de 41 a 60% do volume e mantendo a intensidade
// (Bosquet 2007; Wang 2023). Prova curta pede menos, prova muito longa pede um pouco mais.
export function semanasDescanso(p) {
  const km = kmProva(p);
  return p.esporte === 'Ciclismo' ? (km >= 80 ? 2 : 1) : km > 25 ? 3 : km > 10 ? 2 : 1;
}
const CORTE = { 1: [0.5], 2: [0.45, 0.7], 3: [0.45, 0.65, 0.8] };
export const FASES = {
  base: ['Base', 'Construir fôlego, com pouco treino forte.'],
  sobe: ['Subindo', 'O volume cresce aos poucos.'],
  forte: ['Mais forte', 'As semanas mais puxadas antes do descanso.'],
  leve: ['Semana leve', 'Uma pausa planejada para o corpo absorver o treino.'],
  descanso: ['Descanso antes da prova', 'O volume cai e sobra só um pouco de treino forte, para você largar inteiro.'],
  prova: ['Semana da prova', 'Agora é chegar descansado. Treino a mais nesta semana só atrapalha.'],
  volta: ['Recuperação', 'Depois da prova, só movimento leve. Sem treino forte.']
};
export function faseDa(p, inicio, primeira = false) {
  const prova = provaDe(p); if (!inicio) return null;
  // Sem prova também há semana leve: três subindo, uma aliviando.
  if (!prova) return num(p.semanaPlano) >= 4 && num(p.semanaPlano) % 4 === 0 ? 'leve' : null;
  const t = semanasDescanso(p) * 7, seg = difDias(inicio, prova), dom = seg - 6; // dias até a prova na segunda e no domingo
  if (seg < 0) return seg >= -(t >= 21 ? 14 : 7) ? 'volta' : null;
  if (seg <= 6) return 'prova';
  if (dom <= t - 3) return 'descanso'; // a maior parte da semana já é de descanso
  const r = Math.floor((dom - t + 2) / 7); // semanas de carga que ainda vêm depois desta
  return (exAtleta(p) ? r % 2 === 1 : r % 4 === 3) && !primeira ? 'leve' : r < 3 ? 'forte' : r < 10 ? 'sobe' : 'base';
}
function corteDoDia(p, fase, falta, d) {
  if (fase === 'volta') return 0.5;
  if (fase === 'leve') return exAtleta(p) ? (d <= 2 ? 0.65 : 1) : 0.7;
  const n = semanasDescanso(p);
  return falta >= 1 && falta <= n * 7 ? CORTE[n][Math.ceil(falta / 7) - 1] : 1;
}
// As semanas daqui até a prova, para desenhar o caminho.
export function caminho(p, inicio, primeira = false) {
  const passo = bici(p) && faseVolta(p) ? 1.07 : 1.04;
  const prova = provaDe(p), l = []; if (!prova) return l;
  let v = 1;
  for (let i = 0, s = inicio; i < 110 && difDias(s, prova) >= 0; i++, s = maisDias(s, 7)) {
    const fase = faseDa(p, s, primeira && !i), c = [0, 1, 2, 3, 4, 5, 6].map((d) => corteDoDia(p, fase, difDias(maisDias(s, d), prova), d)).reduce((a, b) => a + b, 0) / 7;
    l.push({ inicio: s, fase, tam: v * (fase === 'prova' ? 0.35 : c) }); if (!['leve', 'descanso', 'prova'].includes(fase)) v *= passo;
  }
  return l;
}
// O maior treino que cabe na rotina basta para a prova?
export function longoCurto(p) {
  const pede = { 'Meia maratona': 90, Maratona: 150, 'Meu primeiro 100 km': 180, 'Trail de 12 km': 75, 'Trail de 21 km': 120, 'Trail de 50 km': 150 }[p.meta] || (bici(p) && kmProva(p) >= 80 ? 180 : 0), cabe = limites(p).cheio;
  return pede && cabe < pede ? { pede, cabe } : null;
}

const SEMANAS = { 'Correr 5 km sem parar': [10, 8, 4, 4], '5 km abaixo de 30 min': [16, 10, 8, 6], '10 km': [14, 10, 8, 6], 'Meia maratona': [24, 16, 12, 10], Maratona: [40, 26, 18, 16], 'Meu primeiro 100 km': [20, 12, 8, 6], 'Trail de 12 km': [16, 12, 8, 6], 'Trail de 21 km': [26, 18, 12, 10], 'Trail de 50 km': [52, 36, 24, 18] };
export function prazoCurto(p, hoje = hojeISO()) {
  const tem_ = provaDe(p) ? Math.max(1, Math.floor(difDias(hoje, p.prova) / 7)) : { 'Em 2 meses': 8, 'Em 3 a 4 meses': 14, 'Em 6 meses ou mais': 26 }[p.prazo];
  const km = kmProva(p), perto = !km ? '' : bici(p) ? (km >= 80 ? 'Meu primeiro 100 km' : '10 km') : km <= 6 ? 'Correr 5 km sem parar' : km <= 12 ? '10 km' : km <= 22 ? 'Meia maratona' : km <= 43 ? 'Maratona' : 'Trail de 50 km';
  const pede = (SEMANAS[p.meta] || SEMANAS[perto] || [])[nivel(p)];
  return tem_ && pede && pede > tem_ ? { tem: tem_, pede } : null;
}

// ---------- volta depois de ficar parado
// Semanas só de base antes de qualquer treino forte. Os números são nossos (conservadores) e precisam de revisão de um treinador.
const PAUSA = { 'Menos de 1 mês': 1, '1 a 6 meses': 4, '6 meses a 2 anos': 8, 'Mais de 2 anos': 10, 'É minha primeira vez': 10 };
// Bicicleta não tem impacto. Quem já foi atleta ou já fez provas refaz a base em menos semanas.
const PAUSA_BICI = { 1: 1, 4: 3, 8: 5, 10: 6 };
const rodado = (p) => bici(p) && !comCuidado(p) && (p.antes || []).some((x) => x === 'Já fui atleta' || x === 'Já fiz provas');
const JA = { 'Estou voltando agora': 0, 'Menos de 1 mês': 2, '1 a 3 meses': 5, '3 a 6 meses': 12 };
export function faseVolta(p) {
  const parado = p.hoje === 'Estou parado', pede = PAUSA[p.pausa];
  if (!pede || (!parado && !(p.volta in JA))) return null;
  const base = exAtleta(p) ? Math.min(5, PAUSA_BICI[pede] || pede) : rodado(p) ? PAUSA_BICI[pede] || pede : pede + (p.esporte === 'Corrida' && pede > 1 ? 2 : 0); // corrida tem impacto: mais tempo
  const feitas = (parado ? 0 : JA[p.volta]) + semanasFeitas(p);
  return feitas < base ? { fase: 'adaptacao', faltam: base - feitas } : feitas < base + 2 && pede > 1 ? { fase: 'transicao', faltam: base + 2 - feitas } : null;
}

export function limites(p) {
  const n = nivel(p), t = triagem(p), dor = (p.dor || []).some((x) => x !== 'Nenhuma');
  let dias = lim(num(p.dias) || 3, 2, 6); const tempo = lim(num(p.tempo) || 45, 20, 180);
  let duros = [0, 1, 1, 2][n];
  if (t.leve || (dor && p.esporte === 'Corrida')) duros = 0;
  else if (dor) duros = Math.min(duros, 1);
  if (dias <= 2) duros = Math.min(duros, 1);
  const v = faseVolta(p)?.fase; if (v) duros = 0;
  // Os dias que a pessoa tem são o máximo, não o começo: quem estava parado ganha um descanso a mais no início.
  if (n === 0 && !exAtleta(p) && semanasFeitas(p) < (bici(p) ? 2 : 6)) dias = Math.min(dias, bici(p) ? 5 : 4);
  const cheio = num(p.longo) ? lim(num(p.longo), tempo, p.esporte === 'Ciclismo' ? 300 : 150) : Math.round(tempo * (p.esporte === 'Ciclismo' ? 1.8 : 1.4));
  return { dias, tempo, duros, zonaMax: t.leve || v === 'adaptacao' ? 2 : duros === 0 ? 3 : n === 1 ? 4 : 5, cheio, longo: v !== 'adaptacao' ? cheio : bici(p) ? Math.min(cheio, longoVolta(p, tempo)) : Math.min(cheio, Math.round(tempo * 1.3)) };
}

// Na volta, o pedal longo parte de 3/4 do que a pessoa aguenta hoje (até 1h30) e cresce 20 min por semana.
const longoVolta = (p, tempo) => exAtleta(p) ? Math.max(tempo, 120) + 20 * semanasFeitas(p) : Math.max(Math.min(tempo, 60), lim(conforto(p) * 0.75, minSessao(p), 90)) + 20 * semanasFeitas(p);

// O máximo que cabe na rotina: os treinos normais mais o longo de sábado.
export function tetoSemana(p) { const l = limites(p); return num(p.longo) ? (l.dias - 1) * l.tempo + l.longo : l.dias * l.tempo; }
export function volumeInicial(p) {
  const l = limites(p), n = nivel(p), teto = tetoSemana(p), r = resumoTreinos(p);
  const usual = [60, 90, 180, 300][n] * (p.esporte === 'Ciclismo' ? 1.3 : 1);
  const atual = r && r.n >= 3 && p.semanaNormal !== 'Não, treinei menos' && r.semana ? (p.semanaNormal === 'Não, treinei mais' ? r.semana * 0.8 : r.semana) : usual;
  // Bicicleta: cada treino do meio da semana começa perto da metade do que a pessoa pedala sem parar.
  const cabe = bici(p) && !comCuidado(p) && atual === usual ? exAtleta(p) ? (l.dias - 1) * Math.min(75, l.tempo) + Math.min(l.longo, 110) : (l.dias - 1) * lim(conforto(p) * 0.45, minSessao(p), l.tempo) + Math.min(l.longo, lim(conforto(p) * 0.75, minSessao(p), 90)) : 0;
  return Math.round(lim(Math.max(cabe, atual * (n === 0 ? 1 : 1.05)), l.dias * minSessao(p), teto) / 5) * 5;
}

const QUAIS = { 2: [1, 5], 3: [1, 3, 5], 4: [1, 3, 5, 6], 5: [1, 2, 3, 5, 6], 6: [0, 1, 2, 3, 5, 6] };
const r5 = (x) => Math.max(5, Math.round(x / 5) * 5);

function sessao(tipo, min, p, max6 = 4, k = 0) {
  const novato = p.esporte === 'Corrida' && ['Ainda não corro', 'Até 2 km'].includes(p.base);
  if (novato) {
    const corre = p.base === 'Até 2 km' ? 2 : 1, voltas = lim(Math.floor((min - 10) / (corre + 2)), 4, 15);
    const f = [{ nome: 'Caminhada', min: 5, zona: 1 }];
    for (let i = 0; i < voltas; i++) f.push({ nome: 'Trote', min: corre, zona: 2 }, { nome: 'Caminhada', min: 2, zona: 1 });
    f.push({ nome: 'Caminhada', min: 5, zona: 1 });
    return { nome: 'Caminhada com trote', fases: f, porque: 'Alternar caminhada e trote deixa tendão e joelho se acostumarem com o impacto.' };
  }
  if (tipo === 'ativa') return { nome: 'Ativação curta', fases: [{ nome: 'Aquecimento', min: 10, zona: 2 }, ...[1, 2, 3].flatMap((i) => [{ nome: `Tiro ${i} de 3`, min: 2, zona: 4 }, { nome: 'Respira', min: 2, zona: 1 }]), { nome: 'Volta à calma', min: Math.max(5, min - 22), zona: 1 }], porque: 'Um pouco de treino forte mantém o corpo acordado para a prova, sem cansar.' };
  const aq = Math.min(12, r5(min * 0.2)), meio = min - aq * 2;
  const entre = (n, forte, leve, z) => { const f = []; for (let i = 0; i < n; i++) f.push({ nome: `Tiro ${i + 1} de ${n}`, min: forte, zona: z }, { nome: 'Respira', min: leve, zona: 1 }); return f; };
  const monta = (f) => { const sobra = Math.max(5, min - aq - f.reduce((a, x) => a + x.min, 0)), solto = sobra > aq + 9; return [{ nome: 'Aquecimento', min: aq, zona: 2 }, ...f, ...(solto ? [{ nome: 'Ritmo de conversa', min: sobra - aq, zona: 2 }] : []), { nome: 'Volta à calma', min: solto ? aq : sobra, zona: 1 }]; };
  if (tipo === 'ritmo') { const b = exAtleta(p) && meio >= 45 ? (meio >= 70 ? 15 : 12) : 8, n = lim(Math.floor(meio / (b + 3)), 2, 3); return { nome: `${n} blocos de ritmo`, fases: monta(Array.from({ length: n }, (_, i) => [{ nome: `Ritmo firme ${i + 1} de ${n}`, min: b, zona: 3 }, { nome: 'Respira', min: 3, zona: 1 }]).flat()), porque: 'Ritmo firme e controlado, sem sofrer. É a ponte entre o treino leve e o forte.' }; }
  if (tipo === 'limiar') { const n = lim(Math.min(Math.floor(meio / 9), max6), 2, 4); return { nome: `${n} tiros de 6 min`, fases: monta(entre(n, 6, 3, 4)), porque: 'Tiros longos ensinam o corpo a segurar um esforço forte por mais tempo.' }; }
  if (tipo === 'tiros') { const n = lim(Math.floor(meio / 5), 3, 6); return { nome: `${n} tiros de 2 min`, fases: monta(entre(n, 2, 3, 5)), porque: 'Tiros curtos e bem fortes aumentam o seu fôlego máximo.' }; }
  if (tipo === 'serra') {
    const [n0, b] = { 6: [3, 12], 5: [3, 15], 4: [3, 20], 3: [4, 20], 2: [3, 20] }[k] || [2, 12], n = Math.max(1, Math.min(n0, Math.floor((min - aq - 40) / (b + 5)))), meio = min - aq - n * (b + 5), antes = r5(meio * 0.6), sim = k === 3;
    return { nome: sim ? 'Simulado da prova' : 'Pedal longo com subida', fases: [{ nome: 'Começo solto', min: aq, zona: 1 }, { nome: 'Ritmo de conversa', min: antes, zona: 2 }, ...Array.from({ length: n }, (_, i) => [{ nome: `Subida firme ${i + 1} de ${n}`, min: b, zona: 3 }, { nome: 'Desce solto', min: 5, zona: 1 }]).flat(), { nome: 'Ritmo de conversa', min: meio - antes, zona: 2 }], porque: sim ? 'Treine como vai ser no dia: mesma hora, roupa, comida e bebida, em terreno parecido. Não é para dar o máximo.' : 'As subidas vêm depois de horas de pedal, sentado e controlado, como a prova vai pedir.' };
  }
  if (tipo === 'forca') {
    const [n, b] = { 7: [4, 4], 6: [5, 4], 5: [6, 4] }[k] || [3, 10];
    return { nome: 'Força na subida', fases: monta(Array.from({ length: n }, (_, i) => [{ nome: `Marcha pesada ${i + 1} de ${n}`, min: b, zona: 3 }, { nome: 'Respira', min: b, zona: 1 }]).flat()), porque: 'Subida suave, sentado, girando devagar, perto de 60 voltas por minuto, sem ofegar. Se o joelho reclamar, volte à marcha leve.' };
  }
  if (tipo === 'longo') return { nome: p.esporte === 'Ciclismo' ? 'Pedal longo' : 'Corrida longa', fases: [{ nome: 'Começo solto', min: aq, zona: 1 }, { nome: 'Ritmo de conversa', min: min - aq, zona: 2 }], porque: 'O treino longo é a base da sua resistência. Se estiver ofegante, diminua.' };
  if (tipo === 'solto') return { nome: p.esporte === 'Ciclismo' ? 'Giro solto' : 'Trote solto', fases: [{ nome: 'Bem solto', min, zona: 1 }], porque: 'Movimento leve ajuda a recuperar sem cansar mais.' };
  return { nome: p.esporte === 'Ciclismo' ? 'Giro constante' : 'Corrida leve', fases: [{ nome: 'Aquecimento', min: aq, zona: 1 }, { nome: 'Ritmo de conversa', min: min - aq - 5, zona: 2 }, { nome: 'Volta à calma', min: 5, zona: 1 }], porque: 'Treino leve de verdade é o que mais constrói fôlego.' };
}

export const minutos = (s) => (s.fases || []).reduce((a, f) => a + f.min, 0);
export const totalSemana = (semana) => semana.reduce((a, s) => a + minutos(s), 0);
export const ehDuro = (s) => (s.fases || []).some((f) => f.zona >= 4);

// Corrida: nenhuma sessão passa de 10% da mais longa dos últimos 30 dias (Frandsen 2025, 5.205 corredores).
export function tetoCorrida(p, maior) { return p.esporte === 'Corrida' && num(maior) >= 10 ? Math.max(20, Math.floor(num(maior) * 1.1)) : 0; }
export function maiorRecente(planos, treinos, hoje) {
  const perto = (d) => ehData(d) && difDias(d, hoje) >= 0 && difDias(d, hoje) <= 30;
  return Math.max(0, ...(treinos || []).filter((t) => perto(t.data)).map((t) => num(t.min)), ...(planos || []).flatMap((x) => x.semana.map((s, i) => (perto(maisDias(x.inicio, i)) ? feitoMin(s) : 0))));
}
// Subida do pedal longo, em metros, contada de trás para frente a partir da prova. O pico é o simulado, cerca de 3 semanas antes.
// Nas primeiras semanas é plano. Percentuais nossos, a partir do que os planos de L'Étape têm em comum; revisar com treinador.
const SOBE = [0, 0.3, 0.6, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.25, 0.2];
export const semanasAte = (p, inicio) => (provaDe(p) && inicio ? Math.floor(difDias(inicio, p.prova) / 7) : 99);
export function subidaLongo(p, inicio, min) {
  const total = num(p.subidaProva), k = semanasAte(p, inicio); if (!bici(p) || total < 300 || k < 1 || k > 90) return 0;
  const v = faseVolta(p); if (v && semanasFeitas(p) < 2) return 0;
  let f = SOBE[k] ?? 0.2; if (!exAtleta(p)) f = v?.fase === 'adaptacao' ? Math.min(f, 0.2) : f * 0.9;
  return Math.round(Math.min(total * f, min * (exAtleta(p) ? 8 : 6)) / 50) * 50;
}
export function semanaBase(p, volume = volumeInicial(p), { inicio, desde = 0, primeira = false, maior = 0 } = {}) {
  const piso = minSessao(p), pisoLeve = Math.min(piso, bici(p) ? (exAtleta(p) ? 45 : 40) : 20);
  const teto = tetoCorrida(p, maior), cabe = (m) => (teto ? Math.min(m, teto) : m);
  const fase = faseDa(p, inicio, primeira), transicao = faseVolta(p)?.fase === 'transicao';
  // Corrida: tempo forte por sessão perto de 10% da semana (Daniels). Semana curta fica no ritmo moderado.
  const max6 = p.esporte === 'Corrida' ? Math.floor((volume * 0.12) / 6) : 4, ex = exAtleta(p), qualidade = (nivel(p) === 1 && !ex) || max6 < 2 ? 'ritmo' : 'limiar', k = semanasAte(p, inicio);
  const l = limites(p), dias = QUAIS[l.dias], pesos = dias.map((d) => (d === 5 ? (num(p.longo) ? lim(l.longo / l.tempo, bici(p) ? 1.6 : 1.2, p.esporte === 'Ciclismo' ? 3 : 2.2) : 1.5) : d === 6 && exAtleta(p) ? 1.2 : d === 6 || d === 0 ? 0.75 : 1)), soma = pesos.reduce((a, b) => a + b, 0);
  if (fase) return DIAS.map((dia, d) => {
    const falta = difDias(maisDias(inicio, d), p.prova), i = dias.indexOf(d), n = nivel(p), descansa = (porque) => ({ dia, nome: 'Descanso', fases: [], porque });
    if (falta === 0) return { dia, nome: 'Dia da prova', prova: true, fases: [], porque: 'Você já fez o trabalho. Hoje é só aproveitar.' };
    if (d < desde) return descansa('Este dia já passou.');
    if (fase === 'prova' && falta < 0) return descansa('Prova feita. Descanse, coma bem e durma.');
    if (falta < 0 && falta >= -2) return descansa('Sua prova foi há pouco. O corpo ainda está se recuperando.');
    if (falta === 2) return descansa('A dois dias da prova, descansar vale mais do que treinar.');
    if (falta === 1) return n >= 2 && desde <= d ? { dia, ...sessao('solto', p.esporte === 'Ciclismo' ? Math.min(40, l.tempo) : 15, p), nome: 'Soltar as pernas', porque: 'Bem leve, só para chegar solto amanhã. Se preferir, descanse.' } : descansa('Amanhã é a prova. Separe roupa e comida, e durma cedo.');
    if (i < 0) return descansa('Descansar também é treino: é aqui que o corpo melhora.');
    const longo = d === 5 && !(falta <= 7), c = corteDoDia(p, fase, falta, d), min = cabe(Math.max(pisoLeve, r5(lim((volume * pesos[i]) / soma, piso, longo ? l.longo : l.tempo) * c)));
    const duros = ['volta', 'leve'].includes(fase) ? 0 : fase === 'base' ? Math.min(1, l.duros) : l.duros, perto = falta > 0 && falta <= 7, curto = teto && teto < 30;
    const tipo = longo ? 'longo' : duros >= 1 && d === 1 && (perto ? falta >= 4 && !curto : min >= 35) ? (perto ? 'ativa' : fase === 'base' ? 'ritmo' : qualidade) : transicao && d === 1 && !perto && fase !== 'leve' && fase !== 'volta' && min >= 35 ? 'ritmo' : duros >= 2 && d === 3 && (perto ? falta >= 4 && !curto : min >= 35) ? (perto ? 'ativa' : max6 < 2 ? 'ritmo' : 'tiros') : perto || (d === 6 && !ex) || d === 0 || fase === 'volta' || (ex && fase === 'leve' && d <= 2) ? 'solto' : 'leve';
    const especial = !ex || l.zonaMax < 3 || !['sobe', 'forte', 'leve'].includes(fase) ? '' : longo && k <= 6 && min >= 120 ? 'serra' : d === 3 && k >= 4 && k <= 7 && min >= 60 ? 'forca' : '';
    const sobe = longo ? subidaLongo(p, inicio, min) : 0;
    return { dia, ...sessao(especial || tipo, tipo === 'ativa' ? Math.max(30, min) : min, p, max6, k), ...(sobe ? { sobe } : {}) };
  });
  return DIAS.map((dia, d) => {
    const i = dias.indexOf(d);
    if (i < 0) return { dia, nome: 'Descanso', fases: [], porque: 'Descansar também é treino: é aqui que o corpo melhora.' };
    const longo = d === 5, min = cabe(r5(lim((volume * pesos[i]) / soma, piso, longo ? l.longo : l.tempo)));
    const n = nivel(p);
    const tipo = longo ? 'longo' : d === 1 && min >= 35 && l.duros >= 1 ? qualidade : d === 1 && min >= 35 && transicao ? 'ritmo' : d === 3 && l.duros >= 2 && min >= 35 ? (n >= 2 && max6 >= 2 ? 'tiros' : 'leve') : (d === 6 && !ex) || d === 0 ? 'solto' : 'leve';
    return { dia, ...sessao(tipo, min, p, max6) };
  });
}

// ---------- teste para acertar as faixas
export const podeTestar = (p) => nivel(p) >= 1 && limites(p).duros >= 1 && limites(p).tempo >= 45;
export function sessaoTeste(p) {
  const bike = p.esporte === 'Ciclismo';
  return { teste: true, nome: bike ? 'Teste de 20 minutos' : 'Teste de 5 km', fases: [{ nome: 'Aquecimento', min: bike ? 15 : 10, zona: 2 }, { nome: bike ? 'Teste' : 'Teste: 5 km', min: bike ? 20 : lim(Math.round(num(p.t5k)) || 30, 15, 45), zona: 4 }, { nome: 'Volta à calma', min: 10, zona: 1 }],
    porque: bike ? 'O máximo que você segura por igual em 20 minutos. Comece um pouco abaixo do que acha que aguenta.' : 'O mais rápido que você consegue nos 5 km, com ritmo parecido do começo ao fim.' };
}
// 95% da média de 20 minutos é a estimativa mais usada do FTP.
export const ftpDoTeste = (w) => Math.round(w * 0.95);
// Dia para o teste: troca o próximo treino forte, longe da prova.
export function diaDoTeste(plano, p, hoje) {
  if (!podeTestar(p) || ['descanso', 'prova', 'volta'].includes(plano.fase)) return -1;
  return plano.semana.findIndex((s, i) => i >= Math.max(0, hoje) && ehDuro(s) && !s.como && !s.teste && (!provaDe(p) || difDias(maisDias(plano.inicio, i), p.prova) > 10));
}

// Confere a planilha que veio da IA. Fora dos limites, não passa.
// Perto da prova, na semana leve e depois dela, ninguém pode aumentar nada. Os 3 dias antes da prova são fixos.
export function travaProva(semana, base, p, inicio) {
  if (!faseDa(p, inicio)) return semana;
  return semana.map((s, d) => { const f = difDias(maisDias(inicio, d), p.prova); return f <= 3 && f >= -2 ? base[d] : s; });
}
export function valida(semana, p, base, inicio, maior = 0) {
  const l = limites(p), erros = [], fase = faseDa(p, inicio);
  if (!Array.isArray(semana) || semana.length !== 7) return ['A semana precisa ter 7 dias'];
  semana.forEach((s, i) => {
    if (s.dia !== DIAS[i]) erros.push('Dia fora de ordem');
    for (const f of s.fases) if (!(f.min > 0 && f.min <= 300) || !(f.zona >= 1 && f.zona <= 5)) erros.push('Fase inválida');
    const m = minutos(s);
    if (m > Math.max(l.tempo, l.longo) * 1.1 || (i < 5 && m > l.tempo * 1.1 + 5)) erros.push(s.dia + ' longo demais');
    if (s.fases.some((f) => f.zona > l.zonaMax)) erros.push(s.dia + ' forte demais');
    if (i && ehDuro(s) && ehDuro(semana[i - 1])) erros.push('Dois dias fortes seguidos');
  });
  const teto = tetoCorrida(p, maior); if (teto && semana.some((s, i) => minutos(s) > Math.max(teto, minutos(base[i])) + 1)) erros.push('Corrida passa de 10% da mais longa');
  if (bici(p) && semana.some((s, i) => s.fases.length && minutos(s) < Math.min(minSessao(p), minutos(base[i]) || 999))) erros.push('Treino curto demais');
  if (totalSemana(semana) < totalSemana(base) * 0.7) erros.push('Semana leve demais');
  if (semana.filter((s) => s.fases.length).length > l.dias) erros.push('Dias demais');
  if (semana.filter(ehDuro).length > l.duros) erros.push('Treinos fortes demais');
  if (['leve', 'descanso', 'prova', 'volta'].includes(fase) && (totalSemana(semana) > totalSemana(base) || semana.filter(ehDuro).length > base.filter(ehDuro).length)) erros.push('Carga demais para esta fase');
  if (totalSemana(semana) > totalSemana(base) * 1.1 + 5) erros.push('Volume acima do limite');
  return erros;
}

// Próxima semana a partir do que a pessoa respondeu. Sobe até 8%, ou até 10% para quem volta de bicicleta.
export function proximoVolume(plano, p) {
  const volta = p && bici(p) && !comCuidado(p) && faseVolta(p), sobe = volta ? 1.1 : 1.05, facil = volta ? 1.1 : 1.08;
  const treinos = plano.semana.filter((s) => s.fases.length), v = totalSemana(plano.semana);
  const r = treinos.map((s) => s.como).filter(Boolean), feito = treinos.filter((s) => s.como && s.como !== 'nao').length / (treinos.length || 1);
  const q = (x) => r.filter((y) => y === x).length;
  if (treinos.some((s) => s.dor)) return { volume: Math.round(v * 0.75), motivo: 'Você sentiu dor. A semana ficou mais curta e sem treino forte.' };
  if (feito < 0.5) return { volume: Math.round(v * 0.9), motivo: 'Você fez menos da metade, então a semana ficou mais fácil de cumprir.' };
  if (q('pesado') >= 2 || q('pesado') > r.length / 2) return { volume: Math.round(v * 0.9), motivo: 'Ficou pesado. Tirei um pouco para você recuperar.' };
  if (q('facil') > r.length / 2 && feito >= 0.8) return { volume: Math.round(v * facil), motivo: 'Você fez quase tudo e achou fácil. Subi um pouco.' };
  if (feito >= 0.8) return { volume: Math.round(v * sobe), motivo: 'Boa semana. Subi um pouco.' };
  return { volume: v, motivo: 'Mantive o tamanho da semana para você firmar o ritmo.' };
}

// Furou o treino de hoje: passa para o próximo descanso sem juntar dois dias fortes.
export function remarcar(semana, i) {
  const s = semana.map((x) => ({ ...x })), t = s[i];
  if (!t.fases.length || t.como) return null;
  const prova = s.findIndex((x) => x.prova);
  for (let j = i + 1; j < 7; j++) {
    if (prova >= 0 && j >= prova - 2) break; // não empurra treino para cima da prova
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
// Texto da semana quando a IA não participa.
export function resumoFase(fase, anterior) {
  const f = fase ? `${FASES[fase][0]}. ${FASES[fase][1]}` : '', calma = ['leve', 'descanso', 'prova', 'volta'].includes(fase);
  return [f, calma && !/dor/.test(anterior?.motivo || '') ? '' : anterior?.motivo].filter(Boolean).join(' ');
}
export const textoVolta = (v) => (v.fase === 'adaptacao' ? `Você está voltando de uma parada. ${v.faltam === 1 ? 'Nesta semana' : `Nas próximas ${v.faltam} semanas`}, só base: treino leve, terreno tranquilo e nada de subida forte. O fôlego volta antes do resto do corpo.` : 'A base está voltando. Agora entra um pouco de ritmo moderado, ainda sem treino forte.');
// O que levar no treino longo. Faixas de prática comum; quem tem diabetes segue o próprio médico.
export function abastecer(p, s) {
  const m = minutos(s); if (m < 90) return '';
  if (tem(p.saude, 'Diabetes') || tem(p.remedio, 'Para diabetes')) return 'Treino longo pede comida e água. Como você tem diabetes, combine com seu médico o que levar e quando medir a glicose.';
  return `Leve água e comida. Coma um pouco desde o começo, sem esperar a fome: cerca de ${m >= 150 ? '40 a 60' : '30'} g de carboidrato por hora. Uma banana tem uns 25 g. Use só o que já testou.`;
}

// Semanas daqui até a prova, contando que a pessoa cumpra e ache na medida. É uma previsão, não uma promessa.
export function previsao(p, plano) {
  const prova = provaDe(p), l = []; if (!prova) return l;
  let ref = plano.ref || totalSemana(plano.semana), semana = plano.semana;
  for (let i = 0; i < 40; i++) {
    const inicio = maisDias(plano.inicio, i * 7); if (difDias(inicio, prova) < 0) break;
    const q = { ...p, semanaPlano: (plano.n || 1) + i };
    if (i) {
      const total = totalSemana(semana), v = proximoVolume({ semana: semana.map((s) => ({ fases: s.fases, como: 'ok' })) }, q).volume;
      ref = total ? Math.min(ref * Math.min(1.1, v / total), tetoSemana(q) * 1.15) : ref; semana = semanaBase(q, ref, { inicio });
    }
    l.push({ n: q.semanaPlano, inicio, fase: i ? faseDa(q, inicio) : plano.fase || faseDa(q, inicio, plano.n === 1), total: totalSemana(semana), longo: Math.max(...semana.map(minutos)), sobe: Math.max(0, ...semana.map((s) => s.sobe || 0)), zona: Math.max(1, ...semana.flatMap((s) => s.fases.map((f) => f.zona))) });
  }
  return l;
}
