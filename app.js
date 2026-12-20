'use strict';
const $ = s => document.querySelector(s);
const MIN = 60000, DIA = 86400000;
const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let eventos = ler('eventos', {});
let perfil = ler('perfil', { nome: '', nasc: '', updated: 0 });
let aba = 'hoje', diaVisto = 0, db = null, usuario = null, status = 'Só neste celular';

/* ---------- dados ---------- */
const guardar = () => {
  localStorage.setItem('eventos', JSON.stringify(eventos));
  localStorage.setItem('perfil', JSON.stringify(perfil));
};
const base = () => db.collection('familias').doc('casa');
function salvar(ev) {
  ev.updated = Date.now();
  eventos[ev.id] = ev;
  guardar();
  if (db && usuario) base().collection('eventos').doc(ev.id).set(ev).catch(erroSync);
  desenhar();
}
function salvarPerfil(p) {
  perfil = { ...p, updated: Date.now() };
  guardar();
  if (db && usuario) base().set({ perfil }).catch(erroSync);
  desenhar();
}
function erroSync(e) { status = e.code === 'permission-denied' ? 'Este e-mail não está autorizado' : 'Erro ao sincronizar: ' + (e.code || e.message); desenhar(); }
const novo = d => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), ...d });
const lista = () => Object.values(eventos).filter(e => !e.deleted).sort((a, b) => b.start - a.start);
const aberto = t => lista().find(e => e.type === t && !e.end);

/* ---------- formatos ---------- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hora = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dur = ms => { const m = Math.max(0, Math.round(ms / MIN)); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
const relogio = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':'); };
const meiaNoite = (volta = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - volta); return d.getTime(); };
const paraInput = t => t ? new Date(t - new Date(t).getTimezoneOffset() * MIN).toISOString().slice(0, 16) : '';
const ehNoite = t => { const h = new Date(t).getHours(); return h >= 19 || h < 7; };
const idadeDias = () => perfil.nasc ? Math.floor((meiaNoite() - new Date(perfil.nasc + 'T00:00').getTime()) / DIA) : null;

function lados(e) {
  const t = { E: e.tE || 0, D: e.tD || 0 };
  if (!e.end && e.lado && e.desde) t[e.lado] += Date.now() - e.desde;
  return t;
}
// devolve [título, detalhe] de um registro, para a linha do dia
function descrever(e) {
  if (e.type === 'sono') return [`Sono ${ehNoite(e.start) ? 'noturno' : 'diurno'}`, e.end ? `${hora(e.start)} → ${hora(e.end)} · ${dur(e.end - e.start)}` : 'dormindo agora'];
  if (e.type === 'fralda') return ['Fralda', { xixi: 'xixi', coco: 'cocô', ambos: 'xixi e cocô' }[e.tipo]];
  if (e.modo === 'mamadeira') return ['Mamadeira', `${e.ml ? e.ml + ' ml' : 'sem volume'} · ${esc(e.leite)}`];
  const t = lados(e);
  return ['Peito', `E ${dur(t.E)} · D ${dur(t.D)}${e.end ? '' : ' · mamando'}`];
}

/* ---------- totais de um dia ---------- */
function totais(ini) {
  const d = new Date(ini); d.setDate(d.getDate() + 1);
  const fim = d.getTime(), r = { dia: 0, noite: 0, mamadas: 0, E: 0, D: 0, ml: 0, mamadeiras: 0, xixi: 0, coco: 0, fraldas: 0 };
  for (const e of lista()) {
    if (e.type === 'sono') {
      const a = Math.max(e.start, ini), b = Math.min(e.end || Date.now(), fim);
      for (let t = a; t < b; t += MIN) r[ehNoite(t) ? 'noite' : 'dia'] += Math.min(MIN, b - t);
    } else if (e.start >= ini && e.start < fim) {
      if (e.type === 'fralda') { r.fraldas++; if (e.tipo !== 'coco') r.xixi++; if (e.tipo !== 'xixi') r.coco++; }
      else { r.mamadas++; if (e.modo === 'mamadeira') { r.mamadeiras++; r.ml += +e.ml || 0; } else { const t = lados(e); r.E += t.E; r.D += t.D; } }
    }
  }
  return r;
}

/* ---------- previsão: só com o histórico do próprio bebê ---------- */
// intervalos acordada durante o dia (entre um sono e o seguinte), do mais antigo ao mais novo
function intervalos() {
  const sonos = lista().filter(e => e.type === 'sono').reverse(), v = [];
  for (let i = 1; i < sonos.length; i++) {
    const de = sonos[i - 1].end, ms = de ? sonos[i].start - de : 0;
    if (de && !ehNoite(de) && ms > 15 * MIN && ms < 6 * 60 * MIN) v.push({ de, ms });
  }
  return v;
}
// faixa mais comum (metade central) dos 14 dias anteriores a um momento; precisa de 10 intervalos
function faixa(v, ate) {
  const a = v.filter(x => x.de < ate && x.de >= ate - 14 * DIA).map(x => x.ms).sort((a, b) => a - b);
  return a.length < 10 ? null : { min: a[Math.floor(a.length * .25)], max: a[Math.floor(a.length * .75)], n: a.length };
}
// refaz as previsões passadas, cada uma só com o que se sabia na hora, e confere com o que aconteceu
function acertos(v) {
  const r = [];
  for (const x of v) {
    const f = faixa(v, x.de);
    if (f) r.push(x.ms >= f.min - 10 * MIN && x.ms <= f.max + 10 * MIN);
  }
  const u = r.slice(-10);
  return { total: u.length, ok: u.filter(Boolean).length };
}
function previsao(ultimoSono, dormindo) {
  const v = intervalos(), f = faixa(v, Date.now() + 1);
  if (!f) {
    const n = v.filter(x => x.de >= Date.now() - 14 * DIA).length;
    return `Padrão de sono: juntando dados (${n} de 10 intervalos acordada durante o dia).`;
  }
  const padrao = `Nos últimos dias ela costumou ficar acordada entre ${dur(f.min)} e ${dur(f.max)} durante o dia.`;
  const a = acertos(v), placar = a.total ? ` O app acertou ${a.ok} das últimas ${a.total}.` : '';
  if (a.total < 10 || a.ok < 6) return `${padrao}<br>Previsão ainda desligada: liga quando acertar 6 de 10 testes.${placar}`;
  if (f.max - f.min > 60 * MIN) return `${padrao}<br>Previsão desligada: o horário ainda varia demais.`;
  if (dormindo || !ultimoSono || ehNoite(ultimoSono.end)) return `${padrao}${placar}`;
  const folga = Math.max(0, 20 * MIN - (f.max - f.min)) / 2; // nunca mostra faixa menor que 20 minutos
  return `<b>Próxima soneca provável entre ${hora(ultimoSono.end + f.min - folga)} e ${hora(ultimoSono.end + f.max + folga)}</b> (estimativa).<br>${padrao}${placar}<br>Se ela der sinais de sono antes, sigam os sinais.`;
}

/* ---------- acerto em tempo real ---------- */
// Mamada em curso: o botão move a hora em que começou, no relógio (− = mais cedo, + = mais tarde).
// A diferença entra (ou sai) do peito que está em uso.
function moverInicioMama(min) {
  const e = aberto('mamada'); if (!e) return;
  const t = lados(e), l = e.lado || e.ultimo;
  const ant = lista().find(x => x.type === 'mamada' && x.end && x.start < e.start);
  const piso = ant ? Math.min(ant.end, e.start) : -Infinity;
  let ms = min * MIN;
  ms = Math.min(ms, Date.now() - e.start, t[l]); // não passa de agora nem tira mais do que o peito já tem
  let ini = e.start + ms;
  if (ini < piso) { alert('A mamada anterior terminou às ' + hora(ant.end) + '.'); ini = piso; ms = ini - e.start; }
  if (!ms) return;
  t[l] -= ms;
  salvar({ ...e, start: ini, tE: t.E, tD: t.D, desde: e.lado ? Date.now() : null });
}
// Sono: o botão move a hora em que dormiu, no relógio (− = mais cedo, + = mais tarde).
function moverInicioSono(min) {
  const e = aberto('sono'); if (!e) return;
  const ant = lista().find(x => x.type === 'sono' && x.end && x.start < e.start);
  const piso = ant ? Math.min(ant.end, e.start) : -Infinity; // não invade o sono anterior
  let ini = Math.min(e.start + min * MIN, Date.now());
  if (ini < piso) { alert('O sono anterior terminou às ' + hora(ant.end) + '.'); ini = piso; }
  if (ini !== e.start) salvar({ ...e, start: ini });
}
const controles = (e, acao, texto, rotulo = '✏️ Acertar o horário exato') => `<div class="dica">${texto}</div><div class="row">${[-15, -5, -1, 1, 5].map(n =>
  `<button data-a="${acao}" data-v="${n}">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}</div><button class="link" data-a="editar" data-v="${esc(e.id)}">${rotulo}</button>`;

/* ---------- telas ---------- */
// botões de acerto do horário: − = mais cedo no relógio, + = mais tarde
const passos = (acao, pref = '') => `<div class="passos">${[[-60, '−1h'], [-15, '−15'], [-5, '−5'], [-1, '−1'], [1, '+1'], [5, '+5'], [15, '+15'], [60, '+1h']].map(([n, t]) =>
  `<button data-a="${acao}" data-v="${pref}${n}">${t}</button>`).join('')}</div>`;
const quando = t => {
  const dif = Math.round((new Date(t).setHours(0, 0, 0, 0) - meiaNoite()) / DIA);
  return dif === 0 ? 'hoje' : dif === -1 ? 'ontem' : dif === 1 ? 'amanhã' : new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};
const nomeDia = v => v === 0 ? 'Hoje' : v === 1 ? 'Ontem' : new Date(meiaNoite(v)).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
function idadeTexto() {
  const d = idadeDias();
  if (d === null) return 'Preencha o nascimento em Ajustes';
  if (d < 14) return d + (d === 1 ? ' dia' : ' dias') + ' de vida';
  if (d < 84) { const s = Math.floor(d / 7), r = d % 7; return `${s} semanas${r ? ` e ${r} ${r === 1 ? 'dia' : 'dias'}` : ''} · ${d} dias de vida`; }
  const n = new Date(perfil.nasc + 'T00:00'), h = new Date();
  let m = (h.getFullYear() - n.getFullYear()) * 12 + h.getMonth() - n.getMonth();
  if (h.getDate() < n.getDate()) m--;
  return `${m} ${m === 1 ? 'mês' : 'meses'} · ${d} dias de vida`;
}
const cab = (cor, ico, tit, sub) => `<div class="cab"><div class="chip ${cor}">${ico}</div><div><div class="tit">${tit}</div><div class="sub">${sub}</div></div></div>`;
function linha(e) {
  const m = { sono: ['sono', '😴'], mamada: ['mama', e.modo === 'mamadeira' ? '🍼' : '🤱'], fralda: ['fral', '🧷'] }[e.type], [tit, det] = descrever(e);
  return `<div class="linha" data-a="editar" data-v="${esc(e.id)}"><span class="h">${hora(e.start)}</span><span class="chip p ${m[0]}">${m[1]}</span><div class="tx"><b>${tit}</b><div class="sub">${det}</div></div></div>`;
}

function telaHoje() {
  const sono = aberto('sono'), mama = aberto('mamada');
  const ult = t => lista().find(e => e.type === t && e.end);
  const us = ult('sono'), um = ult('mamada'), uf = ult('fralda');
  const ha = (e, campo) => e ? 'há <b>' + dur(Date.now() - e[campo]) + '</b>' : 'sem registro';

  const cSono = sono
    ? `<div class="card">${cab('sono', '😴', 'Dormindo', `desde <b>${hora(sono.start)}</b>${quando(sono.start) === 'hoje' ? '' : ' (' + quando(sono.start) + ')'}`)}<div class="timer" data-desde="${sono.start}">${relogio(Date.now() - sono.start)}</div>
      <div class="dica">Ela dormiu em outro horário? Mova a hora em que dormiu:</div>${passos('ajSono')}
      <button class="link" data-a="editar" data-v="${esc(sono.id)}">✏️ Acertar início e fim</button>
      <button class="solido sono big" style="margin-top:0" data-a="acordou">☀️ Acordou</button></div>`
    : `<div class="card">${cab('sono', '🌙', 'Acordada', us ? 'há <b>' + dur(Date.now() - us.end) + '</b>' : 'sem registro')}
      <button class="solido sono big" data-a="dormiu">😴 Dormiu agora</button>
      <div class="row dupla"><button class="link" data-a="soneca">🕐 Registrar soneca que já passou</button>${us ? `<button class="link" data-a="editar" data-v="${esc(us.id)}">✏️ Última: ${hora(us.start)}–${hora(us.end)}</button>` : ''}</div></div>`;

  let cMama;
  if (mama) {
    const t = lados(mama);
    cMama = `<div class="card">${cab('mama', '🤱', 'Mamando', `desde <b>${hora(mama.start)}</b>${mama.lado ? '' : ' · pausado'}`)}<div class="mamando">${['E', 'D'].map(l =>
      `<button class="${mama.lado === l ? 'on' : ''}" data-a="lado" data-v="${l}">${l === 'E' ? 'Esquerdo' : 'Direito'}<br><span data-lado="${l}">${relogio(t[l])}</span></button>`).join('')}</div>${controles(mama, 'ajMama', `Começou às <b>${hora(mama.start)}</b>. Registrou depois? Acerte a hora em que começou (o tempo vai para o peito ${(mama.lado || mama.ultimo) === 'E' ? 'esquerdo' : 'direito'}):`, '✏️ Já terminou? Acertar início e fim')}<div class="row" style="margin-top:6px"><button data-a="pausa">Pausar</button><button class="btn-mama" data-a="fimMama">Terminar</button></div></div>`;
  } else {
    cMama = `<div class="card">${cab('mama', '🤱', 'Mamada', `última ${ha(um, 'start')}${um && um.ultimo ? ' · terminou no ' + (um.ultimo === 'E' ? 'esquerdo' : 'direito') : ''}`)}<div class="row" style="margin-top:12px"><button class="btn-mama big" data-a="peito" data-v="E">Peito E</button><button class="btn-mama big" data-a="peito" data-v="D">Peito D</button><button class="btn-mama big" data-a="mamadeira">🍼</button></div></div>`;
  }
  const cFral = `<div class="card">${cab('fral', '🧷', 'Fralda', `última ${ha(uf, 'start')}`)}<div class="row" style="margin-top:12px">${[['xixi', 'Xixi'], ['coco', 'Cocô'], ['ambos', 'Ambos']].map(([v, n]) => `<button class="btn-fral big" data-a="fralda" data-v="${v}">${n}</button>`).join('')}</div></div>`;

  // historico do dia, logo abaixo dos botões
  const ini = meiaNoite(diaVisto), dd = new Date(ini); dd.setDate(dd.getDate() + 1);
  const itens = lista().filter(e => e.start >= ini && e.start < dd.getTime());
  const r = totais(ini);
  const historico = `<h2>Linha do dia</h2>
  <div class="diaNav"><button data-a="dia" data-v="1" aria-label="Dia anterior">◀</button><div class="nome">${nomeDia(diaVisto)}</div><button data-a="dia" data-v="-1" ${diaVisto ? '' : 'disabled'} aria-label="Próximo dia">▶</button></div>
  <div class="card" style="margin-top:10px;padding-top:6px;padding-bottom:6px">${itens.map(linha).join('') || '<div class="vazio">Nada registrado neste dia.</div>'}</div>
  <div class="row add"><button data-a="add" data-v="sono">+ Sono</button><button data-a="add" data-v="mamada">+ Mamada</button><button data-a="add" data-v="fralda">+ Fralda</button></div>
  <div class="tiles">
    <div class="tile sono"><div class="n">${dur(r.dia + r.noite)}</div><div class="l">😴 Sono</div><div class="d">dia ${dur(r.dia)}<br>noite ${dur(r.noite)}</div></div>
    <div class="tile mama"><div class="n">${r.mamadas}</div><div class="l">🤱 Mamadas</div><div class="d">E ${dur(r.E)} · D ${dur(r.D)}<br>🍼 ${r.ml} ml</div></div>
    <div class="tile fral"><div class="n">${r.fraldas}</div><div class="l">🧷 Fraldas</div><div class="d">${r.xixi} xixi<br>${r.coco} cocô</div></div>
  </div>`;
  return `<h1>Malu</h1><div class="sub">${idadeTexto()}</div>
  ${cSono}${cMama}${cFral}${historico}
  ${diaVisto ? '' : `<p class="prev">${previsao(us, !!sono)}</p>`}`;
}

function telaSemana() {
  const linhas = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const ini = meiaNoite(i), r = totais(ini);
    return `<tr><td>${new Date(ini).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</td><td>${dur(r.dia)}</td><td>${dur(r.noite)}</td><td>${r.mamadas}</td><td>${r.ml}</td><td>${r.xixi}</td><td>${r.coco}</td></tr>`;
  }).join('');
  return `<h1>Últimos 7 dias</h1><div class="sub">Para mostrar ao pediatra. O dia de hoje ainda está incompleto.</div>
  <div class="card"><table><tr><th>Dia</th><th>Sono dia</th><th>Sono noite</th><th>Mama­das</th><th>ml</th><th>Xixi</th><th>Cocô</th></tr>${linhas}</table></div>`;
}

function telaMarcos() {
  const M = window.MARCOS, d = idadeDias();
  if (!M) return '<h1>Marcos</h1><div class="card">Não consegui carregar os marcos. Feche e abra o app de novo.</div>';
  if (d === null) return '<h1>Marcos</h1><div class="card">Preencha a data de nascimento em Ajustes para ver o que esperar em cada fase.</div>';
  const conteudo = f => f.areas.map(a => `<h4>${esc(a.n)}</h4><ul>${a.i.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')
    + (f.dica ? `<div class="dicaf">💡 ${esc(f.dica)}</div>` : '')
    + `<div class="fontes">Fonte: ${f.fontes.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join(' · ')}</div>`;
  const aberta = (f, selo, extra) => `<div class="card fase ${extra}"><span class="selo">${selo}</span><h3>${esc(f.titulo)}</h3><div class="sub">${esc(f.sub)}</div>${conteudo(f)}</div>`;
  const fechada = f => `<details class="card fase"><summary><h3 style="display:inline">${esc(f.titulo)}</h3><div class="sub">${esc(f.sub)}</div></summary>${conteudo(f)}</details>`;
  let i = M.fases.findIndex(f => d <= f.ate); if (i < 0) i = M.fases.length - 1;
  const antes = M.fases.slice(0, i).reverse(), prox = M.fases[i + 1], depois = M.fases.slice(i + 2);
  return `<h1>Marcos</h1><div class="sub">${idadeTexto()}</div><div class="aviso">${esc(M.aviso)}</div>
  ${aberta(M.fases[i], 'Agora', 'destaque')}
  ${prox ? aberta(prox, 'Vem aí', '') : ''}
  ${antes.length ? `<h2>Já passou</h2>${antes.map(fechada).join('')}` : ''}
  ${depois.length ? `<h2>Mais adiante</h2>${depois.map(fechada).join('')}` : ''}
  <h2>Para ler</h2><div class="card">${M.leituras.map(l => `<div class="leitura"><a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}</a><div class="sub">${esc(l.d)}</div></div>`).join('')}
  <div class="sub" style="margin-top:10px">Os links foram escolhidos e conferidos à mão. Para trazer matérias novas, é só pedir uma atualização da lista.</div></div>`;
}

function telaAjustes() {
  const nuvem = !window.FIREBASE_CONFIG ? '<p class="sub">A sincronização entre os dois celulares ainda não foi ligada.</p>'
    : usuario ? `<p class="sub">Conectado como ${esc(usuario.email)}</p><button data-a="sair" style="margin-top:8px">Sair</button>`
      : '<label>E-mail</label><input id="email" type="email"><label>Senha</label><input id="senha" type="password"><button data-a="entrar" class="btn-sono" style="width:100%;margin-top:12px">Entrar</button>';
  return `<h1>Ajustes</h1><div class="card"><div class="tit">Sobre a Malu</div><label>Nome completo</label><input id="nome" value="${esc(perfil.nome)}"><label>Data de nascimento</label><input id="nasc" type="date" value="${esc(perfil.nasc)}"><button data-a="perfil" class="btn-sono" style="width:100%;margin-top:12px">Salvar</button></div>
  <div class="card"><div class="tit">Sincronização</div><p class="sub" style="margin-top:4px">${esc(status)}</p>${nuvem}</div>
  <div class="card"><div class="tit">Cópia de segurança</div><p class="sub" style="margin:4px 0 10px">Guarda todos os registros num arquivo no celular.</p><div class="row"><button data-a="exportar">Salvar cópia</button><button data-a="importar">Restaurar</button></div><input id="arq" type="file" accept=".json" hidden></div>`;
}

function desenhar() {
  const foco = document.activeElement, app = $('#app');
  if (aba === 'ajustes' && foco && foco.tagName === 'INPUT') return;
  if (aba === 'marcos' && app.dataset.tela === 'marcos') return; // não fecha o que a pessoa abriu
  app.dataset.tela = aba;
  app.innerHTML = { hoje: telaHoje, semana: telaSemana, marcos: telaMarcos, ajustes: telaAjustes }[aba]();
}

/* ---------- formulário de edição ---------- */
const lerCampo = id => { const v = $(id) && $(id).value; return v ? new Date(v).getTime() : null; };
const ehPeito = () => !!$('#f-e');
const somaPeito = () => ((+$('#f-e').value || 0) + (+$('#f-d').value || 0)) * MIN;
function atualizaTempos() {
  const a = lerCampo('#f-ini'), b = lerCampo('#f-fim'), peito = ehPeito();
  const tt = t => t ? `${hora(t)} <small>${quando(t)}</small>` : `<small>${peito ? 'ainda mamando' : 'ainda dormindo'}</small>`;
  if ($('#t-ini')) $('#t-ini').innerHTML = tt(a);
  if ($('#t-fim')) {
    $('#t-fim').innerHTML = tt(b);
    $('#t-dur').textContent = a && b ? (b > a ? (peito ? 'No peito por ' : 'Dormiu por ') + dur(b - a) : 'O fim precisa ser depois do início') : '';
  }
  const d = $('#dlg'); d._ini = a; d._fim = b;
}
// Mamada no peito: início e fim se movem sozinhos; a diferença vai para o peito usado por último.
function sincPeito(campo, antes, depois) {
  if (!ehPeito() || !antes || !depois) return;
  const fe = $('#f-e'), fd = $('#f-d'), e_ = +fe.value || 0, d_ = +fd.value || 0;
  const alvo = e_ && !d_ ? fe : d_ && !e_ ? fd : ($('#dlg').dataset.ult === 'D' ? fd : fe);
  const delta = campo === 'ini' ? antes - depois : depois - antes;
  const outro = alvo === fe ? fd : fe, novo_ = (+alvo.value || 0) * MIN + delta;
  alvo.value = Math.round(Math.max(0, novo_) / MIN);
  if (novo_ < 0) outro.value = Math.round(Math.max(0, (+outro.value || 0) * MIN + novo_) / MIN); // o que faltou sai do outro peito
  if ($('#f-fim').value && $('#f-ini').value) $('#f-fim').value = paraInput(lerCampo('#f-ini') + somaPeito());
}
function formulario(e, ehNovo) {
  const t = lados(e), op = (v, n, atual) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${n}</option>`;
  const sono = e.type === 'sono', peito = e.type === 'mamada' && e.modo === 'peito', aberta = !e.end && !ehNovo;
  const titulo = { sono: 'Sono', mamada: e.modo === 'mamadeira' ? 'Mamadeira' : 'Peito', fralda: 'Fralda' }[e.type];
  let corpo = `<div class="tbloco"><div class="trot">${sono ? 'Dormiu às' : peito ? 'Começou às' : 'Horário'}</div><div class="thora" id="t-ini"></div>${passos('passo', 'ini:')}</div>`;
  if (sono || peito) corpo += `<div class="tbloco"><div class="trot">${sono ? 'Acordou às' : 'Terminou às'}</div><div class="thora" id="t-fim"></div>${passos('passo', 'fim:')}<div class="extras"><button data-a="fimAgora">Agora</button>${sono || aberta ? `<button data-a="fimVazio">${sono ? 'Ainda dormindo' : 'Ainda mamando'}</button>` : ''}</div></div><div class="durou" id="t-dur"></div>`;
  if (e.type === 'fralda') corpo += `<label>Tipo</label><select id="f-tipo">${op('xixi', 'Xixi', e.tipo)}${op('coco', 'Cocô', e.tipo)}${op('ambos', 'Ambos', e.tipo)}</select>`;
  if (e.type === 'mamada' && e.modo === 'mamadeira') corpo += `<label>Volume (ml)</label><input type="number" inputmode="numeric" min="0" id="f-ml" value="${esc(e.ml)}"><label>Leite</label><select id="f-leite">${op('Leite materno', 'Leite materno', e.leite)}${op('Fórmula', 'Fórmula', e.leite)}</select>`;
  if (e.type === 'mamada' && e.modo === 'peito') corpo += `<div class="row"><div><label>Esquerdo (minutos)</label><input type="number" min="0" id="f-e" value="${Math.round(t.E / MIN)}"></div><div><label>Direito (minutos)</label><input type="number" min="0" id="f-d" value="${Math.round(t.D / MIN)}"></div></div>`;
  corpo += `<details class="exato"><summary>Digitar o horário exato</summary><label>${sono ? 'Início' : 'Horário'}</label><input type="datetime-local" id="f-ini" value="${paraInput(e.start)}">${sono || peito ? `<label>Fim${sono ? ' (vazio = ainda dormindo)' : aberta ? ' (vazio = ainda mamando)' : ''}</label><input type="datetime-local" id="f-fim" value="${paraInput(e.end)}">` : ''}</details>`;
  if (peito) corpo += `<div class="sub" style="margin-top:8px">Mexer no início ou no fim acerta os minutos do peito sozinho. Se quiser, corrija os minutos acima.</div>`;
  const dlg = $('#dlg');
  dlg.innerHTML = `<div class="tit">${titulo}</div><div class="sub">${ehNovo ? 'Novo registro' : 'Acertar registro'}</div>${corpo}<div class="row" style="margin-top:16px">${ehNovo ? '' : '<button id="f-del">Apagar</button>'}<button id="f-x">Cancelar</button><button id="f-ok" class="btn-sono">Salvar</button></div>`;
  dlg.dataset.ult = e.lado || e.ultimo || 'E';
  dlg.showModal();
  atualizaTempos();
  dlg.oninput = ev => {
    if (peito) {
      const id = ev.target.id, ini = lerCampo('#f-ini'), fim = lerCampo('#f-fim');
      if (id === 'f-ini') sincPeito('ini', dlg._ini, ini);
      else if (id === 'f-fim') sincPeito('fim', dlg._fim || (dlg._ini + somaPeito()), fim);
      else if ((id === 'f-e' || id === 'f-d') && fim && ini) $('#f-fim').value = paraInput(ini + somaPeito());
    }
    atualizaTempos();
  };
  $('#f-x').onclick = () => dlg.close();
  if (!ehNovo) $('#f-del').onclick = () => { if (confirm('Apagar este registro?')) { salvar({ ...e, deleted: true, end: e.end || Date.now() }); dlg.close(); } };
  const antes = id => $(id) && $(id).value, orig = { ini: antes('#f-ini'), fim: antes('#f-fim'), e: antes('#f-e'), d: antes('#f-d') };
  $('#f-ok').onclick = () => {
    const atual = eventos[e.id] || e; // o outro celular pode ter mexido enquanto o formulário estava aberto
    const mudou = (id, k) => $(id).value !== orig[k];
    const ini = mudou('#f-ini', 'ini') ? new Date($('#f-ini').value).getTime() : atual.start; // o campo não guarda segundos
    if (!ini || ini > Date.now() + 5 * MIN) return alert('Confira o horário de início.');
    const n = { ...atual, start: ini };
    if (e.type === 'sono') {
      const v = $('#f-fim').value;
      if (mudou('#f-fim', 'fim')) n.end = v ? new Date(v).getTime() : null;
      if (n.end && n.end <= ini) return alert('O fim precisa ser depois do início.');
      if (n.end && n.end > Date.now() + 5 * MIN) return alert('Confira o horário em que ela acordou: está no futuro.');
      const outro = aberto('sono');
      if (!n.end && outro && outro.id !== e.id) return alert('Já existe um sono em andamento. Termine-o antes.');
    } else if (e.type === 'fralda') { n.tipo = $('#f-tipo').value; n.end = ini; }
    else if (e.modo === 'mamadeira') { n.ml = +$('#f-ml').value || 0; n.leite = $('#f-leite').value; n.end = ini; }
    else {
      const E = (+$('#f-e').value || 0) * MIN, D = (+$('#f-d').value || 0) * MIN, fimV = $('#f-fim').value;
      if (!fimV && !atual.end && !ehNovo) { // continua mamando: segue contando
        const t = lados(atual), l = atual.lado || atual.ultimo;
        if (mudou('#f-e', 'e') || mudou('#f-d', 'd')) {
          if (mudou('#f-e', 'e')) t.E = E;
          if (mudou('#f-d', 'd')) t.D = D;
        } else t[l] = Math.max(0, t[l] + atual.start - ini);
        n.tE = t.E; n.tD = t.D; n.desde = atual.lado ? Date.now() : null;
      } else { // terminada: o fim é o início mais os minutos de cada peito
        if (!fimV) return alert('Informe quando terminou.');
        n.tE = E; n.tD = D; n.lado = null; n.desde = null; n.end = ini + E + D;
        n.ultimo = atual.lado || atual.ultimo || (D && !E ? 'D' : 'E');
        if (n.end > Date.now() + 5 * MIN) return alert('Confira o horário: o fim está no futuro.');
      }
    }
    salvar(n); dlg.close();
  };
}

/* ---------- ações ---------- */
const troca = (m, lado) => {
  const t = lados(m);
  return { ...m, tE: t.E, tD: t.D, lado, desde: lado ? Date.now() : null, ultimo: lado || m.ultimo };
};
const acoes = {
  dormiu: () => aberto('sono') || salvar(novo({ type: 'sono', start: Date.now(), end: null })),
  acordou: () => { const s = aberto('sono'); if (s) salvar({ ...s, end: Date.now() }); },
  peito: l => aberto('mamada') || salvar(novo({ type: 'mamada', modo: 'peito', start: Date.now(), end: null, tE: 0, tD: 0, lado: l, desde: Date.now(), ultimo: l })),
  lado: l => salvar(troca(aberto('mamada'), l)),
  pausa: () => salvar(troca(aberto('mamada'), null)),
  ajSono: v => moverInicioSono(+v),
  ajMama: v => moverInicioMama(+v),
  soneca: () => formulario(novo({ type: 'sono', start: Date.now() - 60 * MIN, end: Date.now() }), true),
  passo: v => { // botões do editor: move só o início OU só o fim
    const [campo, n] = v.split(':'), inp = $('#f-' + campo), peito = ehPeito();
    const base = inp.value ? new Date(inp.value).getTime() : peito && campo === 'fim' ? lerCampo('#f-ini') + somaPeito() : Date.now();
    const novo_ = Math.min(base + (+n) * MIN, Date.now() + 5 * MIN);
    inp.value = paraInput(novo_);
    sincPeito(campo, base, novo_);
    atualizaTempos();
  },
  fimAgora: () => {
    const base = lerCampo('#f-fim') || (ehPeito() ? lerCampo('#f-ini') + somaPeito() : null);
    $('#f-fim').value = paraInput(Date.now());
    sincPeito('fim', base, Date.now());
    atualizaTempos();
  },
  fimVazio: () => { $('#f-fim').value = ''; atualizaTempos(); },
  fimMama: () => salvar({ ...troca(aberto('mamada'), null), end: Date.now() }),
  mamadeira: () => formulario(novo({ type: 'mamada', modo: 'mamadeira', start: Date.now(), ml: '', leite: 'Fórmula' }), true),
  fralda: v => salvar(novo({ type: 'fralda', tipo: v, start: Date.now(), end: Date.now() })),
  editar: id => formulario(eventos[id], false),
  add: v => {
    const start = diaVisto ? meiaNoite(diaVisto) + DIA / 2 : Date.now() - (v === 'sono' ? 60 * MIN : 0);
    if (v === 'sono') formulario(novo({ type: 'sono', start, end: start + 60 * MIN }), true);
    else if (v === 'fralda') formulario(novo({ type: 'fralda', tipo: 'xixi', start }), true);
    else if (confirm('Foi no peito?\n\nOK = peito · Cancelar = mamadeira')) formulario(novo({ type: 'mamada', modo: 'peito', start, end: start, tE: 0, tD: 0 }), true);
    else formulario(novo({ type: 'mamada', modo: 'mamadeira', start, ml: '', leite: 'Fórmula' }), true);
  },
  dia: v => { diaVisto = Math.max(0, diaVisto + +v); desenhar(); },
  perfil: () => { const p = { nome: $('#nome').value.trim(), nasc: $('#nasc').value }; document.activeElement.blur(); salvarPerfil(p); },
  entrar: () => firebase.auth().signInWithEmailAndPassword($('#email').value.trim(), $('#senha').value)
    .then(() => { document.activeElement.blur(); desenhar(); }).catch(() => alert('E-mail ou senha não conferem, ou está sem internet.')),
  sair: () => firebase.auth().signOut(),
  exportar: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ perfil, eventos })], { type: 'application/json' }));
    a.download = 'diario-bebe-' + paraInput(Date.now()).slice(0, 10) + '.json';
    a.click();
  },
  importar: () => {
    const arq = $('#arq');
    arq.onchange = async () => {
      try {
        const d = JSON.parse(await arq.files[0].text());
        for (const e of Object.values(d.eventos)) if (!eventos[e.id] || e.updated > eventos[e.id].updated) salvar(e);
        if (d.perfil && d.perfil.updated > perfil.updated) salvarPerfil(d.perfil);
        alert('Cópia restaurada.');
      } catch { alert('Não consegui ler esse arquivo.'); }
    };
    arq.click();
  }
};
document.addEventListener('click', ev => {
  const nav = ev.target.closest('[data-aba]');
  if (nav) {
    aba = nav.dataset.aba; diaVisto = 0; $('#app').dataset.tela = '';
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b === nav));
    document.activeElement.blur(); desenhar(); return;
  }
  const b = ev.target.closest('[data-a]');
  if (b) acoes[b.dataset.a](b.dataset.v);
});

/* relógios ao vivo sem redesenhar a tela (não rouba o toque) */
setInterval(() => {
  const c = $('[data-desde]'); if (c) c.textContent = relogio(Date.now() - c.dataset.desde);
  const m = aberto('mamada');
  if (m) { const t = lados(m); document.querySelectorAll('[data-lado]').forEach(x => x.textContent = relogio(t[x.dataset.lado])); }
}, 1000);
setInterval(() => aba === 'hoje' && desenhar(), MIN);

/* ---------- sincronização (só quando config.js estiver preenchido) ---------- */
async function ligarNuvem() {
  if (!window.FIREBASE_CONFIG) return;
  const v = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  for (const m of ['app', 'auth', 'firestore']) await new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = v + m + '-compat.js'; s.onload = ok; s.onerror = falha; document.head.append(s);
  });
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const banco = firebase.firestore();
  await banco.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  let parar = [];
  firebase.auth().onAuthStateChanged(u => {
    usuario = u; db = u ? banco : null; parar.forEach(f => f()); parar = [];
    status = u ? 'Conectando...' : 'Entre para sincronizar os dois celulares';
    desenhar();
    if (!u) return;
    let primeira = true;
    parar.push(base().collection('eventos').onSnapshot({ includeMetadataChanges: true }, snap => {
      const remotos = {};
      snap.forEach(d => {
        const e = d.data(); remotos[e.id] = e;
        if (!eventos[e.id] || e.updated >= eventos[e.id].updated) eventos[e.id] = e;
      });
      if (primeira && !snap.metadata.fromCache) {
        primeira = false;
        for (const e of Object.values(eventos))
          if (!remotos[e.id] || remotos[e.id].updated < e.updated) base().collection('eventos').doc(e.id).set(e).catch(erroSync);
      }
      status = snap.metadata.fromCache || snap.metadata.hasPendingWrites ? 'Sem internet ou enviando: nada se perde' : 'Sincronizado';
      guardar(); desenhar();
    }, erroSync));
    parar.push(base().onSnapshot(d => {
      const p = d.data() && d.data().perfil;
      if (p && p.updated > perfil.updated) { perfil = p; guardar(); desenhar(); }
      else if (!d.metadata.fromCache && perfil.updated > (p ? p.updated : 0)) base().set({ perfil }).catch(erroSync);
    }, erroSync));
  });
}
desenhar();
ligarNuvem().catch(() => { status = 'Sem internet: registrando só neste celular'; desenhar(); });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
