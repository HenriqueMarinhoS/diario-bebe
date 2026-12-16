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
function descrever(e) {
  if (e.type === 'sono') return `😴 Sono ${ehNoite(e.start) ? 'noturno' : 'diurno'} · ${e.end ? dur(e.end - e.start) : 'dormindo'}`;
  if (e.type === 'fralda') return `🧷 Fralda · ${{ xixi: 'xixi', coco: 'cocô', ambos: 'xixi e cocô' }[e.tipo]}`;
  if (e.modo === 'mamadeira') return `🍼 Mamadeira · ${e.ml ? e.ml + ' ml' : 'sem volume'} · ${esc(e.leite)}`;
  const t = lados(e);
  return `🤱 Peito · E ${dur(t.E)} · D ${dur(t.D)}${e.end ? '' : ' · mamando'}`;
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

/* ---------- acerto em tempo real (positivo = começou antes) ---------- */
function ajustar(tipo, min) {
  const e = aberto(tipo); if (!e) return;
  let ms = min * MIN;
  if (tipo === 'mamada') { // o tempo entra no peito em uso (ou no último, se pausado)
    const t = lados(e), l = e.lado || e.ultimo;
    ms = Math.max(ms, -t[l]);
    t[l] += ms;
    return salvar({ ...e, start: e.start - ms, tE: t.E, tD: t.D, desde: e.lado ? Date.now() : null });
  }
  let ini = Math.min(e.start - ms, Date.now());
  const ant = lista().find(x => x.type === tipo && x.end && x.start < e.start);
  if (ant && ms > 0) ini = Math.max(ini, Math.min(ant.end, e.start)); // não invade o sono anterior
  if (ini === e.start) { if (ms > 0) alert('O sono anterior terminou às ' + hora(ant.end) + '.'); return; }
  salvar({ ...e, start: ini });
}
const controles = (e, acao, texto) => `<div class="sub" style="margin-top:10px">${texto}</div><div class="row ajuste">${[-5, -1, 1, 5, 15].map(n =>
  `<button data-a="${acao}" data-v="${n}">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}</div><button class="link" data-a="editar" data-v="${esc(e.id)}">✏️ Acertar o horário exato</button>`;

/* ---------- telas ---------- */
function telaHoje() {
  const sono = aberto('sono'), mama = aberto('mamada');
  const ult = t => lista().find(e => e.type === t && e.end);
  const us = ult('sono'), um = ult('mamada'), uf = ult('fralda'), r = totais(meiaNoite());
  const ha = (e, campo) => e ? 'há ' + dur(Date.now() - e[campo]) : 'sem registro';

  const cSono = sono
    ? `<div class="card"><div class="sub">Dormindo desde ${hora(sono.start)}</div><div class="timer" data-desde="${sono.start}">${relogio(Date.now() - sono.start)}</div>${controles(sono, 'ajSono', 'Dormiu antes? Some os minutos:')}<button class="sono big" style="width:100%" data-a="acordou">☀️ Acordou</button></div>`
    : `<div class="card"><div class="sub">Acordada ${us ? 'há ' + dur(Date.now() - us.end) : '(sem registro)'}</div><button class="sono big" style="width:100%;margin-top:8px" data-a="dormiu">😴 Dormiu</button></div>`;

  let cMama;
  if (mama) {
    const t = lados(mama);
    cMama = `<div class="card"><div class="sub">Mamando desde ${hora(mama.start)} ${mama.lado ? '' : '(pausado)'}</div><div class="row" style="margin:8px 0">${['E', 'D'].map(l =>
      `<button class="big ${mama.lado === l ? 'mama' : ''}" data-a="lado" data-v="${l}">${l === 'E' ? 'Esquerdo' : 'Direito'}<br><span data-lado="${l}">${relogio(t[l])}</span></button>`).join('')}</div>${controles(mama, 'ajMama', 'Começou antes? Some os minutos no peito ' + ((mama.lado || mama.ultimo) === 'E' ? 'esquerdo:' : 'direito:'))}<div class="row"><button data-a="pausa">Pausar</button><button class="mama" data-a="fimMama">Terminar</button></div></div>`;
  } else {
    cMama = `<div class="card"><div class="sub">Última mamada ${ha(um, 'start')}${um && um.ultimo ? ' · terminou no ' + (um.ultimo === 'E' ? 'esquerdo' : 'direito') : ''}</div><div class="row" style="margin-top:8px"><button class="mama big" data-a="peito" data-v="E">Peito E</button><button class="mama big" data-a="peito" data-v="D">Peito D</button><button class="mama big" data-a="mamadeira">🍼</button></div></div>`;
  }
  const cFral = `<div class="card"><div class="sub">Última fralda ${ha(uf, 'start')}</div><div class="row" style="margin-top:8px">${[['xixi', 'Xixi'], ['coco', 'Cocô'], ['ambos', 'Ambos']].map(([v, n]) => `<button class="fral big" data-a="fralda" data-v="${v}">${n}</button>`).join('')}</div></div>`;
  const idade = idadeDias();
  return `<h1>${esc(perfil.nome || 'Diário do Bebê')}</h1><div class="sub">${idade === null ? 'Preencha o nome e o nascimento em Ajustes' : idade + ' dias de vida'}</div>
  ${cSono}${cMama}${cFral}
  <h2>HOJE</h2><div class="card">😴 ${dur(r.dia + r.noite)} <span class="sub">(diurno ${dur(r.dia)}, noturno ${dur(r.noite)})</span><br>🤱 Mamadas: ${r.mamadas} <span class="sub">(E ${dur(r.E)}, D ${dur(r.D)}, mamadeira ${r.ml} ml)</span><br>🧷 Fraldas: ${r.fraldas} <span class="sub">(${r.xixi} com xixi, ${r.coco} com cocô)</span></div>
  <p class="sub" style="margin-top:12px">${previsao(us, !!sono)}</p>`;
}

function telaHist() {
  const ini = meiaNoite(diaVisto), d = new Date(ini); d.setDate(d.getDate() + 1);
  const itens = lista().filter(e => e.start >= ini && e.start < d.getTime());
  return `<h1>Histórico</h1>
  <div class="row"><button data-a="dia" data-v="1">◀</button><button disabled>${new Date(ini).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</button><button data-a="dia" data-v="-1">▶</button></div>
  <h2>ADICIONAR ALGO QUE JÁ PASSOU</h2><div class="row"><button data-a="add" data-v="sono">Sono</button><button data-a="add" data-v="mamada">Mamada</button><button data-a="add" data-v="fralda">Fralda</button></div>
  <div class="card">${itens.map(e => `<div class="item" data-a="editar" data-v="${esc(e.id)}"><span>${hora(e.start)}</span><div>${descrever(e)}</div></div>`).join('') || '<span class="sub">Nada registrado neste dia.</span>'}</div>`;
}

function telaSemana() {
  const linhas = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const ini = meiaNoite(i), r = totais(ini);
    return `<tr><td>${new Date(ini).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</td><td>${dur(r.dia)}</td><td>${dur(r.noite)}</td><td>${r.mamadas}</td><td>${r.ml}</td><td>${r.xixi}</td><td>${r.coco}</td></tr>`;
  }).join('');
  return `<h1>Últimos 7 dias</h1><div class="sub">Para mostrar ao pediatra. O dia de hoje ainda está incompleto.</div>
  <div class="card"><table><tr><th>Dia</th><th>Sono dia</th><th>Sono noite</th><th>Mama­das</th><th>ml</th><th>Xixi</th><th>Cocô</th></tr>${linhas}</table></div>`;
}

function telaAjustes() {
  const nuvem = !window.FIREBASE_CONFIG ? '<p class="sub">A sincronização entre os dois celulares ainda não foi ligada.</p>'
    : usuario ? `<p class="sub">Conectado como ${esc(usuario.email)}</p><button data-a="sair">Sair</button>`
      : '<label>E-mail</label><input id="email" type="email"><label>Senha</label><input id="senha" type="password"><button data-a="entrar" class="sono" style="width:100%;margin-top:10px">Entrar</button>';
  return `<h1>Ajustes</h1><div class="card"><label>Nome do bebê</label><input id="nome" value="${esc(perfil.nome)}"><label>Data de nascimento</label><input id="nasc" type="date" value="${esc(perfil.nasc)}"><button data-a="perfil" style="width:100%;margin-top:10px">Salvar</button></div>
  <div class="card"><b>Sincronização</b><p class="sub">${esc(status)}</p>${nuvem}</div>
  <div class="card"><b>Cópia de segurança</b><div class="row" style="margin-top:8px"><button data-a="exportar">Salvar cópia</button><button data-a="importar">Restaurar</button></div><input id="arq" type="file" accept=".json" hidden></div>`;
}

function desenhar() {
  const foco = document.activeElement;
  if (aba === 'ajustes' && foco && foco.tagName === 'INPUT') return;
  $('#app').innerHTML = { hoje: telaHoje, hist: telaHist, semana: telaSemana, ajustes: telaAjustes }[aba]();
}

/* ---------- formulário de edição ---------- */
function formulario(e, ehNovo) {
  const t = lados(e), op = (v, n, atual) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${n}</option>`;
  let campos = `<label>Início</label><input type="datetime-local" id="f-ini" value="${paraInput(e.start)}">`;
  if (e.type === 'sono') campos += `<label>Fim (vazio = ainda dormindo)</label><input type="datetime-local" id="f-fim" value="${paraInput(e.end)}">`;
  if (e.type === 'fralda') campos += `<label>Tipo</label><select id="f-tipo">${op('xixi', 'Xixi', e.tipo)}${op('coco', 'Cocô', e.tipo)}${op('ambos', 'Ambos', e.tipo)}</select>`;
  if (e.type === 'mamada' && e.modo === 'mamadeira') campos += `<label>Volume (ml)</label><input type="number" inputmode="numeric" min="0" id="f-ml" value="${esc(e.ml)}"><label>Leite</label><select id="f-leite">${op('Leite materno', 'Leite materno', e.leite)}${op('Fórmula', 'Fórmula', e.leite)}</select>`;
  if (e.type === 'mamada' && e.modo === 'peito') campos += `<div class="row"><div><label>Esquerdo (min)</label><input type="number" min="0" id="f-e" value="${Math.round(t.E / MIN)}"></div><div><label>Direito (min)</label><input type="number" min="0" id="f-d" value="${Math.round(t.D / MIN)}"></div></div>`;
  const dlg = $('#dlg');
  dlg.innerHTML = `<b>${{ sono: 'Sono', mamada: e.modo === 'mamadeira' ? 'Mamadeira' : 'Peito', fralda: 'Fralda' }[e.type]}</b>${campos}<div class="row" style="margin-top:14px">${ehNovo ? '' : '<button id="f-del">Apagar</button>'}<button id="f-x">Cancelar</button><button id="f-ok" class="sono">Salvar</button></div>`;
  dlg.showModal();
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
    } else if (e.type === 'fralda') { n.tipo = $('#f-tipo').value; n.end = ini; }
    else if (e.modo === 'mamadeira') { n.ml = +$('#f-ml').value || 0; n.leite = $('#f-leite').value; n.end = ini; }
    else if (!atual.end && !ehNovo) { // em andamento: continua contando
      const t = lados(atual), l = atual.lado || atual.ultimo;
      if (mudou('#f-e', 'e') || mudou('#f-d', 'd')) {
        if (mudou('#f-e', 'e')) t.E = (+$('#f-e').value || 0) * MIN;
        if (mudou('#f-d', 'd')) t.D = (+$('#f-d').value || 0) * MIN;
      } else t[l] = Math.max(0, t[l] + atual.start - ini); // só mudou o início: a diferença vai para o peito em uso
      n.tE = t.E; n.tD = t.D; n.desde = atual.lado ? Date.now() : null;
    }
    else {
      n.tE = (+$('#f-e').value || 0) * MIN; n.tD = (+$('#f-d').value || 0) * MIN;
      n.lado = null; n.desde = null; n.end = ini + n.tE + n.tD; n.ultimo = e.ultimo || (n.tD ? 'D' : 'E');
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
  ajSono: v => ajustar('sono', +v),
  ajMama: v => ajustar('mamada', +v),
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
    aba = nav.dataset.aba; diaVisto = 0;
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
