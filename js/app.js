import * as D from './dados.js';
import * as T from './treino.js';

const $app = document.getElementById('app'), $aviso = document.getElementById('aviso');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COR = { 1: '#5cabee', 2: '#2f6bff', 3: '#12a594', 4: '#f08a00', 5: '#e5383b' }, ALT = { 1: .34, 2: .52, 3: .7, 4: .9, 5: 1 };
let conta = null, G = null, tela = 'login', dia = 0, ocupado = false, modoLogin = 'entrar', tAviso;
const vazio = () => ({ perfil: { esporte: '', treinos: Array.from({ length: 5 }, () => ({ data: '', km: '', min: '' })) }, passo: 'tipo', plano: null, planos: [] });

function avisar(m) { $aviso.textContent = m; $aviso.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => $aviso.classList.remove('on'), 5000); }
async function salvar() { try { await D.gravar(G); return true; } catch (e) { console.error(e.code || e); avisar('Não consegui salvar. Confira a internet e tente de novo.'); return false; } }
const ERROS = { 'auth/invalid-credential': 'E-mail ou senha não conferem.', 'auth/wrong-password': 'E-mail ou senha não conferem.', 'auth/user-not-found': 'E-mail ou senha não conferem.', 'auth/email-already-in-use': 'Este e-mail já tem conta. Toque em Entrar.', 'auth/weak-password': 'Use uma senha com pelo menos 8 letras ou números.', 'auth/invalid-email': 'Confira o e-mail.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.', 'auth/unauthorized-domain': 'O login com Google ainda não foi liberado para este endereço. Use e-mail.', 'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere e tente de novo.', 'auth/requires-recent-login': 'Por segurança, saia, entre de novo e apague logo em seguida.' };
const erro = (e) => { if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return; console.error(e.code || e); avisar(ERROS[e.code] || 'Algo deu errado. Tente de novo.'); };

// ---------- anamnese
const passos = (p) => {
  const bike = p.esporte === 'Ciclismo', t = p.tipo;
  const metas = t === 'Mountain bike' ? ['Melhorar o condicionamento', 'Aguentar trilhas longas', 'Subir melhor', 'Primeira prova de MTB', 'Competir']
    : bike ? ['Pedalar 1 hora com folga', 'Meu primeiro 100 km', 'Subir melhor', 'Aumentar meu FTP', 'Competir']
    : t === 'Trilha' ? ['Começar na trilha', 'Trail de 12 km', 'Trail de 21 km', 'Trail de 50 km'] : ['Correr 5 km sem parar', '5 km abaixo de 30 min', '10 km', 'Meia maratona', 'Maratona'];
  const nada = 'Nada disso';
  return [
    { k: 'tipo', q: bike ? 'Que tipo de pedal?' : 'Que tipo de corrida?', a: 'Escolha o principal.', o: bike ? ['Estrada', 'Mountain bike', 'Gravel', 'Rolo em casa'] : ['Rua', 'Trilha', 'Esteira'] },
    { k: 'motivo', q: 'O que te traz aqui?', a: 'Não existe resposta certa. Saúde vale tanto quanto prova.', o: ['Cuidar da saúde', 'Emagrecer', 'Voltar à forma', 'Fazer uma prova', 'Melhorar meu desempenho'] },
    { k: 'meta', q: 'Aonde você quer chegar?', a: 'Sua planilha é montada a partir daqui.', o: metas },
    { k: 'prazo', q: 'Para quando?', a: 'Se o prazo for curto demais, eu aviso.', o: ['Sem data marcada', 'Em 2 meses', 'Em 3 a 4 meses', 'Em 6 meses ou mais'] },
    { k: 'corpo', t: 'numeros', q: 'Seu corpo hoje', a: 'Dá para mudar depois, em Ajustes.', n: [['idade', 'Idade', 'anos', 18, 100], ['peso', 'Peso', 'kg', 30, 250], ['altura', 'Altura', 'cm', 120, 230]] },
    { k: 'hoje', q: 'Quanto você treina hoje?', a: 'Pense nos últimos 3 meses, em qualquer esporte.', o: ['Estou parado', '1 a 2 vezes por semana', '3 a 4 vezes por semana', '5 vezes ou mais'] },
    p.hoje !== 'Estou parado' && { k: 'treinos', t: 'treinos', q: 'Seus últimos 5 treinos', a: 'Pode ser aproximado. É daqui que sai a sua carga inicial.' },
    p.hoje !== 'Estou parado' && T.resumoTreinos(p) && { k: 'semanaNormal', q: 'Foram treinos normais para você?', a: 'Férias, doença ou prova mudam a conta.', o: ['Sim, é o meu normal', 'Não, treinei menos', 'Não, treinei mais'] },
    { k: 'base', q: bike ? 'Quanto pedala sem parar?' : 'Quanto corre sem parar?', a: 'Em ritmo confortável, dando para conversar.', o: bike ? ['Ainda não pedalo', 'Até 1 hora', 'Até 2 horas', 'Até 3 horas', 'Mais de 3 horas'] : ['Ainda não corro', 'Até 2 km', 'Até 5 km', 'Até 10 km', 'Mais de 10 km'] },
    bike ? { k: 'marca', t: 'numeros', livre: true, q: 'Sabe o seu FTP?', a: 'É a potência que você segura por cerca de 1 hora. Se não souber, pule.', n: [['ftp', 'FTP', 'W', 50, 500]] }
      : { k: 'marca', t: 'numeros', livre: true, q: 'Seu tempo nos 5 km?', a: 'Do último ano, em minutos. Se não souber, pule.', n: [['t5k', '5 km em', 'min', 12, 80]] },
    { k: 'antes', v: true, q: 'Qual é a sua bagagem?', a: 'Vale qualquer esporte, mesmo que faça tempo.', o: ['Nunca treinei', 'Treinei por conta própria', 'Tive treinador ou planilha', 'Já fiz provas', 'Já fui atleta'] },
    { k: 'historia', t: 'historia', livre: true, q: 'Me fale de você', a: 'O que treinou, por quanto tempo, que provas fez e o que espera agora.' },
    { k: 'saude', v: true, s: true, q: 'Você tem algo disto?', a: 'Marque tudo que vale para você.', o: ['Pressão alta', 'Problema no coração', 'Dor no peito ou desmaio no esforço', 'Diabetes', 'Asma ou falta de ar', 'Gravidez ou pós-parto', nada] },
    { k: 'remedio', v: true, s: true, q: 'Toma algum remédio?', a: 'Alguns mudam os batimentos, e isso muda o treino.', o: ['Betabloqueador', 'Outro para pressão ou coração', 'Para diabetes', 'Outro', 'Não tomo'] },
    { k: 'dor', v: true, s: true, q: 'Alguma dor ou lesão?', a: 'Atual ou que sempre volta.', o: bike ? ['Lombar', 'Joelho', 'Pescoço ou ombro', 'Mãos ou punhos', 'Outra', 'Nenhuma'] : ['Joelho', 'Canela', 'Pé ou tornozelo', 'Quadril', 'Coluna', 'Outra', 'Nenhuma'] },
    { k: 'onde', v: true, q: 'Onde você treina?', a: 'Marque todos os lugares.', o: bike ? ['Estrada plana', 'Serra ou muita subida', 'Trilha ou terra', 'Rolo em casa'] : ['Asfalto', 'Esteira', 'Trilha ou terra', 'Pista de atletismo'] },
    { k: 'rotina', t: 'rotina', q: 'Quanto cabe na sua semana?', a: 'Melhor pouco e cumprido do que muito e furado.' },
    { k: 'aparelho', v: true, q: 'O que você usa?', a: 'Sem nada também funciona: guiamos pela sensação.', o: bike ? ['Ciclocomputador ou relógio', 'Cinta cardíaca', 'Medidor de potência', 'Só o celular'] : ['Relógio com GPS', 'Cinta cardíaca', 'Só o celular'] },
    { k: 'modo', q: 'Como quer receber a planilha?', a: 'Dá para trocar quando quiser, em Ajustes.', o: MODOS(p) }
  ].filter(Boolean);
};
const MODOS = (p) => [p.esporte === 'Ciclismo' ? 'Potência (watts)' : 'Ritmo (min por km)', 'Batimentos (bpm)', 'Tempo e sensação'];
const SOZINHAS = ['Nada disso', 'Não tomo', 'Nenhuma', 'Nunca treinei', 'Só o celular'], TEMPOS = [30, 45, 60, 90, 120];
const nTempo = (m) => (m < 60 ? m + ' min' : m % 60 ? '1h30' : m / 60 + ' h');
const valor = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return n || 0; };
const okNum = (p, s) => s.n.every(([k, , , a, b]) => (s.livre && !p[k]) || (valor(p[k]) >= a && valor(p[k]) <= b));
function completo(p, s) {
  if (s.t === 'numeros') return okNum(p, s);
  if (s.t === 'rotina') return p.dias && p.tempo;
  if (s.t) return true;
  return s.v ? (p[s.k] || []).length > 0 : s.o.includes(p[s.k]);
}
function campoNum(p, [k, nome, un]) { return `<label class="campo">${nome}<span><input inputmode="decimal" autocomplete="off" data-n="${k}" value="${esc(p[k])}">${un}</span></label>`; }
function telaPasso() {
  const p = G.perfil, l = passos(p), i = Math.max(0, l.findIndex((x) => x.k === G.passo)), s = l[i];
  let c = '';
  if (s.o) c = `<div class="ops">${s.o.map((o) => `<button data-a="op" data-v="${esc(o)}" aria-pressed="${s.v ? (p[s.k] || []).includes(o) : p[s.k] === o}">${esc(o)}</button>`).join('')}</div>`;
  if (s.t === 'numeros') c = `<div class="pilha">${s.n.map((n) => campoNum(p, n)).join('')}</div>`;
  if (s.t === 'historia') c = `<textarea class="texto" style="min-height:300px" maxlength="1000" data-t="historia" aria-label="Sua história" placeholder="Ex.: pedalei na estrada por 10 anos e competi. Depois corri provas de trilha. Hoje quero voltar sem me machucar.">${esc(p.historia)}</textarea><p class="mut peq" id="conta" style="text-align:right">${(p.historia || '').length} de 1000 letras</p>`;
  if (s.t === 'treinos') c = `<div class="tr cab"><span>Data</span><span>km</span><span>minutos</span></div><div class="pilha">${p.treinos.map((t, j) => `<div class="tr"><input type="date" aria-label="Data do treino ${j + 1}" data-tr="${j},data" value="${esc(t.data)}"><input inputmode="decimal" aria-label="Km do treino ${j + 1}" placeholder="0" data-tr="${j},km" value="${esc(t.km)}"><input inputmode="numeric" aria-label="Minutos do treino ${j + 1}" placeholder="0" data-tr="${j},min" value="${esc(t.min)}"></div>`).join('')}</div><div class="card info" id="soma">${soma(p)}</div>`;
  if (s.t === 'rotina') c = `<h2>Treinos por semana</h2><div class="quad">${[2, 3, 4, 5, 6].map((n) => `<button data-a="rot" data-k="dias" data-v="${n}" aria-pressed="${p.dias === n}">${n}</button>`).join('')}</div><h2 style="margin-top:12px">Tempo por treino</h2><div class="quad">${TEMPOS.map((n) => `<button data-a="rot" data-k="tempo" data-v="${n}" aria-pressed="${p.tempo === n}">${nTempo(n)}</button>`).join('')}</div>`;
  const ok = completo(p, s);
  return `<div class="topo" style="align-items:center"><button class="volta" data-a="voltar" aria-label="Voltar"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><div class="barra" role="img" aria-label="Passo ${i + 1} de ${l.length}"><i style="width:${(i + 1) / (l.length + 1) * 100}%"></i></div></div>
<h1>${s.q}</h1><p class="mut" style="margin-bottom:6px">${s.a}</p>${c}
<div class="fim">${s.s ? '<p class="mut peq" style="text-align:center">Dado de saúde, usado só para montar o seu treino. Você pode apagar quando quiser. <a href="/privacidade.html" target="_blank">Privacidade</a></p>' : ''}<button class="btn" data-a="seguir" ${ok ? '' : 'disabled'}>${s.s ? 'Concordo e continuar' : 'Continuar'}</button>${s.livre ? '<button class="link" data-a="pular">Pular</button>' : ''}</div>`;
}
function soma(p) {
  const r = T.resumoTreinos(p); if (!r) return '<h2>Nenhum treino ainda</h2><p>Preencha o que lembrar, ou siga em frente.</p>';
  const v = (x) => x.toFixed(1).replace('.', ',');
  return `<h2>${v(r.km)} km em ${r.n} treino${r.n > 1 ? 's' : ''}</h2><p>Média de ${p.esporte === 'Ciclismo' ? v(r.media) + ' km/h' : T.mmss(r.ritmo) + ' por km'}.</p>`;
}

// ---------- resultado da anamnese
function telaResultado() {
  const p = G.perfil, t = T.triagem(p), pc = T.prazoCurto(p), m = T.modoReal(p), dor = (p.dor || []).filter((x) => x !== 'Nenhuma'), b = [];
  b.push(['', p.meta, `${p.idade} anos, ${p.peso} kg, ${p.altura} cm. Hoje: ${p.hoje.toLowerCase()}. Cabem ${p.dias} treinos de ${nTempo(p.tempo)}.`]);
  if (t.grave || t.cuidado) b.push(['alerta', 'Fale com seu médico antes', p.liberado ? 'Você disse que já tem a liberação. Pare e procure ajuda se sentir dor no peito, tontura ou falta de ar fora do normal.' : t.grave ? 'Pelo que você marcou, só monto a planilha depois da liberação médica.' : 'Peça a liberação dele para treinar. Até lá, sua planilha fica só com treinos leves.']);
  if (pc) b.push(['escuro', 'O prazo está curto', `O mais seguro são umas ${pc.pede} semanas, e você pediu ${pc.tem}. Sugiro uma meta menor antes.`]);
  if ((p.antes || []).includes('Já fui atleta')) b.push(['', 'Sua história conta', 'O fôlego costuma voltar antes das articulações. Vou segurar o volume no começo.']);
  if (m === 'esforco' && !p.modo.startsWith('Tempo')) b.push(['', 'Planilha por tempo e sensação', p.modo.startsWith('Bat') ? 'Você pediu por batimentos, mas seu remédio segura a frequência.' : p.esporte === 'Ciclismo' ? 'Para usar potência preciso do seu FTP. Quando souber, coloque em Ajustes.' : 'Para usar ritmo preciso do seu tempo nos 5 km. Quando souber, coloque em Ajustes.']);
  if (dor.length) b.push(['', 'Cuidado com: ' + dor.join(', ').toLowerCase(), 'A carga sobe devagar. Dor que piora ou não passa precisa de um profissional.']);
  return `<div class="topo"><button class="volta" data-a="voltarfim" aria-label="Voltar"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button></div><h1>Foi isto que entendi</h1>${b.map(([c, h, x]) => `<div class="card ${c}"><h2>${esc(h)}</h2><p class="peq">${esc(x)}</p></div>`).join('')}
<div class="fim"><p class="mut peq" style="text-align:center">O GIRUN orienta treinos e não substitui médico nem profissional de Educação Física.</p>${(t.grave || t.cuidado) && !p.liberado ? '<button class="btn claro" data-a="liberado">Já tenho liberação médica</button>' : ''}${t.bloqueado ? '' : `<button class="btn" data-a="montar" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Montando, leva até 1 minuto...' : 'Montar minha planilha'}</button>`}</div>`;
}

// ---------- datas e planilha
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const data = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const mais = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function inicioPlano(ant) {
  const h = new Date(), seg = mais(h, -((h.getDay() + 6) % 7)), novo = (h.getDay() + 6) % 7 <= 1 ? seg : mais(seg, 7);
  if (ant) { const dep = mais(data(ant), 7); return iso(dep > seg || iso(dep) === iso(seg) ? dep : novo); }
  return iso(novo);
}
const idxHoje = () => Math.round((data(iso(new Date())) - data(G.plano.inicio)) / 864e5);
const dm = (d) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
const AVISOS = { email: 'Confirme seu e-mail para a IA personalizar a próxima. Esta é a planilha base, segura para o seu nível.', limite: 'Você já usou as planilhas com IA do teste. Esta é a planilha base, segura para o seu nível.', regras: 'A IA ainda não foi ativada neste app. Esta é a planilha base, segura para o seu nível.', ia: 'A IA não respondeu agora. Esta é a planilha base, segura para o seu nível.', conferencia: 'A IA sugeriu algo acima do seguro para você, então usei a planilha base.' };
async function montar(anterior) {
  if (ocupado) return; ocupado = true; desenhar();
  try {
    if (!conta.confirmado) conta.confirmado = await D.confirmado().catch(() => false);
    const r = await fetch('/api/planilha', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await D.chave() }, body: JSON.stringify({ perfil: G.perfil, anterior: anterior && { semana: anterior.semana } }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { avisar({ entrar: 'Sua entrada expirou. Saia e entre de novo.', medico: 'Falta a liberação médica.', perfil: 'Falta preencher seus dados em Ajustes.' }[d.erro] || 'Não consegui montar agora. Tente de novo.'); return; }
    if (anterior) G.planos = [...(G.planos || []), anterior].slice(-12);
    G.plano = { inicio: inicioPlano(anterior?.inicio), semana: d.semana, resumo: d.resumo || '', ia: d.ia, aviso: d.ia ? '' : AVISOS[d.aviso] || '', n: (anterior?.n || 0) + 1 };
    G.passo = 'pronto'; await salvar(); tela = 'planilha';
  } catch (e) { erro(e); } finally { ocupado = false; desenhar(); scrollTo(0, 0); }
}

function perfil(fases, w, h, gap, r) {
  const t = fases.reduce((a, f) => a + f.min, 0), u = (w - gap * (fases.length - 1)) / t; let x = 0;
  return fases.map((f) => { const b = Math.max(1, f.min * u), a = h * ALT[f.zona], s = `<rect x="${x.toFixed(1)}" y="${(h - a).toFixed(1)}" width="${b.toFixed(1)}" height="${a.toFixed(1)}" rx="${Math.min(r, b / 2).toFixed(1)}" fill="${COR[f.zona]}"/>`; x += b + gap; return s; }).join('');
}
const grafico = (s, h = 170) => `<svg class="perfil" role="img" aria-label="Partes do treino: ${esc(s.fases.map((f) => f.nome + ' ' + f.min + ' min').join(', '))}" viewBox="0 0 320 ${h}">${perfil(s.fases, 320, h, s.fases.length > 16 ? 1.5 : 3, 8)}</svg>`;
const NZ = ['Bem leve', 'Leve', 'Moderado', 'Forte', 'Muito forte'];
const legenda = (s) => `<div class="leg">${[...new Set(s.fases.map((f) => f.zona))].sort((a, b) => b - a).map((z) => `<div><i style="background:${COR[z]}"></i>${NZ[z - 1]}, ${s.fases.filter((f) => f.zona === z).reduce((a, f) => a + f.min, 0)} min<b>${esc(T.alvo(z, G.perfil))}</b></div>`).join('')}</div>`;
const COMO = { facil: 'Fácil demais', ok: 'Na medida', pesado: 'Pesado', nao: 'Não fiz' };

function telaHoje() {
  const i = idxHoje(), pl = G.plano;
  if (i < 0) { const f = pl.semana.findIndex((s) => s.fases.length), s = pl.semana[f]; return `<h1>Começa ${dm(data(pl.inicio))}</h1><p class="mut">Seu primeiro treino é ${pl.semana[f].dia.toLowerCase()}.</p>${cartao(s, f)}`; }
  if (i > 6) return `<h1>Semana encerrada</h1><p class="mut">Conte como foi e eu monto a próxima.</p>${proxima()}`;
  const s = pl.semana[i], feitos = pl.semana.filter((x) => x.como && x.como !== 'nao').length, tot = pl.semana.filter((x) => x.fases.length).length;
  return `<h1>${esc(s.fases.length ? s.nome : 'Hoje é descanso')}</h1><p class="mut">${s.dia}, ${dm(new Date())}</p>${s.fases.length ? cartao(s, i) : `<div class="card"><p>${esc(s.porque)}</p></div>`}<div class="card"><h2>${feitos} de ${tot} treinos feitos</h2><div class="barra" style="margin-top:12px;height:10px;border-radius:5px"><i style="width:${tot ? feitos / tot * 100 : 0}%;background:#12a594"></i></div></div>`;
}
const cartao = (s, i) => `<div class="card">${grafico(s)}${legenda(s)}</div><button class="btn" data-a="abrir" data-i="${i}">${s.como ? 'Ver treino' : 'Ver treino completo'}</button><div class="card"><h2>Por que este treino</h2><p class="mut">${esc(s.porque)}</p></div>`;

function proxima() {
  const t = G.plano.semana.filter((s) => s.fases.length), r = t.filter((s) => s.como).length, pode = r * 2 >= t.length || idxHoje() > 6;
  return pode ? `<button class="btn azul" data-a="proxima" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Montando, leva até 1 minuto...' : 'Montar a próxima semana'}</button>` : `<p class="mut peq" style="text-align:center">Marque como foi em pelo menos metade dos treinos para liberar a próxima semana.</p>`;
}
function telaPlanilha() {
  const pl = G.plano, h = idxHoje(), ini = data(pl.inicio), tot = T.totalSemana(pl.semana);
  return `<h1>Semana ${pl.n}</h1><p class="mut">${dm(ini)} a ${dm(mais(ini, 6))}, ${Math.floor(tot / 60)}h${String(tot % 60).padStart(2, '0')} de treino</p>
${pl.resumo ? `<div class="card"><h2>${pl.ia ? 'Seu técnico diz' : 'O que mudou'}</h2><p class="mut">${esc(pl.resumo)}</p></div>` : ''}${pl.aviso ? `<div class="card info peq">${esc(pl.aviso)}</div>` : ''}
<div class="card" style="padding:8px 14px">${pl.semana.map((s, i) => `<button class="dia ${i === h ? 'hoje' : s.como && s.como !== 'nao' ? 'feito' : ''}" data-a="abrir" data-i="${i}" ${s.fases.length ? '' : 'disabled'}><span class="bola">${s.dia[0]}</span><span><strong>${esc(s.nome)}</strong><small>${s.como ? COMO[s.como] : s.dia}</small></span>${s.fases.length ? `<svg aria-hidden="true" width="58" height="26">${perfil(s.fases, 58, 26, s.fases.length > 12 ? .5 : 1.5, 2.5)}</svg><b>${T.minutos(s)} min</b>` : '<span></span><span></span>'}</button>`).join('')}</div>${proxima()}`;
}
function telaTreino() {
  const s = G.plano.semana[dia], j = []; // junta repetições iguais seguidas só na leitura
  s.fases.forEach((f) => j.push(f));
  return `<div class="topo"><button class="volta" data-a="ir" data-t="planilha" aria-label="Voltar"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button></div><h1>${esc(s.nome)}</h1><p class="mut">${s.dia}, ${T.minutos(s)} minutos</p>
<div class="card">${grafico(s, 150)}</div><div class="card">${j.map((f) => `<div class="faixa"><i style="background:${COR[f.zona]}"></i><span><strong style="font-weight:600">${esc(f.nome)}</strong><br><span class="mut peq">${esc(T.alvo(f.zona, G.perfil))}</span></span><b>${f.min} min</b></div>`).join('')}</div>
<h2 style="margin-top:8px">Como foi?</h2><div class="quad dois">${Object.entries(COMO).map(([k, n]) => `<button data-a="como" data-v="${k}" aria-pressed="${s.como === k}">${n}</button>`).join('')}</div>
${s.como && s.como !== 'nao' ? `<div class="ops"><button data-a="dor" aria-pressed="${!!s.dor}">Senti dor neste treino</button></div><textarea class="texto" maxlength="200" data-t="nota" placeholder="Quer contar algo? Sono, calor, falta de tempo...">${esc(s.nota)}</textarea>` : ''}
${s.dor ? '<div class="card alerta peq">Dor forte, que piora ou não passa: pare e procure um profissional. Dor no peito, desmaio ou falta de ar: ligue 192.</div>' : ''}
<div class="fim">${s.como ? '<button class="btn" data-a="salvarTreino">Salvar</button>' : '<button class="btn claro" data-a="furou">Não vou conseguir neste dia</button>'}</div>`;
}

// ---------- ajustes
const sel = (k, nome, ops, rot = (x) => x) => `<label class="campo">${nome}<select data-s="${k}">${ops.map((o) => `<option value="${esc(o)}" ${String(G.perfil[k]) === String(o) ? 'selected' : ''}>${esc(rot(o))}</option>`).join('')}</select></label>`;
function faixas() {
  const p = G.perfil, beta = (p.remedio || []).includes('Betabloqueador');
  if (beta) return '<div class="card"><h2>Suas faixas de batimento</h2><p class="mut">Seu remédio segura a frequência, então faixa de batimento não serve para você. Use a sensação de esforço.</p></div>';
  return `<div class="card"><h2>Suas faixas de batimento</h2><p class="mut peq">${valor(p.fcmax) ? 'Pelo seu máximo medido, ' + T.fcMax(p) : `Máximo estimado: ${T.fcMax(p)}. A conta popular, 220 menos a idade, daria ${220 - p.idade}. As duas podem errar 10 batimentos ou mais`}.</p><div style="margin-top:8px">${T.zonasFC(p).map((z) => `<div class="faixa"><i style="background:${COR[z.z]}"></i><span><strong style="font-weight:600">${z.z}. ${z.nome}</strong><br><span class="mut peq">${T.alvo(z.z, { ...p, modo: '' })}</span></span><b>${z.de} a ${z.ate}</b></div>`).join('')}</div></div>`;
}
function telaAjustes() {
  const p = G.perfil, bike = p.esporte === 'Ciclismo', l = passos(p), o = (k) => l.find((x) => x.k === k).o;
  return `<h1>Ajustes</h1><p class="mut">${esc(conta.email)}</p>${conta.confirmado ? '' : '<div class="card info"><h2>Confirme seu e-mail</h2><p class="peq">A IA só personaliza a planilha depois disso. Veja também o spam.</p><button class="link" data-a="reenviar">Enviar o link de novo</button></div>'}
<h2 style="margin-top:8px">Seu corpo</h2><div class="pilha">${[['peso', 'Peso', 'kg'], ['altura', 'Altura', 'cm'], ['idade', 'Idade', 'anos'], ['fcrep', 'Batimento em repouso', 'bpm'], ['fcmax', 'Batimento máximo medido', 'bpm'], bike ? ['ftp', 'FTP', 'W'] : ['t5k', '5 km em', 'min']].map((n) => campoNum(p, n)).join('')}</div>
<div id="faixas">${faixas()}</div>
<h2 style="margin-top:8px">Seu treino</h2><div class="pilha">${sel('tipo', 'Tipo', o('tipo'))}${sel('meta', 'Objetivo', o('meta'))}${sel('prazo', 'Prazo', o('prazo'))}${sel('modo', 'Planilha por', MODOS(p))}${sel('dias', 'Treinos por semana', [2, 3, 4, 5, 6])}${sel('tempo', 'Tempo por treino', TEMPOS, nTempo)}</div>
<h2 style="margin-top:8px">Sobre você</h2><textarea class="texto" maxlength="1000" data-t="historia" aria-label="Sua história">${esc(p.historia)}</textarea>
<button class="btn" data-a="salvarAjustes">Salvar</button><p class="mut peq" style="text-align:center">O que você mudar entra na próxima planilha.</p>
<button class="btn claro" data-a="refazer" data-p="saude">Saúde, remédios e dores</button><button class="btn claro" data-a="trocar">Trocar de esporte</button>
<button class="btn claro" data-a="sair">Sair</button><a class="link" href="/privacidade.html" target="_blank">Privacidade</a><button class="btn perigo" data-a="apagar">${confirmaApagar ? 'Toque de novo para apagar tudo, sem volta' : 'Apagar minha conta e meus dados'}</button>`;
}
let confirmaApagar = false;

// ---------- entrada
function telaLogin() {
  const c = modoLogin === 'criar';
  return `<div style="margin:auto 0"><h1 style="font-size:60px;letter-spacing:-.03em">GIRUN</h1><p style="font-size:21px;margin-top:10px;max-width:300px">Seu técnico de ciclismo e corrida, com uma planilha feita para você.</p></div>
<form class="pilha" data-f="login"><button type="button" class="btn" data-a="google">Entrar com Google</button><p class="mut peq" style="text-align:center">ou com e-mail</p><input class="texto linha" name="e" type="email" autocomplete="email" required placeholder="Seu e-mail" aria-label="Seu e-mail"><input class="texto linha" name="s" type="password" minlength="${c ? 8 : 6}" autocomplete="${c ? 'new-password' : 'current-password'}" required placeholder="Sua senha" aria-label="Sua senha"><button class="btn claro">${c ? 'Criar minha conta' : 'Entrar'}</button></form>
<button class="link" data-a="modo">${c ? 'Já tenho conta' : 'Criar uma conta'}</button>${c ? '' : '<button class="link" data-a="senha" style="padding-top:0">Esqueci a senha</button>'}<p class="mut peq" style="text-align:center">Ao entrar, você aceita a <a href="/privacidade.html" target="_blank">política de privacidade</a>. Para maiores de 18 anos.</p>`;
}
function telaEscolha() {
  let r = ''; for (let k = 0; k < 28; k++) { const a = Math.PI / 2 + Math.PI * (k + .5) / 28; r += `M${Math.min(179, 180 + 16 * Math.cos(a + .5)).toFixed(1)} ${(180 + 16 * Math.sin(a + .5)).toFixed(1)}L${(180 + 146 * Math.cos(a)).toFixed(1)} ${(180 + 146 * Math.sin(a)).toFixed(1)}`; }
  const arco = (x, d) => `M180 ${180 - x}A${x} ${x} 0 0 ${d} 180 ${180 + x}`;
  return `<div class="divide"><button data-a="esporte" data-v="Ciclismo" style="background:#12141a">Ciclismo<small>estrada, MTB, rolo</small></button><button data-a="esporte" data-v="Corrida" style="background:#2f6bff">Corrida<small>rua, trilha, esteira</small></button><h1>Escolha seu esporte</h1><svg aria-hidden="true" viewBox="0 0 360 360" fill="none" stroke="#fff"><path d="${arco(166, 0)}" stroke="#ff9f2e" stroke-width="16"/><path d="${arco(152, 0)}" stroke-width="7"/><path d="${r}" stroke-width="1.6"/><path d="${arco(18, 0)}" stroke-width="9"/><path d="${[172, 142, 112, 82, 52].map((x) => arco(x, 1)).join('')}" stroke-width="4"/></svg></div>`;
}

const NAV = [['hoje', 'Hoje', '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19"/>'], ['planilha', 'Planilha', '<rect x="3.500" y="5" width="17" height="15.500" rx="4"/><path d="M3.500 10h17M8 2.500V6M16 2.500V6"/>'], ['ajustes', 'Ajustes', '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.800"/><circle cx="8" cy="17" r="2.800"/>']];
function desenhar() {
  const com = ['hoje', 'planilha', 'ajustes'].includes(tela);
  $app.className = com ? 'comnav' : '';
  $app.innerHTML = { login: telaLogin, escolha: telaEscolha, passo: telaPasso, resultado: telaResultado, hoje: telaHoje, planilha: telaPlanilha, treino: telaTreino, ajustes: telaAjustes }[tela]()
    + (com ? `<nav aria-label="Principal">${NAV.map(([t, n, i]) => `<button data-a="ir" data-t="${t}" ${t === tela ? 'aria-current="page"' : ''}><svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${t === tela ? 2.6 : 2}" stroke-linecap="round" stroke-linejoin="round">${i}</svg>${n}</button>`).join('')}</nav>` : '');
}
const ir = (t) => { tela = t; confirmaApagar = false; desenhar(); scrollTo(0, 0); };
function andar(d) {
  const l = passos(G.perfil), i = l.findIndex((x) => x.k === G.passo) + d;
  if (i < 0) return ir('escolha');
  if (G.soSaude && G.passo === 'dor' && d > 0) { delete G.soSaude; G.passo = 'pronto'; salvar(); return ir('resultado'); }
  if (i >= l.length) { const f = l.find((s) => !completo(G.perfil, s)); if (f) { G.passo = f.k; return ir('passo'); } salvar(); return ir('resultado'); }
  G.passo = l[i].k; salvar(); ir('passo');
}

const ACOES = {
  google: () => D.entrarGoogle().catch(erro),
  modo: () => { modoLogin = modoLogin === 'criar' ? 'entrar' : 'criar'; desenhar(); },
  senha: () => { const e = $app.querySelector('[name=e]').value.trim(); if (!e) return avisar('Escreva seu e-mail acima e toque de novo.'); D.novaSenha(e).then(() => avisar('Se houver conta, o link chega no seu e-mail.')).catch(erro); },
  esporte: (b) => { const v = b.dataset.v, p = G.perfil; if (p.esporte !== v) for (const k of ['tipo', 'meta', 'base', 'ftp', 't5k', 'dor', 'onde', 'aparelho', 'modo']) delete p[k]; p.esporte = v; G.passo = 'tipo'; salvar(); ir('passo'); },
  op: (b) => {
    const p = G.perfil, s = passos(p).find((x) => x.k === G.passo), v = b.dataset.v;
    if (['saude', 'remedio'].includes(s.k)) delete p.liberado;
    if (!s.v) { if (s.k === 'tipo' && p.tipo !== v) delete p.meta; p[s.k] = v; return andar(1); }
    const a = p[s.k] || []; p[s.k] = a.includes(v) ? a.filter((x) => x !== v) : SOZINHAS.includes(v) ? [v] : [...a.filter((x) => !SOZINHAS.includes(x)), v]; desenhar();
  },
  rot: (b) => { G.perfil[b.dataset.k] = Number(b.dataset.v); desenhar(); },
  voltar: () => andar(-1), pular: () => { const s = passos(G.perfil).find((x) => x.k === G.passo); (s.n || []).forEach(([k]) => delete G.perfil[k]); andar(1); },
  seguir: () => { const s = passos(G.perfil).find((x) => x.k === G.passo); if (s.s) G.perfil.consentiuEm = new Date().toISOString(); andar(1); },
  voltarfim: () => { if (G.plano) return ir('ajustes'); G.passo = 'modo'; ir('passo'); },
  liberado: () => { G.perfil.liberado = true; salvar(); desenhar(); },
  montar: () => montar(G.plano), proxima: () => montar(G.plano),
  ir: (b) => ir(b.dataset.t), abrir: (b) => { dia = Number(b.dataset.i); ir('treino'); },
  como: (b) => { const s = G.plano.semana[dia]; s.como = b.dataset.v; if (s.como === 'nao') { delete s.dor; delete s.nota; } desenhar(); },
  dor: () => { const s = G.plano.semana[dia]; s.dor = !s.dor; desenhar(); },
  salvarTreino: async () => { if (await salvar()) { avisar('Anotado. Isso entra na sua próxima semana.'); ir('planilha'); } },
  furou: async () => { const r = T.remarcar(G.plano.semana, dia); if (!r) return; G.plano.semana = r.semana; if (await salvar()) { avisar(r.para ? `Pronto. Passei para ${r.para.toLowerCase()}.` : 'Sem problema. Não há outro dia livre, então seguimos sem ele.'); ir('planilha'); } },
  salvarAjustes: async () => { const p = G.perfil; if (!(valor(p.idade) >= 18 && valor(p.peso) >= 30 && valor(p.altura) >= 120)) return avisar('Confira idade, peso e altura.'); if (await salvar()) avisar('Salvo.'); },
  refazer: (b) => { G.passo = b.dataset.p; G.soSaude = true; ir('passo'); }, trocar: () => ir('escolha'),
  reenviar: () => D.reenviar().then(() => avisar('Link enviado.')).catch(erro),
  sair: () => D.sair(),
  apagar: async () => { if (!confirmaApagar) { confirmaApagar = true; return desenhar(); } try { await D.apagarTudo(); avisar('Conta e dados apagados.'); } catch (e) { confirmaApagar = false; desenhar(); erro(e); } }
};
$app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACOES[b.dataset.a]?.(b); });
$app.addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target), m = String(f.get('e')).trim(), s = String(f.get('s')); (modoLogin === 'criar' ? D.criar(m, s) : D.entrar(m, s)).catch(erro); });
$app.addEventListener('input', (e) => {
  const d = e.target.dataset, p = G?.perfil;
  if (d.n) { p[d.n] = e.target.value.replace(/[^\d.,]/g, ''); const f = document.getElementById('faixas'); if (f && valor(p.idade) >= 18) f.innerHTML = faixas(); }
  if (d.t === 'historia') { p.historia = e.target.value.slice(0, 1000); const c = document.getElementById('conta'); if (c) c.textContent = p.historia.length + ' de 1000 letras'; }
  if (d.t === 'nota') G.plano.semana[dia].nota = e.target.value.slice(0, 200);
  if (d.tr) { const [i, k] = d.tr.split(','); p.treinos[i][k] = e.target.value; const s = document.getElementById('soma'); if (s) s.innerHTML = soma(p); }
  if (tela === 'passo') { const s = passos(p).find((x) => x.k === G.passo), b = $app.querySelector('[data-a=seguir]'); if (b) b.disabled = !completo(p, s); }
});
$app.addEventListener('change', (e) => { const k = e.target.dataset.s; if (!k) return; const v = e.target.value; G.perfil[k] = ['dias', 'tempo'].includes(k) ? Number(v) : v; if (k === 'tipo') { G.perfil.meta = passos(G.perfil).find((x) => x.k === 'meta').o[0]; desenhar(); } });

D.aoMudar(async (u) => {
  conta = u;
  if (!u) { G = null; modoLogin = 'entrar'; return ir('login'); }
  try { G = await D.ler(); } catch (e) { console.error(e.code || e); $app.innerHTML = '<div class="card" style="margin:auto 0"><h1>Não consegui abrir seus dados</h1><p class="mut">Confira a internet e recarregue a página.</p></div>'; return; }
  if (!G) G = vazio();
  ir(G.plano ? 'hoje' : !G.perfil.esporte ? 'escolha' : passos(G.perfil).some((s) => s.k === G.passo) ? 'passo' : 'escolha');
});
