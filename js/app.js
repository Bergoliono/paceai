import * as D from './dados.js';
import * as T from './treino.js';
import { NOME } from './marca.js';
import { CICLISTA, CORREDOR } from './figuras.js';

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
    { k: 'prazo', t: 'prazo', q: 'Para quando?', a: 'Com a data da prova, a planilha é contada de trás para frente, com o descanso no lugar certo.', o: PRAZOS },
    { k: 'corpo', t: 'numeros', q: 'Seu corpo hoje', a: 'Dá para mudar depois, em Ajustes.', n: [['idade', 'Idade', 'anos', 18, 100], ['peso', 'Peso', 'kg', 30, 250], ['altura', 'Altura', 'cm', 120, 230]] },
    { k: 'hoje', q: 'Quanto você treina hoje?', a: 'Pense nos últimos 3 meses, em qualquer esporte.', o: ['Estou parado', '1 a 2 vezes por semana', '3 a 4 vezes por semana', '5 vezes ou mais'] },
    p.hoje !== 'Estou parado' && { k: 'volta', q: 'Há quanto tempo treina sem parar?', a: 'Conte desde a última vez que ficou mais de 1 mês sem treinar.', o: ['Estou voltando agora', 'Menos de 1 mês', '1 a 3 meses', '3 a 6 meses', 'Mais de 6 meses'] },
    (p.hoje === 'Estou parado' || (p.volta && p.volta !== 'Mais de 6 meses')) && { k: 'pausa', q: p.hoje === 'Estou parado' ? 'Há quanto tempo está parado?' : 'E antes, quanto tempo ficou parado?', a: 'Isso decide quando entra o primeiro treino forte.', o: ['Menos de 1 mês', '1 a 6 meses', '6 meses a 2 anos', 'Mais de 2 anos', 'É minha primeira vez'] },
    p.hoje !== 'Estou parado' && { k: 'treinos', t: 'treinos', q: 'Seus últimos 5 treinos', a: 'Pode ser aproximado. É daqui que sai a sua carga inicial.' },
    p.hoje !== 'Estou parado' && T.resumoTreinos(p) && { k: 'semanaNormal', q: 'Foram treinos normais para você?', a: 'Férias, doença ou prova mudam a conta.', o: ['Sim, é o meu normal', 'Não, treinei menos', 'Não, treinei mais'] },
    { k: 'base', q: bike ? 'Quanto pedala sem parar?' : 'Quanto corre sem parar?', a: 'Em ritmo confortável, dando para conversar.', o: bike ? ['Ainda não pedalo', 'Até 1 hora', 'Até 2 horas', 'Até 3 horas', 'Mais de 3 horas'] : ['Ainda não corro', 'Até 2 km', 'Até 5 km', 'Até 10 km', 'Mais de 10 km'] },
    bike ? { k: 'marca', t: 'numeros', livre: true, quando: true, q: 'Sabe o seu FTP?', a: 'É a potência que você segura por cerca de 1 hora. Vale o de hoje ou o que você já teve. Se não souber, pule.', n: [['ftp', 'FTP', 'W', 50, 500]] }
      : { k: 'marca', t: 'numeros', livre: true, quando: true, q: 'Seu tempo nos 5 km?', a: 'Em minutos. Vale o de hoje ou o que você já fez. Se não souber, pule.', n: [['t5k', '5 km em', 'min', 12, 80]] },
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
const PRAZOS = ['Sem data marcada', 'Em 2 meses', 'Em 3 a 4 meses', 'Em 6 meses ou mais'], MARCADA = 'Data marcada';
const okProva = (x) => T.ehData(x) && T.difDias(T.hojeISO(), x) >= 1 && T.difDias(T.hojeISO(), x) <= 730;
const dataBR = (x) => data(x).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: data(x).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }).replace(/^./, (c) => c.toUpperCase());
const dias = (n) => (n === 1 ? '1 dia' : n + ' dias'), semanas = (n) => (n === 1 ? '1 semana' : n + ' semanas');
function contagem(p) {
  if (!p.prova) return '<h2>Tem data?</h2><p>Coloque acima. Dá para mudar depois, em Ajustes.</p>';
  if (!okProva(p.prova)) return '<h2>Confira a data</h2><p>Ela precisa ser de amanhã em diante, em até 2 anos.</p>';
  const f = T.difDias(T.hojeISO(), p.prova), d = T.semanasDescanso(p) * 7;
  return `<h2>${f === 1 ? 'Falta 1 dia' : `Faltam ${f} dias`}</h2><p>${dataBR(p.prova)}. ${f > d + 7 ? `Treino crescendo até lá, com o descanso nos últimos ${d} dias.` : 'Está bem perto: agora o melhor é chegar descansado.'}</p>`;
}
function campoProva(p) {
  const a = T.hojeISO(), km = T.kmDaMeta(p) ? '' : `<label class="campo">Distância<span><input inputmode="decimal" autocomplete="off" placeholder="0" data-n="kmProva" value="${esc(p.kmProva)}">km</span></label>`, sub = p.esporte === 'Ciclismo' ? `<label class="campo">Subida total<span><input inputmode="numeric" autocomplete="off" placeholder="0" data-n="subidaProva" value="${esc(p.subidaProva)}">m</span></label>` : '';
  return `<label class="campo data">Data da prova<input type="date" data-d="prova" min="${T.maisDias(a, 1)}" max="${T.maisDias(a, 730)}" value="${esc(p.prova)}"></label>${km}${sub}<div class="card info" id="conta-prova">${contagem(p)}</div>`;
}
const MODOS = (p) => [p.esporte === 'Ciclismo' ? 'Potência (watts)' : 'Ritmo (min por km)', 'Batimentos (bpm)', 'Tempo e sensação'];
const SOZINHAS = ['Nada disso', 'Não tomo', 'Nenhuma', 'Nunca treinei', 'Só o celular'], TEMPOS = [30, 45, 60, 90, 120];
const LONGOS = (p) => (p.esporte === 'Ciclismo' ? [60, 90, 120, 180, 240] : [45, 60, 90, 120, 150]);
const nTempo = (m) => (m < 60 ? m + ' min' : m % 60 ? Math.floor(m / 60) + 'h30' : m / 60 + ' h');
const valor = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return n || 0; };
const okNum = (p, s) => s.n.every(([k, , , a, b]) => (s.livre && !p[k]) || (valor(p[k]) >= a && valor(p[k]) <= b));
function completo(p, s) {
  if (s.t === 'numeros') return okNum(p, s) && (!s.quando || !p[s.n[0][0]] || T.QUANDO.includes(p.marcaQuando));
  if (s.t === 'rotina') return p.dias && p.tempo && p.longo;
  if (s.t === 'prazo') return p.prova ? okProva(p.prova) : PRAZOS.includes(p.prazo);
  if (s.t) return true;
  return s.v ? (p[s.k] || []).length > 0 : s.o.includes(p[s.k]);
}
function campoNum(p, [k, nome, un]) { return `<label class="campo">${nome}<span><input inputmode="decimal" autocomplete="off" data-n="${k}" value="${esc(p[k])}">${un}</span></label>`; }
function notaQuando(p) {
  const i = T.QUANDO.indexOf(p.marcaQuando), bike = p.esporte === 'Ciclismo';
  if (i === 1) return bike ? `Vou usar ${T.marcaAtual(p, 'ftp')} W por segurança, até você fazer um teste.` : 'Vou usar um ritmo um pouco mais leve, até você fazer um teste.';
  if (i > 1) return 'Fica como sua história. Não vira alvo de treino: você começa pela sensação ou pelos batimentos, e o teste aparece em Ajustes quando a base estiver pronta.';
  return '';
}
function telaPasso() {
  const p = G.perfil, l = passos(p), i = Math.max(0, l.findIndex((x) => x.k === G.passo)), s = l[i];
  let c = '';
  if (s.o) c = `<div class="ops">${s.o.map((o) => `<button data-a="op" data-v="${esc(o)}" aria-pressed="${s.v ? (p[s.k] || []).includes(o) : p[s.k] === o}">${esc(o)}</button>`).join('')}</div>`;
  if (s.t === 'prazo') c = `<div class="pilha">${campoProva(p)}</div><h2 style="margin-top:14px">Ainda sem data certa?</h2>${c}`;
  if (s.t === 'numeros') c = `<div class="pilha">${s.n.map((n) => campoNum(p, n)).join('')}</div>${s.quando ? `<div id="quando" ${p[s.n[0][0]] ? '' : 'hidden'}><h2 style="margin:14px 0 8px">De quando é?</h2><div class="ops">${T.QUANDO.map((o) => `<button data-a="quando" data-v="${o}" aria-pressed="${p.marcaQuando === o}">${o}</button>`).join('')}</div><p class="mut peq" id="nota-quando" style="margin-top:10px">${notaQuando(p)}</p></div>` : ''}`;
  if (s.t === 'historia') c = `<textarea class="texto" style="min-height:300px" maxlength="1000" data-t="historia" aria-label="Sua história" placeholder="Ex.: pedalei na estrada por 10 anos e competi. Depois corri provas de trilha. Hoje quero voltar sem me machucar.">${esc(p.historia)}</textarea><p class="mut peq" id="conta" style="text-align:right">${(p.historia || '').length} de 1000 letras</p>`;
  if (s.t === 'treinos') c = `<div class="tr cab"><span>Data</span><span>km</span><span>minutos</span></div><div class="pilha">${p.treinos.map((t, j) => `<div class="tr"><input type="date" aria-label="Data do treino ${j + 1}" data-tr="${j},data" value="${esc(t.data)}"><input inputmode="decimal" aria-label="Km do treino ${j + 1}" placeholder="0" data-tr="${j},km" value="${esc(t.km)}"><input inputmode="numeric" aria-label="Minutos do treino ${j + 1}" placeholder="0" data-tr="${j},min" value="${esc(t.min)}"></div>`).join('')}</div><div class="card info" id="soma">${soma(p)}</div>`;
  if (s.t === 'rotina') c = `<h2>Treinos por semana</h2><div class="quad">${[2, 3, 4, 5, 6].map((n) => `<button data-a="rot" data-k="dias" data-v="${n}" aria-pressed="${p.dias === n}">${n}</button>`).join('')}</div><h2 style="margin-top:12px">Tempo por treino</h2><div class="quad">${TEMPOS.map((n) => `<button data-a="rot" data-k="tempo" data-v="${n}" aria-pressed="${p.tempo === n}">${nTempo(n)}</button>`).join('')}</div><h2 style="margin-top:12px">Treino longo, no sábado</h2><div class="quad">${LONGOS(p).map((n) => `<button data-a="rot" data-k="longo" data-v="${n}" aria-pressed="${p.longo === n}">${nTempo(n)}</button>`).join('')}</div><p class="mut peq">É o máximo que cabe. A planilha chega lá aos poucos.</p>`;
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
  const p = G.perfil, t = T.triagem(p), pc = T.prazoCurto(p), lc = T.longoCurto(p), m = T.modoReal(p), dor = (p.dor || []).filter((x) => x !== 'Nenhuma'), b = [];
  b.push(['', p.meta, `${p.idade} anos, ${p.peso} kg, ${p.altura} cm. Hoje: ${p.hoje.toLowerCase()}. Cabem ${p.dias} treinos de ${nTempo(p.tempo)}.`]);
  if (t.grave || t.cuidado) b.push(['alerta', 'Fale com seu médico antes', p.liberado ? 'Você disse que já tem a liberação. Pare e procure ajuda se sentir dor no peito, tontura ou falta de ar fora do normal.' : t.grave ? 'Pelo que você marcou, só monto a planilha depois da liberação médica.' : 'Peça a liberação dele para treinar. Até lá, sua planilha fica só com treinos leves.']);
  if (T.provaDe(p)) b.push(['info', 'Prova: ' + dataBR(p.prova).toLowerCase(), `${T.difDias(T.hojeISO(), p.prova) === 1 ? 'É amanhã' : `Faltam ${dias(T.difDias(T.hojeISO(), p.prova))}`}. Conto cada semana a partir desse dia, com ${semanas(T.semanasDescanso(p))} de descanso antes.`]);
  const vo = T.faseVolta(p); if (vo) b.push(['', vo.fase === 'adaptacao' ? 'Primeiro, a base' : 'Voltando com calma', T.textoVolta(vo)]);
  if (pc) b.push(['escuro', 'O prazo está curto', `O mais seguro são umas ${pc.pede} semanas, e ${T.provaDe(p) ? 'até a prova dá ' + semanas(pc.tem) : 'você pediu ' + pc.tem}. Sugiro uma meta menor antes, ou ir sem pressa, só para completar.`]);
  if (lc) b.push(['', 'Falta tempo para o treino longo', `O maior treino que cabe na sua rotina tem ${lc.cabe} minutos. Para esta meta, o ideal é chegar perto de ${lc.pede}. Se conseguir um dia mais livre, aumente o treino longo em Ajustes.`]);
  if (!vo && (p.antes || []).includes('Já fui atleta')) b.push(['', 'Sua história conta', 'O fôlego costuma voltar antes das articulações. Vou segurar o volume no começo.']);
  if (m === 'esforco' && !p.modo.startsWith('Tempo')) b.push(['', 'Planilha por tempo e sensação', p.modo.startsWith('Bat') ? 'Você pediu por batimentos, mas seu remédio segura a frequência.' : T.QUANDO.indexOf(p.marcaQuando) > 1 ? 'Sua marca é antiga e seria um alvo errado hoje. Começo pela sensação, e o teste para acertar suas faixas aparece em Ajustes quando a base estiver pronta.' : p.esporte === 'Ciclismo' ? 'Para usar potência preciso do seu FTP. Quando souber, coloque em Ajustes.' : 'Para usar ritmo preciso do seu tempo nos 5 km. Quando souber, coloque em Ajustes.']);
  if (dor.length) b.push(['', 'Cuidado com: ' + dor.join(', ').toLowerCase(), 'A carga sobe devagar. Dor que piora ou não passa precisa de um profissional.']);
  return `<div class="topo"><button class="volta" data-a="voltarfim" aria-label="Voltar"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button></div><h1>Foi isto que entendi</h1>${b.map(([c, h, x]) => `<div class="card ${c}"><h2>${esc(h)}</h2><p class="peq">${esc(x)}</p></div>`).join('')}
<div class="fim"><p class="mut peq" style="text-align:center">Este app orienta treinos e não substitui médico nem profissional de Educação Física.</p>${(t.grave || t.cuidado) && !p.liberado ? '<button class="btn claro" data-a="liberado">Já tenho liberação médica</button>' : ''}${t.bloqueado ? '' : `<button class="btn" data-a="montar" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Montando, leva até 1 minuto...' : 'Montar minha planilha'}</button>`}</div>`;
}

// ---------- datas e planilha
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const data = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const mais = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function inicioPlano(ant) {
  const h = new Date(), seg = mais(h, -((h.getDay() + 6) % 7)), novo = (h.getDay() + 6) % 7 <= 1 ? seg : mais(seg, 7);
  const pr = T.provaDe(G.perfil), nesta = pr && T.difDias(iso(seg), pr) >= 0 && T.difDias(iso(seg), pr) <= 6;
  if (nesta && (!ant || ant < iso(seg))) return iso(seg); // prova nesta semana: não dá para esperar segunda
  if (ant) { const dep = mais(data(ant), 7); return iso(dep > seg || iso(dep) === iso(seg) ? dep : novo); }
  return iso(novo);
}
const idxHoje = () => Math.round((data(iso(new Date())) - data(G.plano.inicio)) / 864e5);
const dm = (d) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
const AVISOS = { email: 'Confirme seu e-mail para a IA personalizar a próxima. Esta é a planilha base, segura para o seu nível.', limite: 'Você já usou as planilhas com IA do teste. Esta é a planilha base, segura para o seu nível.', regras: 'A IA ainda não foi ativada neste app. Esta é a planilha base, segura para o seu nível.', ia: 'A IA não respondeu agora. Esta é a planilha base, segura para o seu nível.', conferencia: 'A IA sugeriu algo acima do seguro para você, então usei a planilha base.' };
// refaz: troca a semana que ainda não teve nenhum treino marcado, sem avançar para a próxima.
const intacta = () => G.plano && !G.plano.semana.some((s) => s.como || s.feito) && idxHoje() <= 6;
async function montar(anterior, refaz) {
  if (ocupado) return; ocupado = true; desenhar();
  try {
    G.perfil.semanaPlano = (anterior?.n || 0) + 1;
    const maior = T.maiorRecente([...(G.planos || []), ...(anterior ? [anterior] : [])], G.perfil.treinos, T.hojeISO());
    const inicio = refaz || inicioPlano(anterior?.inicio), i = T.difDias(inicio, T.hojeISO()), desde = i > 0 && i < 7 && i > (G.perfil.prova && T.faseDa(G.perfil, inicio) === 'prova' ? 0 : 1) ? i : 0;
    if (!conta.confirmado) conta.confirmado = await D.confirmado().catch(() => false);
    const r = await fetch('/api/planilha', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await D.chave() }, body: JSON.stringify({ perfil: G.perfil, inicio, desde, maior, anterior: anterior && { semana: anterior.semana, ref: anterior.ref } }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { avisar({ entrar: 'Sua entrada expirou. Saia e entre de novo.', medico: 'Falta a liberação médica.', perfil: 'Falta preencher seus dados em Ajustes.' }[d.erro] || 'Não consegui montar agora. Tente de novo.'); return; }
    if (anterior && !refaz) G.planos = [...(G.planos || []), anterior].slice(-12);
    G.plano = { inicio, semana: d.semana, ref: d.ref, fase: d.fase || null, resumo: d.resumo || '', ia: d.ia, aviso: d.ia ? '' : AVISOS[d.aviso] || '', n: (anterior?.n || 0) + 1 };
    G.passo = 'pronto'; await salvar(); tela = 'planilha';
  } catch (e) { erro(e); } finally { ocupado = false; desenhar(); scrollTo(0, 0); }
}

// Mudou a data da prova com a semana em andamento: refaz só os dias que faltam.
function acertarSemana() {
  const pl = G.plano, h = pl ? idxHoje() : 9; if (h > 6) return false;
  const primeira = pl.n === 1, fase = T.faseDa(G.perfil, pl.inicio, primeira), calma = ['descanso', 'prova', 'volta'];
  if (!calma.includes(fase) && !calma.includes(pl.fase)) { pl.fase = fase; return false; }
  const nova = T.semanaBase(G.perfil, pl.ref || T.totalSemana(pl.semana), { inicio: pl.inicio, primeira });
  pl.semana = pl.semana.map((s, i) => (i < h || s.como ? { ...s, ...(nova[i].prova ? nova[i] : {}), prova: nova[i].prova } : nova[i])); pl.semana.forEach((s) => { if (!s.prova) delete s.prova; });
  pl.fase = fase; pl.ia = false; pl.aviso = ''; pl.resumo = 'Refiz os dias que faltam por causa da data da prova. ' + T.resumoFase(fase); return true;
}
const faltaProva = () => { const p = T.provaDe(G.perfil); return p ? T.difDias(T.hojeISO(), p) : null; };
const CORF = { base: '#6db8f5', sobe: '#2f6bff', forte: '#f08a00', leve: '#6db8f5', descanso: '#12a594', prova: '#12141a', volta: '#6db8f5' };
const hm = (m) => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
function caminhoLista(p) {
  const l = T.previsao(p, G.plano), nome = { base: 'Base', sobe: 'Subindo', forte: 'Mais forte', leve: T.exAtleta(p) ? 'Começa leve' : 'Semana leve', descanso: 'Descanso', prova: 'Prova' }; if (l.length < 2) return '';
  return `<details class="porsemana"><summary>Ver semana por semana</summary>${l.map((s) => `<div class="faixa"><i style="background:${CORF[s.fase] || '#6db8f5'}"></i><span><strong style="font-weight:600">Semana ${s.n}: ${nome[s.fase] || 'Treino'}</strong><br><span class="mut peq">${dm(data(s.inicio))}. ${s.fase === 'prova' ? 'Pouco treino e a prova' : `Longo: ${hm(s.longo)}${s.sobe ? `, ${s.sobe.toLocaleString('pt-BR')} m de subida` : ''}. ${s.zona <= 2 ? 'Só leve' : s.zona === 3 ? 'Leve e moderado' : 'Leve e um pouco de forte'}`}</span></span><b>${hm(s.total)}</b></div>`).join('')}<p class="mut peq">É uma previsão para quem cumpre os treinos. Muda com o que você contar.</p></details>`;
}
function cartaoProva() {
  const p = G.perfil, f = faltaProva(); if (f == null || f < -14) return '';
  if (f < 0) return '<div class="card info"><h2>Prova concluída</h2><p class="peq">Estas semanas são de recuperação. Quando tiver a próxima data, coloque em Ajustes.</p></div>';
  const l = T.caminho(p, G.plano.inicio, G.plano.n === 1), m = Math.max(...l.map((s) => s.tam)), tipos = ['base', 'sobe', 'forte', 'leve', 'descanso', 'prova'].filter((k) => l.some((s) => s.fase === k)), nome = { base: 'Base', sobe: 'Subindo', forte: 'Mais forte', leve: 'Leve', descanso: 'Descanso', prova: 'Prova' };
  const leg = tipos.filter((k) => k !== 'leve' || !tipos.includes('base')).map((k) => [CORF[k], k === 'base' && tipos.includes('leve') ? 'Base e semanas leves' : nome[k]]);
  return `<div class="card"><h2>${f === 0 ? 'A prova é hoje' : f === 1 ? 'A prova é amanhã' : `Faltam ${f} dias para a prova`}</h2><p class="mut peq">${dataBR(p.prova)}</p>${l.length > 1 ? `<div class="caminho" role="img" aria-label="${semanas(l.length)} até a prova: ${esc(l.map((s) => nome[s.fase]).join(', '))}">${l.map((s) => `<i style="height:${Math.max(8, s.tam / m * 84)}px;background:${CORF[s.fase]}"></i>`).join('')}</div><div class="cores">${leg.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div><p class="mut peq">Cada barra é uma semana.</p>` : ''}${f > 0 ? caminhoLista(p) : ''}</div>`;
}
const DICAS = ['Coma o que você já está acostumado.', 'Nada novo hoje: roupa, tênis e gel só os já testados.', 'Comece mais devagar do que a vontade pede.', 'Dor no peito, tontura ou falta de ar fora do normal: pare e peça ajuda.'];
const cartaoDia = (s, i) => `<div class="card escuro"><h2>${esc(s.nome)}</h2><p>${esc(s.porque)}</p></div><div class="card"><h2>Antes da largada</h2>${DICAS.map((d) => `<p class="mut">${d}</p>`).join('')}</div>${s.como ? '' : `<button class="btn" data-a="iniciar" data-i="${i}">${PLAY}Gravar a prova</button>`}<button class="btn claro" data-a="abrir" data-i="${i}">Contar como foi</button>`;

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
  if (i < 0) { const f = pl.semana.findIndex((s) => s.fases.length || s.prova), s = pl.semana[f]; return `<h1>Começa ${dm(data(pl.inicio))}</h1><p class="mut">Seu primeiro treino é ${pl.semana[f].dia.toLowerCase()}.</p>${s.prova ? cartaoDia(s, f) : cartao(s, f)}`; }
  if (i > 6) return `<h1>Semana encerrada</h1><p class="mut">Conte como foi e eu monto a próxima.</p>${proxima()}`;
  const s = pl.semana[i], feitos = pl.semana.filter((x) => x.como && x.como !== 'nao').length, tot = pl.semana.filter((x) => x.fases.length).length;
  return `<h1>${esc(s.prova || s.fases.length ? s.nome : 'Hoje é descanso')}</h1><p class="mut">${s.dia}, ${dm(new Date())}</p>${s.prova ? cartaoDia(s, i) : s.fases.length ? cartao(s, i) : `<div class="card"><p>${esc(s.porque)}</p></div>`}${faltaProva() > 0 ? `<button class="card linha" data-a="ir" data-t="planilha"><h2>${faltaProva() === 1 ? 'A prova é amanhã' : `Faltam ${faltaProva()} dias para a prova`}</h2><p class="mut peq">${T.FASES[pl.fase] ? T.FASES[pl.fase][0] : 'Ver a planilha'}</p></button>` : ''}<div class="card"><h2>${feitos} de ${tot} treinos feitos</h2><div class="barra" style="margin-top:12px;height:10px;border-radius:5px"><i style="width:${tot ? feitos / tot * 100 : 0}%;background:#12a594"></i></div></div>`;
}
const cartao = (s, i) => `<div class="card">${grafico(s)}${legenda(s)}</div>${s.como ? '' : `<button class="btn" data-a="iniciar" data-i="${i}">${PLAY}Iniciar treino</button>`}<button class="btn claro" data-a="abrir" data-i="${i}">Ver passo a passo</button><div class="card"><h2>Por que este treino</h2><p class="mut">${esc(s.porque)}</p></div>`;

function proxima() {
  const t = G.plano.semana.filter((s) => s.fases.length), r = t.filter((s) => s.como).length, pode = r * 2 >= t.length || idxHoje() > 6;
  return pode ? `<button class="btn azul" data-a="proxima" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Montando, leva até 1 minuto...' : 'Montar a próxima semana'}</button>` : `<p class="mut peq" style="text-align:center">Marque como foi em pelo menos metade dos treinos para liberar a próxima semana.</p>${intacta() ? `<button class="btn claro" data-a="refazSemana" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Montando, leva até 1 minuto...' : 'Refazer esta semana'}</button>` : ''}`;
}
function telaPlanilha() {
  const pl = G.plano, h = idxHoje(), ini = data(pl.inicio), tot = T.totalSemana(pl.semana);
  return `<h1>Semana ${pl.n}</h1><p class="mut">${dm(ini)} a ${dm(mais(ini, 6))}, ${Math.floor(tot / 60)}h${String(tot % 60).padStart(2, '0')} de treino</p>
${pl.resumo ? `<div class="card"><h2>${pl.ia ? 'Seu técnico diz' : pl.n === 1 ? 'Sua semana' : 'O que mudou'}</h2><p class="mut">${esc(pl.resumo)}</p></div>` : ''}${pl.aviso ? `<div class="card info peq">${esc(pl.aviso)}</div>` : ''}
${cartaoProva()}<div class="card" style="padding:8px 14px">${pl.semana.map((s, i) => `<button class="dia ${i === h ? 'hoje' : s.como && s.como !== 'nao' ? 'feito' : ''}" data-a="abrir" data-i="${i}" ${s.fases.length || s.prova ? '' : 'disabled'}><span class="bola">${s.dia[0]}</span><span><strong>${esc(s.nome)}</strong><small>${s.como ? COMO[s.como] : s.dia}</small></span>${s.fases.length ? `<svg aria-hidden="true" width="58" height="26">${perfil(s.fases, 58, 26, s.fases.length > 12 ? .5 : 1.5, 2.5)}</svg><b>${T.minutos(s)} min</b>` : s.prova ? '<span class="etq">Prova</span>' : '<span></span><span></span>'}</button>`).join('')}</div>${proxima()}`;
}
const alvoDe = (s, f) => (s.teste && f.zona === 4 ? 'Seu máximo, por igual' : T.alvo(f.zona, G.perfil));
function telaTreino() {
  const s = G.plano.semana[dia], j = s.fases;
  return `<div class="topo"><button class="volta" data-a="ir" data-t="planilha" aria-label="Voltar"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button></div><h1>${esc(s.nome)}</h1><p class="mut">${s.dia}${s.prova ? '' : `, ${T.minutos(s)} minutos${s.sobe ? `, cerca de ${s.sobe.toLocaleString('pt-BR')} m de subida` : ''}`}</p>
${s.prova ? `<div class="card"><h2>Antes da largada</h2>${DICAS.map((d) => `<p class="mut">${d}</p>`).join('')}</div>` : `<div class="card">${grafico(s, 150)}</div>`}<div class="card" ${s.prova ? 'hidden' : ''}>${j.map((f) => `<div class="faixa"><i style="background:${COR[f.zona]}"></i><span><strong style="font-weight:600">${esc(f.nome)}</strong><br><span class="mut peq">${esc(alvoDe(s, f))}</span></span><b>${f.min} min</b></div>`).join('')}</div>
${T.abastecer(G.perfil, s) ? `<div class="card info"><h2>Para não quebrar</h2><p class="peq">${esc(T.abastecer(G.perfil, s))}</p></div>` : ''}${s.feito ? `<div class="card"><h2>O que você fez</h2><p class="mut">${feitoTxt(s)}</p></div>` : s.como ? '' : `<button class="btn" data-a="iniciar" data-i="${dia}">${PLAY}${s.prova ? 'Gravar a prova' : 'Iniciar treino'}</button>`}
<h2 style="margin-top:8px">Como foi?</h2><div class="quad dois">${Object.entries(COMO).map(([k, n]) => `<button data-a="como" data-v="${k}" aria-pressed="${s.como === k}">${n}</button>`).join('')}</div>
${s.como && s.como !== 'nao' ? `<div class="ops"><button data-a="dor" aria-pressed="${!!s.dor}">Senti dor neste treino</button></div><textarea class="texto" maxlength="200" data-t="nota" placeholder="Quer contar algo? Sono, calor, falta de tempo...">${esc(s.nota)}</textarea>` : ''}
${s.teste && s.como && s.como !== 'nao' ? campoTeste(s) : ''}${s.dor ? '<div class="card alerta peq">Dor forte, que piora ou não passa: pare e procure um profissional. Dor no peito, desmaio ou falta de ar: ligue 192.</div>' : ''}
<div class="fim">${s.como ? '<button class="btn" data-a="salvarTreino">Salvar</button>' : s.prova ? '' : '<button class="btn claro" data-a="furou">Não vou conseguir neste dia</button>'}</div>`;
}

// ---------- gravação
const PLAY = '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.500.860l12-7.500a1 1 0 0 0 0-1.720l-12-7.500A1 1 0 0 0 7 4.500z"/></svg>';
const v1 = (x, c = 1) => x.toFixed(c).replace('.', ',');
const hms = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600); return h ? h + ':' + T.mmss(s % 3600).padStart(5, '0') : T.mmss(s); };
const feitoTxt = (s) => `${hms(s.feito.seg)} de treino${s.feito.km ? `, ${v1(s.feito.km, 2)} km` : ''}${s.feito.km > .2 ? (G.perfil.esporte === 'Ciclismo' ? `, média de ${v1(s.feito.km / (s.feito.seg / 3600))} km/h` : `, média de ${T.mmss(s.feito.seg / s.feito.km)} por km`) : ''}.`;
let R = null, relogio, gps, trava, som, confirmaFim = false;
const CHAVE = 'gravacao';
const guarda = () => { try { R ? localStorage.setItem(CHAVE, JSON.stringify({ ...R, uid: conta.email })) : localStorage.removeItem(CHAVE); } catch {} };
const corrido = () => (R.pausado || Date.now()) - R.inicio - R.parado; // ms, pelo relógio: não atrasa com a tela apagada
async function acordado() { try { trava = await navigator.wakeLock?.request('screen'); } catch {} }
function bip(n) { try { navigator.vibrate?.(n > 1 ? [300, 120, 300] : 200); for (let i = 0; i < n; i++) { const o = som.createOscillator(), g = som.createGain(), t = som.currentTime + i * .25; o.frequency.value = 880; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(som.destination); o.start(t); o.stop(t + .2); } } catch {} }
function ligar() {
  try { som ||= new AudioContext(); som.resume(); } catch {}
  acordado(); clearInterval(relogio); relogio = setInterval(tique, 500);
  const casa = (G.perfil.onde || []).every((x) => ['Rolo em casa', 'Esteira'].includes(x)) && (G.perfil.onde || []).length;
  if (casa) R.sinal = 'Treino em casa, sem GPS';
  else if (!navigator.geolocation) R.sinal = 'Este aparelho não tem GPS';
  else gps = navigator.geolocation.watchPosition((p) => { if (!R || R.pausado) return; R.g = T.pontoGPS(R.g, { lat: p.coords.latitude, lon: p.coords.longitude, erro: p.coords.accuracy, t: p.timestamp }, G.perfil.esporte); R.sinal = p.coords.accuracy > 35 ? 'Sinal de GPS fraco' : ''; }, (e) => { if (R) R.sinal = e.code === 1 ? 'Sem permissão de localização. Só o tempo será contado' : 'Procurando GPS'; }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
}
function parar() { clearInterval(relogio); if (gps != null) navigator.geolocation?.clearWatch(gps); gps = null; trava?.release?.().catch(() => {}); trava = null; }
function comecar() { R = { dia, plano: G.plano.inicio, inicio: Date.now(), parado: 0, pausado: 0, pulo: 0, fase: 0, g: { m: 0, ms: 0 }, sinal: 'Procurando GPS' }; confirmaFim = false; guarda(); ligar(); ir('gravar'); }
function retomar() {
  let r; try { r = JSON.parse(localStorage.getItem(CHAVE)); } catch {}
  if (!r || r.uid !== conta.email || r.plano !== G.plano.inicio || Date.now() - r.inicio > 12 * 36e5) { R = null; guarda(); return false; }
  R = { ...r, g: { ...r.g, ult: null } }; if (!R.pausado) R.pausado = Date.now(); dia = R.dia; ligar(); ir('gravar'); avisar('Seu treino estava aberto. Toque em continuar.'); return true;
}
function pausar() { if (R.pausado) { R.parado += Date.now() - R.pausado; R.pausado = 0; acordado(); som?.resume(); } else R.pausado = Date.now(); R.g = { ...R.g, ult: null, ms: 0 }; confirmaFim = false; guarda(); desenhar(); }
function proximaFase() { const f = T.faseEm(G.plano.semana[dia].fases, corrido() / 1000 + R.pulo); R.pulo += f.falta; tique(); }
async function encerrar() {
  if (!confirmaFim) { confirmaFim = true; return desenhar(); }
  const seg = Math.round(corrido() / 1000), km = Math.round(R.g.m / 10) / 100, s = G.plano.semana[dia];
  parar(); R = null; confirmaFim = false; guarda();
  if (seg < 60) { avisar('Menos de 1 minuto. Não guardei.'); return ir('treino'); }
  s.feito = { seg, km }; s.como ||= 'ok'; await salvar(); ir('treino'); avisar('Treino guardado. Como foi?');
}
let nGuarda = 0;
function tique() {
  if (!R || tela !== 'gravar') return;
  const f = T.faseEm(G.plano.semana[dia].fases, corrido() / 1000 + R.pulo);
  if (f.i !== R.fase) { const fs = G.plano.semana[dia].fases; R.fase = f.i; bip(!fs[f.i] || fs[f.i].zona >= 4 ? 2 : 1); guarda(); return desenhar(); }
  if (++nGuarda % 10 === 0) guarda();
  pintar(f);
}
const ANEL = 2 * Math.PI * 139;
function pintar(f) {
  const $ = (i) => document.getElementById(i), seg = corrido() / 1000, livre = f.i >= G.plano.semana[dia].fases.length; if (!$('resta')) return;
  $('resta').textContent = livre ? hms(seg) : T.mmss(Math.ceil(f.falta)); $('anel').style.strokeDasharray = `${livre ? ANEL : ANEL * f.falta / f.dura} 900`;
  $('total').textContent = hms(seg); $('km').textContent = v1(R.g.m / 1000, 2);
  $('vel').textContent = G.perfil.esporte === 'Ciclismo' ? v1(R.g.ms * 3.6) : R.g.ms > .8 ? T.mmss(1000 / R.g.ms) : '--'; $('sinal').textContent = R.sinal || 'GPS ligado';
}
const CLARO = { 1: '#6db8f5', 2: '#6f9bff', 3: '#35c7b5', 4: '#ff9f2e', 5: '#ff6b62' };
function telaGravar() {
  const s = G.plano.semana[dia], f = T.faseEm(s.fases, corrido() / 1000 + R.pulo), a = s.fases[f.i], p = s.fases[f.i + 1], cor = R.pausado ? '#8a91a0' : a ? CLARO[a.zona] : '#35c7b5', tot = T.minutos(s);
  const bola = (n, ac, d, g) => `<div><button class="bola ${g ? 'g' : ''}" data-a="${ac}" aria-label="${n}"><svg aria-hidden="true" width="${g ? 36 : 25}" height="${g ? 36 : 25}" viewBox="0 0 24 24" fill="currentColor">${d}</svg></button>${n}</div>`;
  return `<div class="topo" style="align-items:center"><h1 style="font-size:28px">${esc(R.pausado ? 'Pausado' : a ? a.nome : s.prova ? 'Prova' : 'Treino completo')}</h1>${a ? `<span class="selo" style="background:${cor}">${NZ[a.zona - 1]}</span>` : ''}</div>
<div class="anel"><svg viewBox="0 0 304 304" fill="none" aria-hidden="true"><circle cx="152" cy="152" r="139" stroke="#232833" stroke-width="22"/><circle id="anel" cx="152" cy="152" r="139" stroke="${cor}" stroke-width="22" stroke-linecap="round" transform="rotate(-90 152 152)"/></svg><div><b id="resta"></b><span>${esc(p ? `depois, ${p.nome.toLowerCase()}, ${p.min} min` : a ? 'última parte' : s.prova ? 'boa prova!' : 'pode encerrar')}</span></div></div>
<div class="alvo"><span>Seu alvo</span><strong>${esc(a ? alvoDe(s, a) : s.prova ? 'Comece com calma' : 'Solte as pernas e beba água')}</strong></div>
<div class="tres"><div><b id="vel"></b>${G.perfil.esporte === 'Ciclismo' ? 'km/h' : 'min por km'}</div><div><b id="km"></b>km</div><div><b id="total"></b>total</div></div>
<div class="fases" aria-hidden="true">${s.fases.map((x, i) => `<i style="flex:${x.min} 1 0;height:${ALT[x.zona] * 100}%;background:${i > f.i ? '#3a404d' : CLARO[x.zona]};${tot > 60 && x.min < 2 ? 'min-width:2px' : ''}"></i>`).join('')}</div>
<p id="sinal" class="peq" style="text-align:center;color:#a9afbc"></p>
<div class="tres botoes">${bola(confirmaFim ? 'Confirmar fim' : 'Encerrar', 'encerrar', '<rect x="5" y="5" width="14" height="14" rx="4"/>')}${bola(R.pausado ? 'Continuar' : 'Pausar', 'pausar', R.pausado ? '<path d="M7 4.500v15a1 1 0 0 0 1.500.860l12-7.500a1 1 0 0 0 0-1.720l-12-7.500A1 1 0 0 0 7 4.500z"/>' : '<rect x="5.500" y="4" width="4.500" height="16" rx="2.200"/><rect x="14" y="4" width="4.500" height="16" rx="2.200"/>', 1)}${a ? bola('Próxima', 'fase', '<path d="M4 5.500v13a1 1 0 0 0 1.500.800L15 13v5.500a1.200 1.200 0 0 0 1.200 1.200h1.600a1.200 1.200 0 0 0 1.200-1.200v-13a1.200 1.200 0 0 0-1.200-1.200h-1.600A1.200 1.200 0 0 0 15 5.500V11L5.500 4.700A1 1 0 0 0 4 5.500z"/>') : '<div></div>'}</div>`;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && R && !R.pausado) { acordado(); tique(); } });

// ---------- evolução
function telaEvolucao() {
  const e = T.evolucao([...(G.planos || []), G.plano]);
  if (!e.treinos.length) return '<h1>Evolução</h1><div class="card"><h2>Ainda sem treinos</h2><p class="mut">Quando você terminar o primeiro, ele aparece aqui.</p></div>';
  const l = e.semanas.slice(-8), max = Math.max(...l.map((s) => Math.max(s.plano, s.feito))), h = (m) => m < 60 ? m + ' min' : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
  return `<h1>Evolução</h1><div class="tres placas">${[[h(e.min), 'de treino'], [e.km ? v1(e.km) : '--', 'km gravados'], [e.treinos.length, e.treinos.length > 1 ? 'treinos' : 'treino']].map(([a, b]) => `<div class="card"><b>${a}</b>${b}</div>`).join('')}</div>
<div class="card"><h2>Tempo por semana</h2><div class="semanas">${l.map((s) => `<div role="img" aria-label="Semana ${s.n}: ${h(s.feito)} feitos de ${h(s.plano)}"><span>${h(s.feito)}</span><i style="height:${Math.max(6, Math.max(s.plano, s.feito) / max * 130)}px"><u style="height:${s.feito / Math.max(s.plano, s.feito) * 100}%"></u></i><small>S${s.n}</small></div>`).join('')}</div><p class="mut peq">Azul é o que você fez. O fundo claro é o que estava na planilha.</p></div>
<div class="card"><h2>Últimos treinos</h2>${e.treinos.slice(-8).reverse().map((s) => `<div class="faixa"><i style="background:${T.ehDuro(s) ? COR[4] : COR[2]}"></i><span><strong style="font-weight:600">${esc(s.nome)}</strong><br><span class="mut peq">${dm(mais(data(s.inicio), s.i))}, ${COMO[s.como].toLowerCase()}</span></span><b>${s.feito?.km ? v1(s.feito.km) + ' km' : T.feitoMin(s) + ' min'}</b></div>`).join('')}</div>`;
}

// ---------- ajustes
const sel = (k, nome, ops, rot = (x) => x) => `<label class="campo">${nome}<select data-s="${k}">${ops.map((o) => `<option value="${esc(o)}" ${String(G.perfil[k]) === String(o) ? 'selected' : ''}>${esc(rot(o))}</option>`).join('')}</select></label>`;
function faixas() {
  const p = G.perfil, beta = (p.remedio || []).includes('Betabloqueador');
  if (beta) return '<div class="card"><h2>Suas faixas de batimento</h2><p class="mut">Seu remédio segura a frequência, então faixa de batimento não serve para você. Use a sensação de esforço.</p></div>';
  return `<div class="card"><h2>Suas faixas de batimento</h2><p class="mut peq">${valor(p.fcmax) ? 'Pelo seu máximo medido, ' + T.fcMax(p) : `Máximo estimado: ${T.fcMax(p)}. A conta popular, 220 menos a idade, daria ${220 - p.idade}. As duas podem errar 10 batimentos ou mais`}.</p><div style="margin-top:8px">${T.zonasFC(p).map((z) => `<div class="faixa"><i style="background:${COR[z.z]}"></i><span><strong style="font-weight:600">${z.z}. ${z.nome}</strong><br><span class="mut peq">${T.alvo(z.z, { ...p, modo: '' })}</span></span><b>${z.de} a ${z.ate}</b></div>`).join('')}</div></div>`;
}
function cartaoTeste() {
  const p = G.perfil, bike = p.esporte === 'Ciclismo'; if (!G.plano || !T.podeTestar(p)) return '';
  const ja = G.plano.semana.findIndex((s) => s.teste && !s.como), i = T.diaDoTeste(G.plano, p, idxHoje());
  return `<div class="card"><h2>${bike ? 'Descubra seu FTP' : 'Descubra seu ritmo'}</h2><p class="mut peq">${bike ? 'Um teste de 20 minutos. Precisa de medidor de potência ou rolo que mostre watts.' : 'Um teste de 5 km. As faixas de ritmo saem do seu tempo.'} ${ja >= 0 ? `Está marcado para ${G.plano.semana[ja].dia.toLowerCase()}.` : i >= 0 ? `Entra no lugar do treino forte de ${G.plano.semana[i].dia.toLowerCase()}. Faça descansado.` : 'Nesta semana não há um bom dia para ele. Veja de novo na próxima.'}</p>${ja < 0 && i >= 0 ? `<button class="link" data-a="marcarTeste" style="padding-left:0">Marcar o teste</button>` : ''}</div>`;
}
function campoTeste(s) {
  const bike = G.perfil.esporte === 'Ciclismo';
  return `<div class="card info"><h2>Resultado do teste</h2><p class="peq">${bike ? 'Média de watts dos 20 minutos.' : 'Seu tempo nos 5 km, em minutos. Ex.: 27,5 é 27 minutos e meio.'}</p><label class="campo" style="margin-top:10px">${bike ? 'Média' : '5 km em'}<span><input inputmode="decimal" autocomplete="off" data-r="teste" value="${esc(s.resultado)}">${bike ? 'W' : 'min'}</span></label></div>`;
}
function telaAjustes() {
  const p = G.perfil, bike = p.esporte === 'Ciclismo', l = passos(p), o = (k) => l.find((x) => x.k === k).o;
  return `<h1>Ajustes</h1><p class="mut">${esc(conta.email)}</p>${conta.confirmado ? '' : '<div class="card info"><h2>Confirme seu e-mail</h2><p class="peq">A IA só personaliza a planilha depois disso. Veja também o spam.</p><button class="link" data-a="reenviar">Enviar o link de novo</button></div>'}
<h2 style="margin-top:8px">Seu corpo</h2><div class="pilha">${[['peso', 'Peso', 'kg'], ['altura', 'Altura', 'cm'], ['idade', 'Idade', 'anos'], ['fcrep', 'Batimento em repouso', 'bpm'], ['fcmax', 'Batimento máximo medido', 'bpm'], bike ? ['ftp', 'FTP', 'W'] : ['t5k', '5 km em', 'min']].map((n) => campoNum(p, n)).join('')}${p.ftp || p.t5k ? sel('marcaQuando', bike ? 'FTP medido' : '5 km feito', T.QUANDO) : ''}</div>
<div id="faixas">${faixas()}</div>${cartaoTeste()}
<h2 style="margin-top:8px">Seu treino</h2><div class="pilha">${sel('tipo', 'Tipo', o('tipo'))}${sel('meta', 'Objetivo', o('meta'))}${campoProva(p)}${p.prova ? '<button class="link" data-a="semProva">Tirar a data da prova</button>' : sel('prazo', 'Prazo', o('prazo'))}${sel('modo', 'Planilha por', MODOS(p))}${sel('dias', 'Treinos por semana', [2, 3, 4, 5, 6])}${sel('tempo', 'Tempo por treino', TEMPOS, nTempo)}${sel('longo', 'Treino longo', p.longo ? LONGOS(p) : ['', ...LONGOS(p)], (x) => (x ? nTempo(x) : 'Escolher'))}</div>
<h2 style="margin-top:8px">Sobre você</h2><textarea class="texto" maxlength="1000" data-t="historia" aria-label="Sua história">${esc(p.historia)}</textarea>
<button class="btn" data-a="salvarAjustes">Salvar</button><p class="mut peq" style="text-align:center">O que você mudar entra na próxima planilha. A data da prova pode mexer já nesta semana.</p>
<button class="btn claro" data-a="refazer" data-p="saude">Saúde, remédios e dores</button><button class="btn claro" data-a="trocar">Trocar de esporte</button>
<button class="btn claro" data-a="sair">Sair</button><a class="link" href="/privacidade.html" target="_blank">Privacidade</a><button class="btn perigo" data-a="apagar">${confirmaApagar ? 'Toque de novo para apagar tudo, sem volta' : 'Apagar minha conta e meus dados'}</button>`;
}
let confirmaApagar = false;

// ---------- entrada
function telaLogin() {
  const c = modoLogin === 'criar';
  return `<div style="margin:auto 0"><h1 style="font-size:60px;letter-spacing:-.03em;line-height:1">${NOME}</h1><p style="font-size:21px;margin-top:10px;max-width:300px">Seu técnico de ciclismo e corrida, com uma planilha feita para você.</p></div>
<form class="pilha" data-f="login"><button type="button" class="btn" data-a="google">Entrar com Google</button><p class="mut peq" style="text-align:center">ou com e-mail</p><input class="texto linha" name="e" type="email" autocomplete="email" required placeholder="Seu e-mail" aria-label="Seu e-mail"><input class="texto linha" name="s" type="password" minlength="${c ? 8 : 6}" autocomplete="${c ? 'new-password' : 'current-password'}" required placeholder="Sua senha" aria-label="Sua senha"><button class="btn claro">${c ? 'Criar minha conta' : 'Entrar'}</button></form>
<button class="link" data-a="modo">${c ? 'Já tenho conta' : 'Criar uma conta'}</button>${c ? '' : '<button class="link" data-a="senha" style="padding-top:0">Esqueci a senha</button>'}<p class="mut peq" style="text-align:center">Ao entrar, você aceita a <a href="/privacidade.html" target="_blank">política de privacidade</a>. Para maiores de 18 anos.</p>`;
}
function telaEscolha() {
  const lado = (c, v, fig) => `<button class="${c}" data-a="esporte" data-v="${v}"><span class="meia"><span class="fig">${fig}</span><strong>${v}</strong></span></button>`;
  return `<div class="divide"><h1>Escolha seu esporte</h1>${lado('bike', 'Ciclismo', CICLISTA)}${lado('run', 'Corrida', CORREDOR)}</div>`;
}

const NAV = [['hoje', 'Hoje', '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19"/>'], ['planilha', 'Planilha', '<rect x="3.500" y="5" width="17" height="15.500" rx="4"/><path d="M3.500 10h17M8 2.500V6M16 2.500V6"/>'], ['evolucao', 'Evolução', '<path d="M5 20v-6M12 20V9M19 20V4"/>'], ['ajustes', 'Ajustes', '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.800"/><circle cx="8" cy="17" r="2.800"/>']];
function desenhar() {
  const com = ['hoje', 'planilha', 'evolucao', 'ajustes'].includes(tela);
  $app.className = com ? 'comnav' : tela === 'gravar' ? 'gravar' : '';
  $app.innerHTML = { login: telaLogin, escolha: telaEscolha, passo: telaPasso, resultado: telaResultado, hoje: telaHoje, planilha: telaPlanilha, treino: telaTreino, evolucao: telaEvolucao, gravar: telaGravar, ajustes: telaAjustes }[tela]()
    + (com ? `<nav aria-label="Principal">${NAV.map(([t, n, i]) => `<button data-a="ir" data-t="${t}" ${t === tela ? 'aria-current="page"' : ''}><svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${t === tela ? 2.6 : 2}" stroke-linecap="round" stroke-linejoin="round">${i}</svg>${n}</button>`).join('')}</nav>` : '');
  if (tela === 'gravar') pintar(T.faseEm(G.plano.semana[dia].fases, corrido() / 1000 + R.pulo));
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
  esporte: (b) => { const v = b.dataset.v, p = G.perfil; if (p.esporte !== v) for (const k of ['tipo', 'meta', 'prova', 'kmProva', 'subidaProva', 'prazo', 'base', 'ftp', 't5k', 'marcaQuando', 'dor', 'onde', 'aparelho', 'modo', 'longo']) delete p[k]; p.esporte = v; G.passo = 'tipo'; salvar(); ir('passo'); },
  op: (b) => {
    const p = G.perfil, s = passos(p).find((x) => x.k === G.passo), v = b.dataset.v;
    if (['saude', 'remedio'].includes(s.k)) delete p.liberado;
    if (!s.v) { if (s.k === 'tipo' && p.tipo !== v) delete p.meta; if (s.k === 'prazo') delete p.prova; if (s.k === 'hoje' && p.hoje !== v) { delete p.volta; delete p.pausa; } if (s.k === 'volta' && v === 'Mais de 6 meses') delete p.pausa; if (['hoje', 'volta', 'pausa'].includes(s.k)) p.semanaZero = G.plano?.n || 0; p[s.k] = v; return andar(1); }
    const a = p[s.k] || []; p[s.k] = a.includes(v) ? a.filter((x) => x !== v) : SOZINHAS.includes(v) ? [v] : [...a.filter((x) => !SOZINHAS.includes(x)), v]; desenhar();
  },
  semProva: () => { delete G.perfil.prova; delete G.perfil.kmProva; delete G.perfil.subidaProva; G.perfil.prazo = PRAZOS[0]; desenhar(); },
  quando: (b) => { G.perfil.marcaQuando = b.dataset.v; desenhar(); },
  rot: (b) => { G.perfil[b.dataset.k] = Number(b.dataset.v); desenhar(); },
  voltar: () => andar(-1), pular: () => { const s = passos(G.perfil).find((x) => x.k === G.passo); (s.n || []).forEach(([k]) => delete G.perfil[k]); if (s.quando) delete G.perfil.marcaQuando; andar(1); },
  seguir: () => { const s = passos(G.perfil).find((x) => x.k === G.passo); if (s.s) G.perfil.consentiuEm = new Date().toISOString(); andar(1); },
  voltarfim: () => { if (G.plano) return ir('ajustes'); G.passo = 'modo'; ir('passo'); },
  liberado: () => { G.perfil.liberado = true; salvar(); desenhar(); },
  refazSemana: () => { if (intacta()) montar((G.planos || []).find((x) => x.n === G.plano.n - 1), G.plano.inicio); },
  montar: () => (intacta() ? ACOES.refazSemana() : montar(G.plano)), proxima: () => montar(G.plano),
  ir: (b) => ir(b.dataset.t), abrir: (b) => { dia = Number(b.dataset.i); ir('treino'); },
  como: (b) => { const s = G.plano.semana[dia]; s.como = b.dataset.v; if (s.como === 'nao') { delete s.dor; delete s.nota; } desenhar(); },
  dor: () => { const s = G.plano.semana[dia]; s.dor = !s.dor; desenhar(); },
  marcarTeste: async () => { const i = T.diaDoTeste(G.plano, G.perfil, idxHoje()); if (i < 0) return; G.plano.semana[i] = { dia: G.plano.semana[i].dia, ...T.sessaoTeste(G.perfil) }; if (await salvar()) { avisar('Teste marcado para ' + G.plano.semana[i].dia.toLowerCase() + '.'); dia = i; ir('treino'); } },
  salvarTreino: async () => {
    const s = G.plano.semana[dia], p = G.perfil, bike = p.esporte === 'Ciclismo', r = valor(s.resultado);
    if (s.teste && s.resultado && s.como !== 'nao') {
      if (bike ? r < 50 || r > 600 : r < 12 || r > 80) return avisar(bike ? 'Confira a média de watts.' : 'Confira o tempo, em minutos.');
      if (bike) p.ftp = T.ftpDoTeste(r); else p.t5k = r; p.marcaQuando = T.QUANDO[0];
      if (await salvar()) { avisar(bike ? `Seu FTP estimado é ${p.ftp} W. Já ajustei suas faixas.` : 'Já ajustei suas faixas de ritmo.'); ir('planilha'); } return;
    }
    if (await salvar()) { avisar('Anotado. Isso entra na sua próxima semana.'); ir('planilha'); }
  },
  iniciar: (b) => { dia = Number(b.dataset.i); comecar(); }, pausar, fase: proximaFase, encerrar,
  furou: async () => { const r = T.remarcar(G.plano.semana, dia); if (!r) return; G.plano.semana = r.semana; if (await salvar()) { avisar(r.para ? `Pronto. Passei para ${r.para.toLowerCase()}.` : 'Sem problema. Não há outro dia livre, então seguimos sem ele.'); ir('planilha'); } },
  salvarAjustes: async () => { const p = G.perfil; if (!(valor(p.idade) >= 18 && valor(p.peso) >= 30 && valor(p.altura) >= 120)) return avisar('Confira idade, peso e altura.'); if (p.prova && !okProva(p.prova) && !(faltaProva() <= 0)) return avisar('Confira a data da prova.'); const m = acertarSemana(); if (await salvar()) { avisar(m ? 'Salvo. Refiz os dias que faltam desta semana por causa da prova.' : 'Salvo.'); if (m) ir('planilha'); } },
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
  if (d.d === 'prova') { if (e.target.value) { p.prova = e.target.value; p.prazo = MARCADA; $app.querySelectorAll('.ops [aria-pressed=true]').forEach((b) => b.setAttribute('aria-pressed', 'false')); } else { delete p.prova; delete p.prazo; } }
  if (d.d === 'prova' || d.n === 'kmProva') document.getElementById('conta-prova').innerHTML = contagem(p);
  if (d.t === 'historia') { p.historia = e.target.value.slice(0, 1000); const c = document.getElementById('conta'); if (c) c.textContent = p.historia.length + ' de 1000 letras'; }
  if (d.r) G.plano.semana[dia].resultado = e.target.value.replace(/[^\d.,]/g, '');
  if (d.t === 'nota') G.plano.semana[dia].nota = e.target.value.slice(0, 200);
  if (d.tr) { const [i, k] = d.tr.split(','); p.treinos[i][k] = e.target.value; const s = document.getElementById('soma'); if (s) s.innerHTML = soma(p); }
  if (tela === 'passo' && d.n) { const q = document.getElementById('quando'); if (q) { q.hidden = !p[d.n]; document.getElementById('nota-quando').textContent = notaQuando(p); } }
  if (tela === 'passo') { const s = passos(p).find((x) => x.k === G.passo), b = $app.querySelector('[data-a=seguir]'); if (b) b.disabled = !completo(p, s); }
});
$app.addEventListener('change', (e) => { const k = e.target.dataset.s; if (!k) return; const v = e.target.value; G.perfil[k] = ['dias', 'tempo', 'longo'].includes(k) ? Number(v) : v; if (k === 'tipo') { G.perfil.meta = passos(G.perfil).find((x) => x.k === 'meta').o[0]; desenhar(); } if (k === 'meta') desenhar(); });

D.aoMudar(async (u) => {
  conta = u;
  if (!u) { G = null; parar(); modoLogin = 'entrar'; return ir('login'); }
  try { G = await D.ler(); } catch (e) { console.error(e.code || e); $app.innerHTML = '<div class="card" style="margin:auto 0"><h1>Não consegui abrir seus dados</h1><p class="mut">Confira a internet e recarregue a página.</p></div>'; return; }
  if (!G) G = vazio();
  if (G.plano && retomar()) return;
  ir(G.plano ? 'hoje' : !G.perfil.esporte ? 'escolha' : passos(G.perfil).some((s) => s.k === G.passo) ? 'passo' : 'escolha');
});
