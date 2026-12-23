/* Melira Films: movement, films and the budget request */
(() => {
  'use strict';
  const doc = document, raiz = doc.documentElement, corpo = doc.body, R = corpo.dataset.raiz;
  const $ = (s, e = doc) => e.querySelector(s), $$ = (s, e = doc) => [...e.querySelectorAll(s)];
  const calmo = raiz.classList.contains('calmo'), rede = navigator.connection || {}, poupa = !!rede.saveData || /2g/.test(rede.effectiveType || '');
  const pasta = location.protocol === 'file:', emPe = () => matchMedia('(max-aspect-ratio:4/5)').matches;
  const guarda = (k, v) => { try { v === undefined ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* private window */ } }, le = k => { try { return sessionStorage.getItem(k); } catch { return null; } };

  // opened with a double click, a folder has no page of its own: the links gain the name of the file
  if (pasta) $$('a[href]').forEach(a => {
    const h = a.getAttribute('href'); if (/^(\w+:|\/\/|#)/.test(h)) return;
    const [, p, resto] = h.match(/^([^?#]*)(.*)$/); if (p === '' || p.endsWith('/') || p === '..' || p === '.') a.setAttribute('href', p + (p && !p.endsWith('/') ? '/' : '') + 'index.html' + resto);
  });

  /* ---------- silent videos: AV1 where the device opens it, H.264 in the others ---------- */
  function mudo(base, laco = true) {
    const v = doc.createElement('video'); v.muted = v.defaultMuted = true; v.playsInline = true; v.loop = laco; v.preload = 'auto'; v.tabIndex = -1; v.disablePictureInPicture = true; v.setAttribute('aria-hidden', 'true'); v.setAttribute('playsinline', '');
    for (const [f, t] of [['.av1.mp4', 'av01.0.08M.08'], ['.mp4', 'avc1.640028']]) { const s = doc.createElement('source'); s.src = R + base + f; s.type = `video/mp4; codecs="${t}"`; v.append(s); }
    return v;
  }
  let parado = le('parado') === '1'; const vivos = new Set();          // vivos: background videos on the screen now
  const roda_ = v => { if (!parado && !doc.hidden && !($('#pop') || {}).open) v.play().catch(() => {}); };
  function pausaTudo(sim) {
    parado = sim; guarda('parado', sim ? '1' : undefined); raiz.classList.toggle('parado', sim); vivos.forEach(v => sim ? v.pause() : roda_(v)); $$('.esteira').forEach(e => e.classList.toggle('parada', sim));
    $$('[data-pausa]').forEach(b => b.setAttribute('aria-label', sim ? 'Continuar os vídeos de fundo' : 'Pausar os vídeos de fundo'));
  }
  $$('[data-pausa]').forEach(b => b.addEventListener('click', () => pausaTudo(!parado)));
  if (parado) pausaTudo(true);
  doc.addEventListener('visibilitychange', () => vivos.forEach(v => doc.hidden ? v.pause() : roda_(v)));
  const olha = (els, faz, margem = '160px 0px') => { const o = new IntersectionObserver(l => l.forEach(e => faz(e.target, e.isIntersecting)), { rootMargin: margem }); els.forEach(e => o.observe(e)); return o; };

  olha($$('[data-laco]'), (l, visto) => {
    if (poupa) return;
    if (visto && !l.v) { const v = l.v = mudo(emPe() && l.dataset.lacoCel || l.dataset.laco); v.style.opacity = 0; v.addEventListener('playing', () => { v.style.opacity = 1; }, { once: true }); l.append(v); }
    if (!l.v) return;
    if (visto) { vivos.add(l.v); roda_(l.v); } else { vivos.delete(l.v); l.v.pause(); }
  });

  /* ---------- one video made of scenes: tells which one is on, and jumps over the ones that left the site ---------- */
  function cenas(v, T, muda, anda) {          // T: [start, end] of each scene
    const falta = n => T[n + 1] ? T[n + 1][0] > T[n][1] + .01 : T[n][1] < v.duration - .1; let i = -1, quadro = 0, visto = false, t = 0, antes = 0; if (T[0][0] > .05) v.currentTime = T[0][0];
    const passo = agora => {
      quadro = 0; const real = v.currentTime, dt = Math.min(.1, (agora - antes) / 1000); antes = agora;
      t = v.paused || Math.abs(real - t) > .18 ? real : t + dt + (real - t - dt) * .12;          // the clock of the video comes in steps; the page does not
      let k = T.findIndex(([a, b], n) => t >= a - .001 && t < (falta(n) ? b - .045 : b));
      if (k < 0) {          // the film of the next scene left the site: jump over it, without showing even one frame
        k = Math.max(0, T.findIndex(([a]) => a > t)); if (!v.seeking && real < v.duration - .1 && Math.abs(real - T[k][0]) > .05) { v.currentTime = T[k][0] + .01; t = T[k][0]; }
      }
      if (k !== i) muda(i = k); if (anda) anda(k, Math.min(1, Math.max(0, (t - T[k][0]) / (T[k][1] - T[k][0])))); if (visto) pede();
    };
    const pede = () => { if (!quadro) quadro = requestAnimationFrame(passo); };
    return { liga: s => { visto = s; if (s) { antes = performance.now(); pede(); } }, vai: n => { v.currentTime = T[n][0] + .04; t = v.currentTime; roda_(v); pede(); } };
  }

  const filmes = (() => { try { return JSON.parse($('#filmes').textContent); } catch { return []; } })(), filme = id => filmes.find(f => f.id === id);

  const fundo = $('[data-abertura]'); let comecaAbertura = () => {};
  if (fundo) {
    const feitos = {}; let pronto = false, solto = false, naTela = true, at = null;
    // one framing for wide screens and another for the phone standing. The scenes [start, end] only come when a film left the site: the player then jumps over the hole
    const faz = cel => {
      const v = mudo(cel ? fundo.dataset.aberturaCel : fundo.dataset.abertura), C = cel ? fundo.dataset.cenasCel : fundo.dataset.cenas, T = C ? JSON.parse(C) : null;
      v.style.opacity = 0; v.addEventListener('playing', () => { v.style.opacity = 1; }, { once: true }); return { v, vazio: !!T && !T.length, liga: T && T.length ? cenas(v, T, () => {}).liga : () => {} };
    };
    const escolhe = () => { const k = emPe() ? 'cel' : 'pc'; return feitos[k] = feitos[k] || faz(k === 'cel'); }; at = escolhe();
    const poe = () => { if (!at.vazio && !at.v.isConnected) fundo.append(at.v); };
    const segue = () => { if (at.vazio) return; if (naTela) { vivos.add(at.v); roda_(at.v); } else { vivos.delete(at.v); at.v.pause(); } at.liga(naTela); };
    comecaAbertura = tocar => { if (poupa) return; pronto = true; poe(); if (tocar) { solto = true; segue(); } };
    olha([fundo], (_, s) => { naTela = s; if (solto) segue(); }, '0px');
    // the phone was turned: the other framing takes over
    matchMedia('(max-aspect-ratio:4/5)').addEventListener('change', () => {
      const velho = at; at = escolhe(); if (at === velho) return; velho.liga(false); velho.v.pause(); vivos.delete(velho.v); velho.v.remove(); if (pronto) poe(); if (solto) segue();
    });
  }

  const proc = $('[data-processo]');
  if (proc && !poupa) {
    const tela = $('[data-video]', proc), etapas = $$('.etapa', proc); let v = null, liga = null;
    olha([tela], (_, s) => {
      if (s && !v) {
        v = mudo(tela.dataset.video); v.style.opacity = 0; v.addEventListener('playing', () => { v.style.opacity = 1; }, { once: true }); tela.append(v);
        const c = cenas(v, etapas.map(e => [+e.dataset.t, +e.dataset.f]), k => etapas.forEach((e, n) => { e.classList.toggle('agora', n === k); e.setAttribute('aria-current', n === k ? 'step' : 'false'); if (n !== k) e.style.setProperty('--p', 0); }), (k, p) => etapas[k].style.setProperty('--p', p.toFixed(3)));
        liga = c.liga; etapas.forEach((e, n) => e.addEventListener('click', () => c.vai(n)));
      }
      if (!v) return; if (s) { vivos.add(v); roda_(v); } else { vivos.delete(v); v.pause(); } liga(s);
    }, '80px 0px');
  }

  /* ---------- entrance: the light of the logo opens and the site shows up inside it ---------- */
  const entrada = $('.entrada');
  if (entrada && raiz.classList.contains('entra') && window.__entrada) {
    const v = window.__entrada, alto = v.src.includes('-cel'); let fase = 0;          // the head of the page already asked for this video
    const acaba = () => { if (fase > 2) return; fase = 3; entrada.remove(); raiz.classList.remove('entra'); };
    const apaga = () => { if (fase > 1) return; fase = 2; comecaAbertura(true); entrada.classList.add('apaga'); entrada.addEventListener('animationend', acaba, { once: true }); setTimeout(acaba, 700); solta(); };
    const luz = () => {
      if (fase > 1) return; if (calmo || !CSS.supports('mask-image', 'conic-gradient(#000,#000)')) return apaga();
      fase = 2; comecaAbertura(true); const [w, h, x, y] = alto ? [1080, 2400, 576.8, 1211.5] : [1920, 1080, 1019, 558.4], e = Math.max(innerWidth / w, innerHeight / h);
      entrada.style.setProperty('--x', (innerWidth / 2 + (x - w / 2) * e).toFixed(1) + 'px'); entrada.style.setProperty('--y', (innerHeight / 2 + (y - h / 2) * e).toFixed(1) + 'px');
      entrada.classList.add('luz'); entrada.addEventListener('animationend', acaba, { once: true }); setTimeout(acaba, 1300); solta();
    };
    const confere = () => { if (fase > 1) return; if (v.currentTime >= (calmo ? 1.4 : 1.62) || v.ended) return luz(); requestAnimationFrame(confere); }, ja = performance.now();
    const sai = e => { if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; apaga(); }, ev = ['keydown', 'wheel', 'touchmove', 'click'];
    const solta = () => ev.forEach(n => removeEventListener(n, sai)); ev.forEach(n => addEventListener(n, sai, { passive: true }));
    v.addEventListener('playing', () => { if (fase) return; fase = 1; confere(); setTimeout(() => comecaAbertura(false), 250); }, { once: true });
    v.addEventListener('error', apaga); entrada.prepend(v); v.play().catch(apaga); setTimeout(() => { if (!fase) apaga(); }, Math.max(300, Math.min(1500, 2200 - ja))); setTimeout(() => { if (fase < 2) (v.currentTime > 1.25 ? luz : apaga)(); }, Math.max(900, 2700 - ja));          // a slow connection does not hold the visitor
  } else { if (entrada) entrada.remove(); raiz.classList.remove('entra'); comecaAbertura(true); }

  const ano = $('[data-ano]'), hoje = new Date().getFullYear(); if (ano && hoje > +ano.textContent && hoje < 2100) ano.textContent = hoje;

  /* ---------- header and menus ---------- */
  const topo = () => raiz.classList.toggle('rolou', scrollY > 24 || corpo.classList.contains('cheio')); topo(); addEventListener('scroll', topo, { passive: true });
  const tem = $('.tem'), chave = $('.abre-sub');
  if (tem) {
    const poe = s => { tem.classList.toggle('aberto', s); chave.setAttribute('aria-expanded', s); }; chave.addEventListener('click', () => poe(!tem.classList.contains('aberto')));
    tem.addEventListener('keydown', e => { if (e.key === 'Escape' && tem.classList.contains('aberto')) { poe(false); chave.focus(); } }); tem.addEventListener('focusout', e => { if (!tem.contains(e.relatedTarget)) poe(false); }); $$('.sub a').forEach(a => a.addEventListener('click', () => { poe(false); a.blur(); }));
    doc.addEventListener('pointerdown', e => { if (!tem.contains(e.target)) poe(false); }); tem.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') poe(false); });
  }
  const menu = $('#menu'), abreMenu = $('.abre-menu');
  if (menu) { abreMenu.addEventListener('click', () => menu.showModal()); $('.fecha-menu').addEventListener('click', () => menu.close()); $$('a', menu).forEach(a => a.addEventListener('click', () => menu.close())); matchMedia('(min-width:1101px)').addEventListener('change', e => { if (e.matches && menu.open) menu.close(); }); }

  /* ---------- sections arrive whole ---------- */
  const surge = $$('.surge');          // without this script every section is simply there
  if (surge.length) {
    const o = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('viu'); o.unobserve(e.target); } }), { rootMargin: '99999px 0px -9% 0px' });
    surge.forEach(e => { if (e.getBoundingClientRect().top < innerHeight * .91) e.classList.add('viu'); else o.observe(e); }); raiz.classList.add('anda');
  }

  const reel = $('.reel');
  if (reel && !calmo) { let q = 0; const cresce = () => { q = 0; const r = reel.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .94) - .06)); reel.style.setProperty('--z', (1 - (1 - p) ** 1.7).toFixed(4)); }; cresce(); const pede = () => { q = q || requestAnimationFrame(cresce); }; addEventListener('scroll', pede, { passive: true }); addEventListener('resize', pede); }

  // the film shows itself when the pointer rests on it; on the phone, when it is in the middle of the screen
  const previas = $$('.capa[data-previa]');
  if (previas.length && !poupa) {
    const toca = c => { if (parado) return; if (!c.v) { c.v = mudo(c.dataset.previa); c.v.addEventListener('playing', () => c.quer && c.classList.add('vivo')); $('img', c).after(c.v); } c.quer = true; if (c.v.readyState > 2) c.classList.add('vivo'); c.v.play().catch(() => {}); };
    const para = c => { c.quer = false; c.classList.remove('vivo'); if (c.v) c.v.pause(); };
    if (matchMedia('(hover:hover)').matches) previas.forEach(c => { c.addEventListener('pointerenter', () => toca(c)); c.addEventListener('pointerleave', () => para(c)); c.addEventListener('focus', () => { if (c.matches(':focus-visible')) toca(c); }); c.addEventListener('blur', () => para(c)); });
    else olha(previas, (c, s) => s ? toca(c) : para(c), '-38% 0px -38% 0px');
  }

  $$('[data-troca]').forEach(s => { const b = $$('button', s), f = $$('.troca img', s), poe = k => { b.forEach((x, n) => { x.classList.toggle('agora', n === k); x.setAttribute('aria-pressed', n === k); }); f.forEach((x, n) => { if (n === k) x.loading = 'eager'; x.classList.toggle('agora', n === k); }); }; b.forEach((x, n) => { x.addEventListener('click', () => poe(n)); x.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') poe(n); }); }); });

  const guia = $('.guia');
  if (guia) { const links = $$('a', guia), alvo = links.map(a => $(a.hash)); const marca = () => { const y = innerHeight * .4; let k = -1; alvo.forEach((s, n) => { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) k = n; }); links.forEach((a, n) => { const s = n === k; if (s !== a.classList.contains('agora')) { a.classList.toggle('agora', s); s ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (s && guia.scrollWidth > guia.clientWidth) guia.scrollTo({ left: a.offsetLeft - 20, behavior: calmo ? 'auto' : 'smooth' }); } }); }; marca(); addEventListener('scroll', marca, { passive: true }); }

  /* ---------- filters of the portfolio ---------- */
  const filtros = $$('.filtros button');
  if (filtros.length) {
    const lista = $('.filmes.todas'), itens = $$('.filme', lista), conta = $('#contagem'), aplica = (cat, avisa) => {
      filtros.forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat)); let n = 0; itens.forEach(i => { const s = !cat || i.dataset.cat === cat; i.hidden = !s; n += s; }); lista.classList.toggle('par', itens.filter(i => !i.hidden && i.classList.contains('v')).length % 2 === 0); lista.classList.toggle('todas', !cat); lista.classList.toggle('filtrada', !!cat); lista.dataset.n = n;
      if (avisa) conta.textContent = n + (n === 1 ? ' produção' : ' produções');
    };
    const doHash = () => { const b = filtros.find(x => x.dataset.ancora && '#' + x.dataset.ancora === location.hash); aplica(b ? b.dataset.cat : '', false); }; doHash(); addEventListener('hashchange', doHash);
    filtros.forEach(b => b.addEventListener('click', () => { aplica(b.dataset.cat, true); history.replaceState(history.state, '', b.dataset.ancora ? '#' + b.dataset.ancora : location.pathname + location.search); }));
  }

  let abriu = -9e9; const abrindo = d => { abriu = performance.now(); d.classList.add('abrindo'); setTimeout(() => d.classList.remove('abrindo'), 500); };          // the second click of a double click does nothing,
  doc.addEventListener('click', e => { if (e.detail > 1 && performance.now() - abriu < 1000) { e.preventDefault(); e.stopPropagation(); } }, true);          // even a slow one (Windows allows up to 900 ms)
  /* ---------- dialog with a message ---------- */
  function avisa({ titulo, texto, mensagem, link }) {
    const d = doc.createElement('dialog'); d.className = 'aviso'; d.setAttribute('aria-labelledby', 'av-t'); const h = doc.createElement('h2'); h.id = 'av-t'; h.textContent = titulo; d.append(h);
    for (const t of texto) { const p = doc.createElement('p'); p.textContent = t; d.append(p); } if (mensagem) { const q = doc.createElement('blockquote'); q.textContent = mensagem; d.append(q); }
    const b = doc.createElement('div'); b.className = 'botoes'; if (link) { const a = doc.createElement('a'); a.className = 'bt'; a.href = link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Abrir o WhatsApp'; b.append(a); }
    const f = doc.createElement('button'); f.type = 'button'; f.className = 'bt cafe'; f.textContent = 'Fechar'; f.addEventListener('click', () => d.close()); b.append(f); d.append(b);
    d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove()); corpo.append(d); d.showModal(); abrindo(d);
  }
  const FALTA = ['O número do WhatsApp da Melira ainda não foi preenchido. Assim que ele entrar no painel do site, este botão abre a conversa com a mensagem pronta:'];
  doc.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[data-whats]'); if (!a) return; e.preventDefault(); avisa({ titulo: 'Prévia do site', texto: FALTA, mensagem: a.dataset.whats }); });

  /* ---------- budget request ---------- */
  const form = $('#pedido');
  if (form) {
    $('[type=submit]', form).disabled = false; const c = form.elements, erro = (el, t) => { const id = 'erro-' + el.id; let p = $('#' + id); if (!t) { if (p) p.remove(); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); return true; } if (!p) { p = doc.createElement('span'); p.id = id; p.className = 'erro'; el.after(p); } p.textContent = t; el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', id); return false; };
    const REGRAS = { nome: v => v.trim() ? '' : 'Escreva o seu nome.', email: v => !v.trim() || /^\S+@\S+\.\S{2,}$/.test(v.trim()) ? '' : 'Confira o e-mail: falta algo no endereço.', zap: v => v.replace(/\D/g, '').length >= 10 ? '' : 'Escreva o WhatsApp com o DDD.', projeto: v => v.trim() ? '' : 'Conte em poucas palavras o que você precisa.' };
    const ve = n => erro(c[n], REGRAS[n](c[n].value)); Object.keys(REGRAS).forEach(n => c[n].addEventListener('input', () => { if (c[n].getAttribute('aria-invalid')) ve(n); }));
    c.zap.addEventListener('blur', () => { const n = c.zap.value.replace(/\D/g, ''); if (n.length === 10 || n.length === 11) c.zap.value = `(${n.slice(0, 2)}) ${n.slice(2, -4)}-${n.slice(-4)}`; });
    form.addEventListener('submit', e => {
      e.preventDefault(); const ruins = Object.keys(REGRAS).filter(n => !ve(n)); if (ruins.length) { c[ruins[0]].focus(); return; }
      const v = n => (c[n].value || '').trim(), linha = (r, n) => v(n) ? r + ': ' + v(n) : null, m = ['Olá, Melira Films! Quero solicitar um orçamento.', '', 'Nome: ' + v('nome'), linha('Empresa', 'empresa'), linha('E-mail', 'email'), 'WhatsApp: ' + v('zap'), linha('Solução', 'solucao'), '', v('projeto')].filter(x => x !== null).join('\n');
      if (!corpo.dataset.zap) return avisa({ titulo: 'Prévia do site', texto: FALTA, mensagem: m });
      const link = `https://wa.me/${corpo.dataset.zap}?text=${encodeURIComponent(m)}`, w = open(link, '_blank', 'noopener'); avisa({ titulo: 'Obrigado! Falta só enviar.', texto: ['Seu pedido está pronto no WhatsApp. Toque em enviar por lá para ele chegar à nossa equipe.'], link }); void w;
    });
  }

  /* ---------- the floating button gives way to the closing section and the footer ---------- */
  const flutua = $('a.zap'); if (flutua) { const perto = new Set(); olha([...$$('.convite,.pe,.convida,.proximo,.form')], (e, s) => { s ? perto.add(e) : perto.delete(e); flutua.classList.toggle('some', perto.size > 0); }, '0px 0px -12% 0px'); }

  /* ---------- the films, in a pop-up ---------- */
  let P = null;
  function monta() {
    const d = doc.createElement('dialog'); d.id = 'pop'; d.setAttribute('aria-labelledby', 'pop-nome');
    d.innerHTML = `<div class="quadro"><video playsinline preload="none" tabindex="0"></video><svg id="roda" viewBox="0 0 104 120" hidden aria-hidden="true"><path pathLength="112" d="M52 7 97 33v54L52 113 7 87V33Z"/></svg>
<button class="sobre-video" id="som" type="button" hidden><span class="pilula">Ligar o som</span></button><button class="sobre-video" id="play" type="button" hidden aria-label="Tocar o filme"><svg class="hex" viewBox="0 0 104 120" aria-hidden="true"><use href="#i-hex"/></svg></button>
<div class="fim-filme" hidden><button class="bt" type="button" id="de-novo">Ver de novo</button><a class="bt vazio" id="pop-orca">Solicite um orçamento</a><button class="bt vazio" type="button" id="chega">Fechar</button></div></div>
<p id="recado" role="status" hidden></p><div class="legenda"><h2 id="pop-nome"></h2><p></p><a>Ver o projeto</a></div>
<button class="x" type="button" aria-label="Fechar o filme"><svg viewBox="0 0 104 120" aria-hidden="true"><use href="#i-gomo"/><path d="m36 44 32 32M68 44 36 76" fill="none" stroke="#190E0E" stroke-width="8" stroke-linecap="round"/></svg></button>`;
    corpo.append(d); return jogador(d);
  }
  const biblioteca = (n = 2) => window.Hls ? Promise.resolve(window.Hls) : new Promise((ok, falha) => { const s = doc.createElement('script'); s.src = R + 'js/hls.min.js'; s.onload = () => ok(window.Hls); s.onerror = () => { s.remove(); n ? setTimeout(() => biblioteca(n - 1).then(ok, falha), 900) : falha(new Error('player')); }; doc.head.append(s); });
  function jogador(pop) {
    const q = s => $(s, pop), quadro = q('.quadro'), video = q('video'), som = q('#som'), play = q('#play'), fim = q('.fim-filme'), roda = q('#roda'), recado = q('#recado'), ver = q('.legenda a');
    let hls = null, atual = null, espera = 0, tentou = 0, vez = 0, calado = false, dorme = false, baixo = null, refaz = null, volta = null, altura = null, titulo = doc.title;
    const gira = s => { clearTimeout(espera); if (s) espera = setTimeout(() => roda.removeAttribute('hidden'), 350); else roda.setAttribute('hidden', ''); }, diz = t => { recado.textContent = t; recado.hidden = !t; }, larga = () => { if (hls) { hls.destroy(); hls = null; } };
    const SEM = 'O filme não abriu. Confira a internet e toque no play.';
    const solta = () => { vez++; refaz = null; dorme = false; gira(false); larga(); video.onerror = null; video.pause(); video.removeAttribute('src'); video.controls = false; video.load(); const i = q('iframe'); if (i) i.remove(); video.hidden = false; };
    async function toca() {          // with sound when the browser lets it; otherwise it starts silent and offers the sound
      const f = atual, desiste = () => atual !== f || dorme; fim.hidden = play.hidden = som.hidden = true; const sem = !!(f && f.mudo); video.muted = sem;
      try { await video.play(); return; } catch { if (desiste()) return; }
      video.muted = true; try { await video.play(); if (!sem && atual === f) { som.hidden = false; som.focus({ preventScroll: true }); } } catch { if (!desiste()) { play.hidden = false; gira(false); } }
    }
    const comSom = () => { som.hidden = true; video.muted = false; if (!video.volume) video.volume = 1; if (video.currentTime < 15) video.currentTime = 0; video.play().catch(() => {}); video.focus({ preventScroll: true }); };
    async function carrega(f) {
      const minha = ++vez, falha = t => { gira(false); larga(); diz(t); refaz = () => carrega(f); som.hidden = true; play.hidden = false; }; larga(); refaz = null; play.hidden = true; diz(''); tentou = 0;
      if (f.tipo === 'youtube' || f.tipo === 'vimeo') { const i = doc.createElement('iframe'); i.src = f.tipo === 'youtube' ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(f.url)}?autoplay=1&rel=0&playsinline=1` : `https://player.vimeo.com/video/${f.url.replace(/[^\d?=&a-z]/gi, '')}${f.url.includes('?') ? '&' : '?'}autoplay=1&dnt=1`; i.allow = 'autoplay; fullscreen; picture-in-picture'; i.allowFullscreen = true; i.title = f.nome; i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0'; video.hidden = true; video.after(i); return; }
      gira(true); if (f.tipo === 'mp4') { video.onerror = () => { if (minha === vez && video.getAttribute('src')) falha(SEM); }; const u = f.leve && (poupa || /3g/.test(rede.effectiveType || '') || Math.min(screen.width, screen.height) < 600) ? f.leve : f.url; video.src = /^https?:/.test(u) ? u : R + u; return toca(); }
      let Hls; try { Hls = await biblioteca(); } catch { Hls = null; } if (minha !== vez) return;
      if (Hls && Hls.isSupported()) {
        const n = poupa || /3g/.test(rede.effectiveType || '') ? 0 : rede.downlink >= 5 && Math.min(screen.width, screen.height) >= 600 ? 2 : 1, h = hls = new Hls({ startLevel: n, abrEwmaDefaultEstimate: [1, 6, 12][n] * 1e6, startFragPrefetch: true, maxBufferLength: 40, backBufferLength: 60, capLevelToPlayerSize: false });
        h.on(Hls.Events.MANIFEST_PARSED, () => { if (h === hls) h.startLevel = Math.min(n, h.levels.length - 1); });
        h.on(Hls.Events.ERROR, (_, d) => { if (!d.fatal || h !== hls) return; if (tentou++ < 3) { d.type === Hls.ErrorTypes.MEDIA_ERROR ? h.recoverMediaError() : setTimeout(() => { if (h === hls) d.details.startsWith('manifest') ? h.loadSource(f.url) : h.startLoad(); }, 700 * tentou); return; } falha(SEM); });
        h.loadSource(f.url); h.attachMedia(video);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) { video.onerror = () => { if (minha === vez && !hls && video.getAttribute('src')) falha(SEM); }; video.src = f.url; }
      else return falha(Hls ? 'Este navegador não abre o filme. Tente pelo Chrome ou pelo Edge.' : SEM);
      toca();
    }
    function abre(f, de) {
      atual = f; if (de) volta = de; if (!pop.open) titulo = doc.title; pop.classList.toggle('em-pe', f.f === 'v'); const capa = R + 'imagens/' + (f.capa || 'showreel') + '.webp'; quadro.style.backgroundImage = `url("${capa}")`; q('#pop-nome').textContent = f.nome; q('.legenda p').textContent = f.de; video.setAttribute('aria-label', f.nome + ', ' + f.de); doc.title = f.nome + ' · ' + f.de;
      const pg = f.slug && `${R}portfolio/${f.slug}/${pasta ? 'index.html' : ''}`; ver.hidden = !pg || new URL(pg, location.href).pathname === location.pathname.replace(/index\.html$/, pasta ? 'index.html' : ''); if (pg) ver.href = pg;
      const msg = f.id === 'showreel' ? 'Olá, Melira Films! Assisti ao showreel e quero solicitar um orçamento.' : `Olá, Melira Films! Vi “${f.nome}” (${f.de}) no site e quero solicitar um orçamento.`, o = q('#pop-orca'); if (corpo.dataset.zap) { o.href = `https://wa.me/${corpo.dataset.zap}?text=${encodeURIComponent(msg)}`; o.target = '_blank'; o.rel = 'noopener'; } else { o.href = R + 'contato/'; o.dataset.whats = msg; }
      if (!pop.open) { altura = scrollY; pop.showModal(); abrindo(pop); } vivos.forEach(v => v.pause()); $$('.capa video').forEach(v => v.pause()); carrega(f);
    }
    function some() { if (!atual) return; if (doc.fullscreenElement) doc.exitFullscreen().catch(() => {}); atual = null; solta(); fim.hidden = som.hidden = play.hidden = true; diz(''); if (pop.open) pop.close(); doc.title = titulo; if (volta && volta.isConnected) volta.focus({ preventScroll: true }); volta = null; vivos.forEach(roda_); }
    function fecha() { if (!atual) return; some(); if (history.state && history.state.pop) history.back(); else altura = null; }
    const semRede = () => { if (atual && !navigator.onLine && !video.ended && video.readyState < 3) diz('Sem internet. O filme continua quando ela voltar.'); }; addEventListener('offline', () => setTimeout(semRede, 300));
    video.addEventListener('playing', () => { tentou = 0; gira(false); diz(''); video.controls = true; }); video.addEventListener('waiting', () => { gira(!video.controls); semRede(); }); video.addEventListener('pause', () => gira(false));
    video.addEventListener('ended', () => { if (doc.fullscreenElement) doc.exitFullscreen().catch(() => {}); else if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen(); calado = !som.hidden; som.hidden = true; fim.hidden = false; q('#de-novo').focus({ preventScroll: true }); });
    video.addEventListener('seeking', () => { fim.hidden = true; }); video.addEventListener('volumechange', () => { if (!video.muted) som.hidden = true; });
    som.addEventListener('click', comSom); play.addEventListener('click', () => refaz ? refaz() : toca()); addEventListener('online', () => { if (refaz) refaz(); });
    q('#de-novo').addEventListener('click', () => { video.currentTime = 0; fim.hidden = true; calado ? comSom() : video.play().catch(() => {}); calado = false; }); q('#chega').addEventListener('click', fecha); q('.x').addEventListener('click', fecha);
    pop.addEventListener('cancel', e => { e.preventDefault(); fecha(); }); pop.addEventListener('close', () => { if (atual) fecha(); }); pop.addEventListener('pointerdown', e => { baixo = e.target; }); pop.addEventListener('click', e => { if (e.target === pop && baixo === pop) fecha(); });
    doc.addEventListener('visibilitychange', () => { if (!atual) return; if (doc.hidden) { if (!video.paused && !video.ended && !doc.pictureInPictureElement) { dorme = true; video.pause(); } } else if (dorme) { dorme = false; video.currentTime ? video.play().catch(() => {}) : toca(); } });
    addEventListener('keydown', e => {
      if (!pop.open || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key.toLowerCase() === 'f') { if (doc.fullscreenElement) doc.exitFullscreen().catch(() => {}); else if (video.requestFullscreen && !video.hidden) video.requestFullscreen().catch(() => {}); return; }
      if (e.target.closest('button,a') || e.target === video) return; if (e.key === ' ') { e.preventDefault(); video.paused ? video.play().catch(() => {}) : video.pause(); } else if (e.key === 'ArrowRight') video.currentTime += 5; else if (e.key === 'ArrowLeft') video.currentTime -= 5;
    });
    addEventListener('popstate', e => { const f = e.state && filme(e.state.pop); if (f) return abre(f); some(); if (altura !== null) { const y = altura; altura = null; requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' })); } });          // an address with #section would jump back to its start
    ver.addEventListener('click', () => { if (atual) video.pause(); });
    addEventListener('pageshow', e => { if (e.persisted && atual) fecha(); });          // back from "Ver o projeto": the page returns without the pop-up
    return { abre };
  }
  const busca = e => e.target.closest && e.target.closest('[data-filme]');
  const pedidos = new Set(), adianta = e => {          // the pointer over a film already asks for the player and the first lists
    const a = busca(e), f = a && filme(a.dataset.filme); if (!f || f.tipo !== 'hls') return; biblioteca().catch(() => {}); if (pedidos.has(f.id) || poupa) return; pedidos.add(f.id);
    fetch(f.url).then(r => r.text()).then(t => { const l = t.split('\n').filter(x => x.trim().endsWith('.m3u8')); if (l.length) for (const u of l) fetch(new URL(u.trim(), f.url)).catch(() => {}); }).catch(() => pedidos.delete(f.id));
  };
  doc.addEventListener('pointerover', adianta, { passive: true }); doc.addEventListener('focusin', adianta); doc.addEventListener('touchstart', adianta, { passive: true });
  doc.addEventListener('click', e => { const a = busca(e); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return; const f = filme(a.dataset.filme); if (!f) return; e.preventDefault(); P = P || monta(); history.pushState({ pop: f.id }, ''); P.abre(f, a); });
  if (history.state && history.state.pop) history.replaceState(null, '');
})();
