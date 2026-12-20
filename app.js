/* SpiceGenie — interfaccia. Stato in S, calcoli in SGE, dati in SGDATA. */
(function () {
  const D = SGDATA, E = SGE, AX = D.AXES, NA = AX.length;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f1 = x => (Math.round(x * 10) / 10).toLocaleString('it-IT', { maximumFractionDigits: 1 });
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  const BASE_ING = JSON.parse(JSON.stringify(D.ING));
  const BASE_RIC = {}; D.STILI.concat(D.COMM).forEach(x => { BASE_RIC[x.id] = JSON.parse(JSON.stringify(x.ric)); });
  const ANIMALI = { manzo: 'Manzo', maiale: 'Maiale', pollo: 'Pollo', agnello: 'Agnello' };

  let S = {
    nome: 'Rub di esempio', esempio: true, editId: null,
    items: [['sale_kosher', 36], ['zucchero_canna', 60], ['paprika_dolce', 40], ['pepe_nero_16', 24], ['aglio_granulare', 20], ['cumino', 20]].map(a => ({ id: a[0], g: a[1], lock: false })),
    target: { tipo: 'stile', id: 'kansas' }, taglio: 'spare_ribs', cott: 'ls', kg: 2, maxN: 10, soloDisp: false, asse: null, vista: 'crudo', inter: false, carne: false, vedi: { rub: true, tgt: true }, zoom: 'auto'
  };
  let dispensa = null;               // Set di id, null = tutti
  let Mc = null, memoAbb = {}, tSeg = 'stile', cSeg = 'tutti', P = [], T = null;
  // nuvola
  let db = null, user = null, uid = null, proprietario = false, nuvola = false, nuvolaPronta = false;
  let comuni = [], nomi = {}, config = { ov: {}, custom: [], stili: {} };

  // ---------- dati derivati
  const ric = () => { const o = {}; S.items.forEach(i => { if (i.g > 0) o[i.id] = (o[i.id] || 0) + i.g; }); return o; };
  const tot = () => S.items.reduce((s, i) => s + (+i.g || 0), 0);
  const trova = (lista, id) => lista.find(x => x.id === id);
  const taglio = () => trova(D.TAGLI, S.taglio) || null;
  function targetInfo() {
    const t = S.target; if (!t || !t.tipo) return null;
    if (t.tipo === 'stile') { const s = trova(D.STILI, t.id); return s && { nome: s.nome, desc: s.desc, r: E.profilo(s.ric), ric: s.ric }; }
    if (t.tipo === 'comm') { const s = trova(D.COMM, t.id); return s && { nome: s.nome, desc: 'Clone ' + s.marca + ', stima ' + s.conf + '.', r: E.profilo(s.ric), ric: s.ric }; }
    if (t.tipo === 'taglio') { const s = trova(D.TAGLI, t.id); return s && { nome: 'Rub per ' + s.nome.split(' (')[0].toLowerCase(), desc: 'Profilo di rub ideale per questo taglio. ' + s.nota, r: E.idealeTaglio(s) }; }
    if (t.tipo === 'ricetta') return { nome: t.nome || 'Ricetta salvata', desc: 'Rub dal ricettario.', r: t.p };
    return null;
  }
  // vista: crudo o cotto, con o senza interazioni. Vale per il rub e per il target allo stesso modo.
  const vista = (p, r) => { let q = p; if (S.vista === 'cotto') q = E.cotto(q, S.cott, r ? E.quotaZucchero(r) : 0); if (S.inter) q = E.interazioni(q); return q; };
  const consentiti = () => (S.soloDisp && dispensa) ? D.ING.filter(i => dispensa.has(i.id)).map(i => i.id) : D.ING.map(i => i.id);

  function applicaConfig() {
    D.ING.length = 0;
    JSON.parse(JSON.stringify(BASE_ING)).forEach(i => D.ING.push(i));
    (config.custom || []).forEach(c => { if (c && c.id && Array.isArray(c.v) && c.v.length === NA && !D.ING.some(i => i.id === c.id)) D.ING.push({ id: String(c.id), nome: String(c.nome || c.id), cat: String(c.cat || 'Personali'), v: c.v.map(Number), pot: +c.pot || 1, c: 2, na: +c.na || 0, z: +c.z || 0, al: [], mio: true }); });
    D.ING.forEach(i => { const o = config.ov && config.ov[i.id]; if (o && Array.isArray(o.v) && o.v.length === NA) { i.v = o.v.map(Number); i.pot = +o.pot || i.pot; i.mod = true; } });
    E.reindex(); memoAbb = {};
    D.STILI.concat(D.COMM).forEach(x => { const o = config.stili && config.stili[x.id]; x.ric = JSON.parse(JSON.stringify(o && Object.keys(o).length ? o : BASE_RIC[x.id])); x.mod = !!(o && Object.keys(o).length); for (const k in x.ric) if (!E.map[k]) delete x.ric[k]; });
    S.items = S.items.filter(i => E.map[i.id]);
  }

  // ---------- ruota del profilo
  // zoom: fondo scala del grafico. 'auto' sceglie il più stretto che contiene tutto
  const LIV = [10, 7.5, 5, 3.5, 2.5], pan = { x: 0, y: 0 };
  // lo zoom vale solo a tutto schermo: nella vista normale la scala è sempre quella automatica
  const inPieno = () => $('grafBlocco').classList.contains('pieno');
  function scala() {
    if (inPieno() && S.zoom !== 'auto' && +S.zoom >= 2 && +S.zoom <= 10) return +S.zoom;
    const mx = Math.max(1, ...(S.vedi.rub ? P : []), ...(T && S.vedi.tgt ? T.p : []), ...(Mc || [])) * 1.06;
    return LIV.slice().reverse().find(l => l >= mx) || 10;
  }
  function rZoom() {
    const M = scala();
    $('zPiu').disabled = M <= 2.5; $('zMeno').disabled = M >= 10;
    const pn = inPieno(); $('cristallo').style.touchAction = pn ? 'none' : 'pan-y'; $('cristallo').style.cursor = !pn ? 'default' : M < 9.99 ? 'grab' : 'zoom-in';
  }
  // ruota 2D: vista dall'alto, ferma, la più leggibile
  // prova: con acceso solo "Carne" la ruota cambia assi e mostra il carattere proprio del taglio (sette voci, scala fissa 0-10)
  function soloCarne() { return !!(S.carne && taglio() && !S.vedi.rub && !(T && S.vedi.tgt)); }
  function disegnaCarne(svg) {
    svg.classList.remove('stretto'); svg.setAttribute('viewBox', '-148 -96 296 210');
    const tg = taglio(), m0 = E.carne(tg), m = {}, assi = E.CARNE_ASSI, n = assi.length, R = 70, CY = 4, C = '#7fd4ff';
    assi.forEach(x => { m[x[0]] = Math.round(m0[x[0]]); });
    const pos = (a, v) => { const th = 2 * Math.PI * a / n - Math.PI / 2, r = R * v / 10; return [r * Math.cos(th), CY + r * Math.sin(th)]; };
    const xy = q => q[0].toFixed(1) + ',' + q[1].toFixed(1), giro = v => assi.map((_, a) => xy(pos(a, v))).join(' ');
    let o = '';
    for (let lv = 2.5; lv <= 10.01; lv += 2.5) o += '<polygon points="' + giro(lv) + '" fill="none" stroke="' + (lv > 9.9 ? '#596273' : '#3a414d') + '" stroke-width="' + (lv > 9.9 ? 1 : lv === 5 ? 0.7 : 0.4) + '"/>';
    assi.forEach((_, a) => { o += '<path d="M0,' + CY + 'L' + xy(pos(a, 10)) + '" stroke="' + C + '" stroke-opacity=".3" stroke-width=".7"/>'; });
    const v = assi.map((x, a) => pos(a, Math.max(0.25, m[x[0]])));
    o += '<polygon points="' + v.map(xy).join(' ') + '" fill="' + C + '" fill-opacity=".3" stroke="' + C + '" stroke-width="1.6" stroke-linejoin="round"/>';
    v.forEach(q => { o += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="2.2" fill="' + C + '" stroke="#14171c" stroke-width=".6"/>'; });
    o += '<text x="2" y="' + (pos(0, 5)[1] - 1.5).toFixed(1) + '" style="font-size:7px;fill:#a09c95;cursor:default">5</text>';
    assi.forEach((x, a) => {
      const q = pos(a, 11.6), anc = q[0] > 12 ? 'start' : q[0] < -12 ? 'end' : 'middle';
      o += '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '" text-anchor="' + anc + '" style="cursor:default">' + x[1] + ' <tspan style="fill:' + C + ';font-weight:700">' + f1(m[x[0]]) + '</tspan></text>';
    });
    const agg = E.aggettivi(tg);
    o += '<text x="0" y="111" text-anchor="middle" style="font-size:7.5px;fill:#a09c95;cursor:default">' + esc(tg.nome) + (agg.length ? ' · ' + esc(agg.join(', ')) : '') + '</text>';
    svg.innerHTML = o;
  }
  function disegna2d(svg) {
    if (soloCarne()) return disegnaCarne(svg);
    // zoom vero: tutto si ingrandisce attorno al centro mantenendo le proporzioni; ciò che esce dal bordo viene tagliato
    // telefono: riquadro più stretto ed etichette più piccole, così la ruota occupa più schermo
    const st = innerWidth < 560, KL = st ? 1.12 : 1.16, HW = st ? 122 : 148, FW = st ? 8.5 : 11;
    svg.classList.toggle('stretto', st); svg.setAttribute('viewBox', st ? '-122 -92 244 196' : '-148 -96 296 210');
    const M = scala(), R = 80, CY = 6, pos = (a, v) => { const th = 2 * Math.PI * a / NA - Math.PI / 2, r = R * v / M; return [r * Math.cos(th), CY + r * Math.sin(th)]; };
    const pos2 = a => { const th = 2 * Math.PI * a / NA - Math.PI / 2; return [R * KL * Math.cos(th), CY + R * KL * Math.sin(th)]; };
    const xy = q => q[0].toFixed(1) + ',' + q[1].toFixed(1), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const bordo = AX.map((_, a) => xy(pos(a, M))).join(' '), passo = M > 6 ? 2.5 : M > 3.2 ? 1 : 0.5;
    const mxPan = R * (10 / M - 1), np = Math.hypot(pan.x, pan.y); if (np > mxPan) { const k = mxPan / (np || 1); pan.x *= k; pan.y *= k; }
    let o = '<defs><clipPath id="tagliaRuota"><polygon points="' + bordo + '"/></clipPath></defs><g clip-path="url(#tagliaRuota)"><g transform="translate(' + pan.x.toFixed(1) + ',' + pan.y.toFixed(1) + ')">';
    for (let lv = passo; lv <= 10.01; lv += passo) o += '<polygon points="' + AX.map((_, a) => xy(pos(a, lv))).join(' ') + '" fill="none" stroke="#3a414d" stroke-width="' + (lv % (passo * 2) < 0.01 ? 0.7 : 0.4) + '"/>';
    AX.forEach((ax, a) => { o += '<path d="M0,' + CY + 'L' + xy(pos(a, 10)) + '" stroke="' + ax.c + '" stroke-opacity=".4" stroke-width=".7"/>'; });
    if (P.length && S.vedi.rub) {
      const v = P.map((x, a) => pos(a, Math.max(M * 0.025, x)));
      for (let a = 0; a < NA; a++) { const pr = v[(a + NA - 1) % NA], nx = v[(a + 1) % NA]; o += '<polygon points="0,' + CY + ' ' + xy(mid(pr, v[a])) + ' ' + xy(v[a]) + ' ' + xy(mid(v[a], nx)) + '" fill="' + AX[a].c + '" fill-opacity="' + (S.asse == null || S.asse === a ? 0.85 : 0.35) + '"/>'; }
      o += '<polygon points="' + v.map(xy).join(' ') + '" fill="none" stroke="#ece8e1" stroke-opacity=".55" stroke-width=".8" stroke-linejoin="round"/>';
      v.forEach((q, a) => { o += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="2" fill="' + AX[a].c + '" stroke="#14171c" stroke-width=".6"/>'; });
    }
    if (Mc) o += '<polygon points="' + Mc.map((x, a) => xy(pos(a, x))).join(' ') + '" fill="#7fd4ff" fill-opacity=".16" stroke="#7fd4ff" stroke-width="1.8" stroke-dasharray="0.1 4" stroke-linecap="round" stroke-linejoin="round"/>';
    if (T && S.vedi.tgt) o += '<polygon points="' + T.p.map((x, a) => xy(pos(a, x))).join(' ') + '" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 3.5"/>';
    for (let lv = passo * 2; lv <= 10.01; lv += passo * 2) o += '<text x="2" y="' + (pos(0, lv)[1] - 1.5).toFixed(1) + '" style="font-size:7px;fill:#a09c95;cursor:default">' + f1(lv) + '</text>';
    o += '</g></g><polygon points="' + bordo + '" fill="none" stroke="#596273" stroke-width="1"/>';
    AX.forEach((ax, a) => {
      // l'etichetta sta dove il raggio dell'asse, partendo dal centro spostato, incontra il bordo
      const th = 2 * Math.PI * a / NA - Math.PI / 2, dx = Math.cos(th), dy = Math.sin(th), Rl = R * KL, pd = pan.x * dx + pan.y * dy, disc = pd * pd - np * np + Rl * Rl;
      const q = (np < Rl * 0.98 && disc > 0) ? [pan.x + (-pd + Math.sqrt(disc)) * dx, CY + pan.y + (-pd + Math.sqrt(disc)) * dy] : pos2(a);
      const anc = q[0] > 12 ? 'start' : q[0] < -12 ? 'end' : 'middle', lw = ax.n.length * FW * 0.58;
      if (anc === 'start') q[0] = Math.min(q[0], HW - lw); else if (anc === 'end') q[0] = Math.max(q[0], lw - HW);
      o += '<text data-a="' + a + '" x="' + q[0].toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '" text-anchor="' + anc + '"' + (S.asse === a ? ' class="sel"' : '') + '>' + ax.n + '</text>';
    });
    svg.innerHTML = o;
  }
  function disegna() { const svg = $('cristallo'); if (svg) disegna2d(svg); }

  // ---------- componi
  function miniP(p) { return '<div class="mini-p" aria-hidden="true">' + p.map((v, a) => '<i style="height:' + Math.max(4, v * 10) + '%;background:' + AX[a].c + '"></i>').join('') + '</div>'; }
  function rBarre() {
    $('barre').innerHTML = AX.map((ax, a) => {
      const v = P[a] || 0;
      return '<button type="button" data-a="' + a + '" aria-pressed="' + (S.asse === a) + '">' + gIco(a, 18) + ax.n + '</button>' +
        '<div class="bar"><span style="width:' + v * 10 + '%;background:' + ax.c + '"></span>' + (T ? '<em style="left:calc(' + T.p[a] * 10 + '% - 1px)"></em>' : '') + (Mc ? '<em class="c" style="left:calc(' + Mc[a] * 10 + '% - 1px)"></em>' : '') + '</div>' +
        '<div class="num pic">' + f1(v) + (T ? ' <span class="tenue">/ ' + f1(T.p[a]) + '</span>' : '') + '</div>';
    }).join('');
    $('barre').insertAdjacentHTML('beforeend', '<div class="tenue pic" style="grid-column:1/-1">La tacca bianca è il target' + (Mc ? ', quella azzurra è la carne' : '') + '. Tocca un asse per vedere quali ingredienti lo portano.</div>');
    const d = $('asseDett');
    if (S.asse == null) { d.textContent = ''; return; }
    const c = E.contributi(ric(), S.asse).slice(0, 6); d.className = 'pic';
    d.innerHTML = '<b>' + AX[S.asse].n + '</b>: ' + (c.length ? c.map(x => esc(E.map[x.id].nome) + ' ' + Math.round(x.q * 100) + '%').join(', ') : 'nessun ingrediente lo porta.');
  }
  function rRicetta() {
    const t = tot();
    $('ricetta').innerHTML = S.items.length ? S.items.map((it, k) => {
      const g = E.map[it.id], nm = esc(g.nome);
      return '<div class="ing"><div class="n">' + nm + '<small><span class="num" data-pct="' + k + '">' + (t ? f1(it.g / t * 100) : 0) + '%</span> · ' + esc(g.cat) + '</small></div>' +
        '<div class="passo"><button type="button" data-step="' + k + '" data-d="-1" aria-label="Meno ' + nm + '">−</button><input class="num" type="number" min="0" step="0.5" inputmode="decimal" id="g-' + k + '" data-g="' + k + '" value="' + (Math.round(it.g * 10) / 10) + '" aria-label="Grammi di ' + nm + '"><span>g</span><button type="button" data-step="' + k + '" data-d="1" aria-label="Più ' + nm + '">+</button></div>' +
        '<div class="azioni"><button type="button"' + ($('bilancia').hidden ? ' hidden' : '') + ' class="ico' + (it.lock ? ' on' : '') + '" data-lock="' + k + '" aria-pressed="' + !!it.lock + '" aria-label="' + (it.lock ? 'Sblocca la dose di ' : 'Blocca la dose di ') + nm + '" title="' + (it.lock ? 'Dose bloccata' : 'Blocca la dose') + '">' + (it.lock ? LUCC : LUCA) + '</button><button type="button" class="ico" data-del="' + k + '" aria-label="Togli ' + nm + '" title="Togli">' + CEST + '</button></div></div>';
    }).join('') : '<p class="tenue">Ricetta vuota. Cerca un ingrediente qui sopra, oppure vai in Target e carica la ricetta di uno stile.</p>';
    $('lotto').value = Math.round(t) || '';
    rCerca();
  }
  function rCerca() {
    const q = $('cerca').value.trim().toLowerCase(), usati = new Set(S.items.map(i => i.id));
    let l = D.ING.filter(i => !usati.has(i.id) && (!q ? i.c === 3 : (i.nome.toLowerCase().includes(q) || i.cat.toLowerCase().includes(q))));
    if (!q) l = l.slice(0, 8); else l = l.slice(0, 14);
    $('risultati').innerHTML = l.map(i => '<button type="button" class="mini" data-add="' + esc(i.id) + '">+ ' + esc(i.nome) + '</button>').join('') || '<span class="tenue pic">Nessun ingrediente con questo nome.</span>';
  }
  function rDose() {
    const t = taglio(), d = E.dose(ric(), t), kg = +S.kg || 0, serve = d.gkg * kg, ho = tot(), ok = ho > 0 && kg > 0;
    $('scalaCarne').disabled = !ok; $('scalaCarne').dataset.g = Math.round(serve);
    $('scalaCarne').textContent = ok ? 'Porta la ricetta a ' + Math.round(serve) + ' g' : 'Porta la ricetta a questa quantità';
    $('doseG').textContent = ok ? Math.round(serve) + ' g' : '–';
    $('doseFrase').textContent = ok ? 'di rub per ' + f1(kg) + ' kg di ' + (t ? t.nome.toLowerCase() : 'carne') : ho ? 'Indica quanti chili di carne hai.' : 'Aggiungi ingredienti per calcolare la dose.';
    $('dGkg').textContent = ho ? Math.round(d.gkg) + ' g' : '–';
    $('dSale').textContent = ho ? (d.senzaSale ? '0 g' : f1(d.salekg) + ' g') : '–';
    $('dBasta').textContent = ho ? f1(ho / d.gkg) + ' kg' : '–';
    $('dBastaLab').textContent = ho ? 'con i ' + Math.round(ho) + ' g in ricetta' : 'con la ricetta attuale';
    $('doseNota').textContent = t ? t.nota : '';
  }
  function rRegole() {
    const r = E.regole(ric(), taglio(), S.cott), sn = $('regSint');
    const bad = r.filter(x => x.l === 'bad').length, warn = r.filter(x => x.l === 'warn').length;
    sn.className = 'pill st ' + (bad ? 'bad' : warn ? 'warn' : 'ok'); sn.hidden = !r.length;
    sn.textContent = bad ? bad + (bad > 1 ? ' da correggere' : ' da correggere') : warn ? warn + ' da guardare' : 'tutto a posto';
    $('regole').innerHTML = r.length ? r.map(x => '<div class="reg ' + x.l + '"><b></b><span>' + esc(x.s) + '</span></div>').join('') : '<p class="tenue">Nessun ingrediente.</p>';
  }
  function rSugg() {
    const box = $('sugg');
    if (!T) { box.innerHTML = '<span class="tenue pic">Scegli un target per avere suggerimenti.</span>'; $('proponi').disabled = true; $('ribilancia').disabled = true; return; }
    $('proponi').disabled = false; $('ribilancia').disabled = S.items.length < 2;
    if (!S.items.length) { box.innerHTML = '<span class="tenue pic">Ricetta vuota: premi "Proponi da zero" per partire dal target.</span>'; return; }
    const bl = {}; S.items.forEach(i => { if (i.lock) bl[i.id] = 1; });
    const s = E.suggerisci(ric(), T.p, consentiti(), bl, vista), t = tot();
    box.innerHTML = s.length ? s.map((x, k) => '<button type="button" class="mossa" data-sg="' + k + '"><span>' + (x.tipo === 'piu' ? 'Aggiungi ' : 'Togli ') + '<b class="num">' + f1(Math.max(0.5, x.q * t)) + ' g</b> di ' + esc(E.map[x.id].nome.toLowerCase()) + '</span><span class="pp num">+' + f1(x.g) + ' punti</span></button>').join('') : '<span class="tenue pic">Nessuna mossa singola migliora la fedeltà: sei già vicino, oppure serve ribilanciare tutto.</span>';
    box._s = s;
  }
  function rVista() {
    const ct = S.vista === 'cotto';
    $('vistaSw').setAttribute('aria-checked', ct);
    $('lCotto').textContent = ct ? 'Simulazione dopo la cottura' : 'Rub appena miscelato';
    $('inter').setAttribute('aria-checked', !!S.inter);
    const tg = taglio();
    document.querySelectorAll('#leg .lgb').forEach(b => { const on = b.dataset.liv === 'carne' ? !!S.carne : !!S.vedi[b.dataset.liv]; b.setAttribute('aria-pressed', on); b.title = (on ? 'Nascondi ' : 'Mostra ') + b.textContent.trim().toLowerCase() + ' sul grafico'; });
    const cn = $('carneNota'); cn.hidden = !Mc;
    if (Mc) {
      const m = E.carne(tg), agg = E.aggettivi(tg), nome = tg.nome.split(' (')[0];
      let h = '<div class="cid"><div class="riga" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0;flex:1 1 130px"><b>' + esc(nome) + '</b><div class="tenue">' + esc(agg.join(', ') || 'equilibrata') + '</div></div>';
      if (S.items.length) { const ab = E.abbina(ric(), tg, S.cott), pt = Math.round(ab.punti), cl = pt >= 70 ? 'ok' : pt >= 50 ? 'warn' : 'bad'; h += '<div class="indic st ' + cl + '" title="Intesa tra il rub e questo taglio, da 0 a 100"><span class="num" style="font-family:var(--disp);font-size:1.1rem;line-height:1">' + pt + '</span><span>' + (pt >= 70 ? 'buona intesa' : pt >= 50 ? 'intesa media' : 'poca intesa') + '</span></div>'; }
      h += '</div><div class="barre cb7">' + E.CARNE_ASSI.map(x => '<span>' + x[1] + '</span><div class="bar"><span style="width:' + Math.round(m[x[0]]) * 10 + '%;background:#7fd4ff"></span></div><div class="num pic">' + Math.round(m[x[0]]) + '</div>').join('') + '</div>';
      if (S.items.length) h += E.consigli(ric(), tg, S.cott).map(x => '<div class="reg ' + x.l + '"><b></b><span>' + esc(x.s) + '</span></div>').join('');
      cn.innerHTML = h + '</div>';
    }

    const k = E.COTTURA[S.cott] || E.COTTURA.ls;
    $('vistaNota').textContent = S.vista === 'cotto' ? 'Da cotto ' + k.txt + '.' : ''; $('vistaNota').hidden = S.vista !== 'cotto';
  }
  function ricalcola(strutt) {
    P = S.items.length ? vista(E.profilo(ric()), ric()) : []; T = targetInfo(); if (T) T.p = vista(T.r, T.ric);
    const tg = taglio(); Mc = (S.carne && tg) ? vista(E.carneAssi(tg)) : null;
    rVista();
    const fd = (T && P.length) ? Math.round(E.fedelta(P, T.p)) : null, fl = $('fedLab'), fb = $('fedBox');
    $('targetNome').textContent = T ? T.nome : 'Nessun target';
    $('targetDesc').textContent = T ? '' : 'Scegli uno stile, un rub commerciale o un taglio nella sezione Target.'; $('targetDesc').hidden = !!T;
    $('fed').textContent = fd == null ? '–' : fd + '%';
    fb.className = 'indic st' + (fd == null ? '' : fd >= 90 ? ' ok' : fd >= 70 ? ' warn' : ' bad'); fb.hidden = !T;
    fl.textContent = fd == null ? 'fedeltà' : fd >= 90 ? 'centrato' : fd >= 70 ? 'vicino' : 'lontano';
    $('legT').hidden = !T;
    const t = tot(); $('totale').textContent = Math.round(t * 10) / 10 + ' g';
    if (strutt) rRicetta(); else S.items.forEach((it, k) => { const el = document.querySelector('[data-pct="' + k + '"]'); if (el) el.textContent = (t ? f1(it.g / t * 100) : 0) + '%'; });
    rBarre(); rDose(); rRegole(); rSugg(); disegna(); rZoom(); rMod(); rElim(); rSalva(); rPieno();
    const v = vistaAttiva(); if (v === 'carni') rCarni(); if (v === 'target') rTarget();
    ls.set('sg_stato', S);
  }
  function rTagli() {
    $('taglio').innerHTML = Object.keys(ANIMALI).map(a => '<optgroup label="' + ANIMALI[a] + '">' + D.TAGLI.filter(t => t.animale === a).map(t => '<option value="' + t.id + '"' + (t.id === S.taglio ? ' selected' : '') + '>' + esc(t.nome) + '</option>').join('') + '</optgroup>').join('');
    const t = taglio(); if (t && !t.cotture.includes(S.cott)) S.cott = t.cotture[0];
    $('cottSeg').innerHTML = (t ? t.cotture : []).slice().sort().reverse().map(c => '<button type="button" class="' + (c === S.cott ? 'on' : '') + '" data-c="' + c + '" aria-pressed="' + (c === S.cott) + '">' + D.COTTURE[c] + '</button>').join('');
  }
  function carica(r, extra) {
    ricorda();
    const tgt = +($('lotto').value) || 200; let s = 0; for (const k in r) s += r[k];
    S.items = Object.keys(r).filter(id => E.map[id]).map(id => ({ id, g: Math.round(r[id] / s * tgt * 10) / 10, lock: false }));
    Object.assign(S, { esempio: false }, extra || {}); segnaPulito();
  }
  // avviso in basso con "Annulla" (pattern snackbar) e pila degli stati precedenti
  const pila = [];
  const ricorda = () => { pila.push(JSON.stringify({ items: S.items, nome: S.nome, editId: S.editId, target: S.target, mod: S.mod || null })); if (pila.length > 30) pila.shift(); };
  function msg(t, conAnnulla) {
    $('avvisoTxt').textContent = t; $('annulla').hidden = !(conAnnulla && pila.length); $('avviso').hidden = false;
    clearTimeout(msg.t); msg.t = setTimeout(() => { $('avviso').hidden = true; }, conAnnulla ? 9000 : 5000);
  }
  function annulla() {
    const p = pila.pop(); if (!p) return; Object.assign(S, JSON.parse(p)); $('nome').value = S.nome || ''; $('avviso').hidden = true; ricalcola(true);
  }
  // al salvataggio un'etichetta col nome vola dal pulsante Salva alla voce Ricettario
  function vola(nome) {
    const da = $('salva').hidden ? { left: innerWidth / 2 - 60, top: innerHeight / 2 } : $('salva').getBoundingClientRect(), tab = document.querySelector('nav.giu a[data-v="ricettario"]'), a = tab.getBoundingClientRect();
    const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = () => { if (tab.animate && !fermo) tab.animate([{ transform: 'scale(1)', background: 'transparent' }, { transform: 'scale(1.18)', background: '#f2a93b', color: '#1a1305' }, { transform: 'scale(1)', background: 'transparent' }], { duration: 520, easing: 'ease-out' }); };
    if (fermo || !document.body.animate) return fine();
    const el = document.createElement('div'); el.className = 'vola'; el.textContent = nome;
    el.style.left = da.left + 'px'; el.style.top = da.top + 'px'; document.body.appendChild(el);
    const dx = a.left + a.width / 2 - (da.left + el.offsetWidth / 2), dy = a.top + a.height / 2 - (da.top + el.offsetHeight / 2);
    el.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.35 - 30) + 'px) scale(1.05)', opacity: 1, offset: 0.45 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.3)', opacity: 0.2 }], { duration: 850, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { el.remove(); fine(); };
  }
  // modifiche non salvate: firma della ricetta all'ultimo salvataggio o caricamento
  const firma = () => JSON.stringify(S.items.filter(i => i.g > 0).map(i => [i.id, +i.g]));
  const segnaPulito = () => { S.base = firma(); S.baseNome = S.nome || ''; ls.set('sg_stato', S); rSalva(); };
  // Salva si accende solo se c'è qualcosa di nuovo da salvare: dosi, ingredienti o nome cambiati
  // grafico a tutto schermo: restano il nome del target, la fedeltà, gli interruttori e il pulsante per chiudere
  function pieno(v) { $('grafBlocco').classList.toggle('pieno', v); document.body.classList.toggle('gpieno', v); if (!v) { S.zoom = 'auto'; pan.x = pan.y = 0; ls.set('sg_stato', S); } disegna(); rZoom(); if (v) { rPieno(); $('zChiudi').focus(); } }
  function rPieno() { if (!$('grafBlocco').classList.contains('pieno')) return; $('pienoNome').textContent = $('targetNome').textContent; const f = $('pienoFed'), o = $('fedBox'); f.className = o.className; f.innerHTML = o.innerHTML.replace(/ id="[^"]*"/g, ''); f.hidden = o.hidden; }
  let barNo = false, barForza = false;
  function rSalva() {
    const b = $('salva'), bar = $('salvaBar'), on = S.items.length > 0 && (sporco() || (S.nome || '') !== (S.baseNome || ''));
    b.disabled = !on; if (!on && document.activeElement === b) b.blur();
    // la barra compare da sola quando c'è da salvare; la X la nasconde e il tondino in basso a destra la riapre
    if (!on && !barForza) barNo = false;
    const comp = vistaAttiva() === 'componi', su = comp && !barNo && (on || barForza || document.activeElement === $('nome'));
    bar.classList.toggle('su', su); document.body.classList.toggle('conSalva', su);
    const mini = $('salvaMini'); mini.classList.toggle('su', comp && !su && S.items.length > 0); mini.classList.toggle('daSalvare', on);
  }
  const sporco = () => S.items.length > 0 && firma() !== S.base;
  let inAttesa = null;
  function conGuardia(azione) {
    if (!sporco()) return azione();
    inAttesa = azione; $('gdNome').value = S.nome || ''; $('gdErr').textContent = '';
    $('gdP').textContent = 'Hai cambiato la ricetta' + (S.nome ? ' "' + S.nome + '"' : '') + ' senza salvarla. Vuoi salvarla nel ricettario prima di continuare, o scartare le modifiche?';
    $('guardia').hidden = false; $('gdSalva').focus();
  }
  const LUCC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const LUCA = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></svg>';
  const CEST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>';

  // ---------- target
  const IC = {
    stile: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    comm: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="9" width="12" height="12" rx="2"/><path d="M7 9c0-3 2-5 5-5s5 2 5 5M10 6.5h.01M12 5.8h.01M14 6.5h.01M6 14h12"/></svg>',
    taglio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13c0-5 5-8 10-8 4 0 6 2 6 5 0 5-6 9-11 9-3 0-5-2-5-6z"/><circle cx="14" cy="10" r="1.6"/></svg>',
    stella: '<svg class="pieno" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.700l5.9-.8z"/></svg>',
    spunta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7"/></svg>',
    apri: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13 7l4 4"/></svg>',
    copia: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    bersaglio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    tutti: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/></svg>',
    manzo: '<span class="emo" aria-hidden="true">🐄</span>',
    maiale: '<span class="emo" aria-hidden="true">🐖</span>',
    pollo: '<span class="emo" aria-hidden="true">🐔</span>',
    agnello: '<span class="emo" aria-hidden="true">🐑</span>'
  };
  const top3 = p => p.map((v, a) => ({ v, a })).filter(o => o.a > 0).sort((x, y) => y.v - x.v).slice(0, 3);
  const GI = {
    sal: '<path d="M9 3h6l1 4H8z"/><path d="M8 7l-1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1L16 7"/><path d="M11 4.800h.01M13 4.800h.01"/>',
    dol: '<circle cx="12" cy="12" r="3.500"/><path d="M8.700 10.800L4 8v8l4.700-2.800M15.300 10.800L20 8v8l-4.700-2.800"/>',
    uma: '<path d="M4 12a8 7 0 0 1 16 0z"/><path d="M10 12v6a2 2 0 0 0 4 0v-6"/>',
    pic: '<path d="M12 3c1 4 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
    aff: '<path d="M7 18a4 4 0 0 1-.500-8A5 5 0 0 1 16 9a4.500 4.500 0 0 1 1 9z"/><path d="M9 21h6"/>',
    erb: '<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14z"/><path d="M5 19l9-9"/>',
    agr: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M5 8l14 8M19 8L5 16"/>',
    ter: '<path d="M3 19l6-10 4 6 2-3 6 7z"/>',
    ama: '<path d="M7 5.500c5-3 12 2.500 10 9.500s-9 6-11 1 0-9.500 1-10.500z"/><path d="M8 18c1-5 7-6 8-12"/>'
  };
  const gIco = (a, px, tip) => '<svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" ' + (tip ? 'role="img" aria-label="' + esc(tip) + '"' : 'aria-hidden="true"') + ' style="fill:none;stroke:' + AX[a].c + ';stroke-width:1.800;stroke-linecap:round;stroke-linejoin:round;flex:none;pointer-events:all"><title>' + esc(tip || AX[a].n) + '</title><rect width="24" height="24" fill="none" stroke="none"/>' + GI[AX[a].k] + '</svg>';
  const gusti = p => '<div class="gusti">' + top3(p).map(o => '<span>' + gIco(o.a, 20) + AX[o.a].n + '</span>').join('') + '</div>';
  // i due tagli più adatti a una ricetta, o i due stili più adatti a un taglio
  function consigliati(tipo, x) {
    const k = tipo + ':' + x.id + ':' + (x.ric ? JSON.stringify(x.ric) : ''); if (memoAbb[k]) return memoAbb[k];
    const r = tipo === 'taglio' ? D.STILI.map(s => ({ n: s.nome, p: E.abbina(s.ric, x).punti })) : D.TAGLI.map(t => ({ n: t.nome.split(' (')[0], p: E.abbina(x.ric, t).punti }));
    return (memoAbb[k] = r.sort((a, b) => b.p - a.p).slice(0, 2).map(o => o.n).join(', '));
  }
  const ANIM_C = { manzo: '#e8504f', maiale: '#ea8fb4', pollo: '#f0d23c', agnello: '#62b56f' };
  let segni = { fav: {}, prov: {} }, tFiltro = 'tutti';
  function salvaSegni() { ls.set('sg_segni', segni); if (nuvola) { try { db.doc('data/users/' + uid + '/segni').set({ fav: segni.fav, prov: segni.prov }).catch(() => { }); } catch (e) { } } }
  function rTarget() {
    const T0 = targetInfo();
    $('tAttuale').innerHTML = T0 ? '<div class="card attuale"><div style="min-width:0"><div class="occh">Target attuale</div><div class="tn">' + esc(T0.nome) + '</div><div style="margin-top:6px">' + gusti(T0.r) + '</div></div><div class="riga"><a class="bott" href="#componi">Vai a comporre</a><button type="button" class="perico" id="tTogli">Rimuovi il target</button></div></div>' : '<div class="card tenue">Nessun target scelto. Puoi anche comporre senza target: vedrai solo il profilo del tuo rub.</div>';
    const SEG = [['stile', 'Stile', D.STILI.length + ' profili regionali'], ['comm', 'Rub commerciale', D.COMM.length + ' prodotti'], ['taglio', 'Taglio di carne', D.TAGLI.length + ' tagli']];
    $('tSeg').innerHTML = SEG.map(x => '<button type="button" class="' + (tSeg === x[0] ? 'on' : '') + '" data-seg="' + x[0] + '" aria-pressed="' + (tSeg === x[0]) + '">' + IC[x[0]] + '<span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>').join('');
    $('tPasso2').textContent = tSeg === 'stile' ? 'Scegli lo stile' : tSeg === 'comm' ? 'Scegli il rub da replicare' : 'Scegli il taglio';
    const lista = tSeg === 'stile' ? D.STILI : tSeg === 'comm' ? D.COMM : D.TAGLI, ch = x => tSeg + ':' + x.id;
    const nf = lista.filter(x => segni.fav[ch(x)]).length, np = lista.filter(x => segni.prov[ch(x)]).length;
    $('tFiltro').innerHTML = [['tutti', 'Tutti'], ['fav', 'Preferiti (' + nf + ')'], ['prov', 'Già provati (' + np + ')']].map(x => '<button type="button" class="mini' + (tFiltro === x[0] ? ' on' : '') + '" data-tf="' + x[0] + '">' + x[1] + '</button>').join('');
    const q = $('tCerca').value.trim().toLowerCase();
    const vis = lista.filter(x => (tFiltro === 'tutti' || segni[tFiltro][ch(x)]) && (!q || (x.nome + ' ' + (x.desc || '') + ' ' + (x.marca || '') + ' ' + (x.animale || '')).toLowerCase().includes(q)));
    const att = x => S.target && S.target.tipo === tSeg && S.target.id === x.id;
    const card = x => {
      const p = tSeg === 'taglio' ? E.idealeTaglio(x) : E.profilo(x.ric), t3 = top3(p), k = ch(x), sel = att(x);
      const c1 = tSeg === 'taglio' ? ANIM_C[x.animale] : AX[t3[0].a].c, c2 = tSeg === 'taglio' ? '#1c2027' : AX[t3[1].a].c;
      const sotto = tSeg === 'stile' ? esc(x.desc) : tSeg === 'comm' ? '<span class="pill ' + x.conf + '">stima ' + x.conf + '</span> <a href="' + esc(x.fonte) + '" target="_blank" rel="noopener">scheda del prodotto</a>' : esc(ANIMALI[x.animale] + ' · ' + x.nota);
      const ingr = x.ric ? '<div class="pic tenue">' + Object.keys(x.ric).slice(0, 7).map(id => esc((E.map[id] || { nome: id }).nome.toLowerCase())).join(', ') + (Object.keys(x.ric).length > 7 ? ' e altri ' + (Object.keys(x.ric).length - 7) : '') + '</div>' : '';
      return '<div class="card tc' + (sel ? ' sel' : '') + '"><div class="testa" style="background:linear-gradient(110deg,' + c1 + '59,' + c2 + '2e)"><h3 style="flex:1;min-width:0">' + esc(x.nome) + (x.mod ? ' <span class="pill" style="font-family:var(--corpo);font-weight:400">modificato</span>' : '') + '</h3><div class="segni"><button type="button" class="' + (segni.fav[k] ? 'on' : '') + '" data-fav="' + k + '" aria-pressed="' + !!segni.fav[k] + '" aria-label="Preferito" title="Preferito">' + IC.stella + '</button><button type="button" class="' + (segni.prov[k] ? 'on' : '') + '" data-prov="' + k + '" aria-pressed="' + !!segni.prov[k] + '" aria-label="Già provato" title="Già provato">' + IC.spunta + '</button></div></div><div class="corpo">' + (tSeg === 'taglio' ? '<div class="gusti">' + (E.aggettivi(x).map(g => '<span style="padding-left:11px">' + esc(g) + '</span>').join('') || '<span style="padding-left:11px">equilibrata</span>') + '</div>' : gusti(p)) + '<div class="pic">' + sotto + '</div><div class="pic carne">' + IC.taglio + '<span><span class="tenue">' + (tSeg === 'taglio' ? 'Stili più adatti: ' : 'Carne consigliata: ') + '</span>' + esc(consigliati(tSeg, x)) + '</span></div>' + (tSeg === 'comm' ? '<div class="pic tenue">' + esc(x.nota) + '</div>' : '') + ingr + '<div class="riga az" style="margin-top:auto;padding-top:4px"><button type="button" class="mini ' + (sel ? '' : 'pri') + '" data-' + (x.ric ? 'load' : 't') + '="' + tSeg + '" data-id="' + x.id + '">' + (x.ric ? 'Usa come target' : sel ? 'È il target' : 'Usa come target') + '</button>' + (x.ric ? '<button type="button" class="mini" data-t="' + tSeg + '" data-id="' + x.id + '" title="Tiene la tua ricetta e mette questo profilo in tratteggio">Solo confronto</button><button type="button" class="mini" data-mod="' + tSeg + '" data-id="' + x.id + '">Modifica</button>' + (x.mod && puoModificare() ? '<button type="button" class="mini" data-ripr="' + x.id + '">Ripristina</button>' : '') : '') + '</div></div></div>';
    };
    const gruppo = tSeg === 'stile' ? 'area' : tSeg === 'comm' ? 'marca' : 'animale';
    let h = '';
    [...new Set(vis.map(x => x[gruppo]))].forEach(g => { h += '<h3 class="gruppo">' + esc(tSeg === 'taglio' ? ANIMALI[g] : g) + '</h3><div class="el">' + vis.filter(x => x[gruppo] === g).map(card).join('') + '</div>'; });
    $('tLista').innerHTML = h || '<p class="tenue" style="margin-top:14px">' + (tFiltro === 'fav' ? 'Nessun preferito qui. Tocca la stella su una scheda per aggiungerlo.' : tFiltro === 'prov' ? 'Niente di segnato come provato. Tocca la spunta su una scheda dopo averlo cucinato.' : 'Nessun risultato.') + '</p>';
  }
  const salvatoAperto = () => S.editId ? (nuvola ? comuni.find(r => r.id === S.editId && r.autore === uid) : locali().find(r => r.id === S.editId)) : null;
  function rElim() { $('zonaElim').hidden = !salvatoAperto(); }
  async function elimina() {
    const r = salvatoAperto(); if (!r) return;
    try {
      if (nuvola) await salvaMiei(miei().filter(x => x.id !== r.id)); else { ls.set('sg_ricette', locali().filter(x => x.id !== r.id)); rRicettario(); }
      S.editId = null; S.base = ''; ls.set('sg_stato', S); $('conferma').hidden = true; rElim(); msg('"' + r.nome + '" eliminato dal ricettario. La ricetta resta qui finché non la svuoti.');
    } catch (e) { $('cfErr').textContent = 'Non sono riuscito a eliminare: riprova.'; }
  }
  function rMod() {
    const m = S.mod, x = m && trova(m.tipo === 'stile' ? D.STILI : D.COMM, m.id);
    $('modBanner').hidden = !x; if (!x) return;
    $('modTxt').innerHTML = 'Modifichi <b>' + esc(x.nome) + '</b>' + (puoModificare() ? '' : ' <span class="tenue">(solo il proprietario può salvarlo)</span>');
    $('modSalva').disabled = !puoModificare();
    $('modSalva').title = 'Sostituisce la ricetta di partenza' + (nuvola ? ' per tutti gli invitati' : '') + '. Puoi ripristinare l\'originale da Target.';
  }

  // ---------- carni
  function rCarni() {
    $('cSeg').innerHTML = [['tutti', 'Tutte']].concat(Object.entries(ANIMALI)).map(s => '<button type="button" class="mini cb' + (cSeg === s[0] ? ' on' : '') + '" data-cseg="' + s[0] + '" aria-pressed="' + (cSeg === s[0]) + '">' + IC[s[0]] + s[1] + '</button>').join('');
    const r = ric();
    if (!S.items.length) { $('cLista').innerHTML = '<p class="tenue">Componi prima un rub.</p>'; return; }
    const l = D.TAGLI.filter(t => cSeg === 'tutti' || t.animale === cSeg).map(t => ({ t, a: E.abbina(r, t, t.id === S.taglio ? S.cott : null) })).sort((x, y) => y.a.punti - x.a.punti);
    $('cLista').innerHTML = l.map(o => {
      const pt = Math.round(o.a.punti), cl = pt >= 70 ? 'ok' : pt >= 50 ? 'warn' : 'bad', par = pt >= 70 ? 'buona intesa' : pt >= 50 ? 'intesa media' : 'poca intesa', sc = o.t.id === S.taglio;
      return '<div class="card"' + (sc ? ' style="border-color:var(--acc)"' : '') + '><div class="riga" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0;flex:1 1 130px"><h3>' + esc(o.t.nome) + '</h3><div class="tenue pic">' + ANIMALI[o.t.animale] + ' · ' + D.COTTURE[o.a.cott] + '</div></div><div class="indic st ' + cl + '" title="Intesa tra il tuo rub e questo taglio, da 0 a 100"><span class="num" style="font-family:var(--disp);font-size:1.15rem;line-height:1">' + pt + '</span><span>' + par + '</span></div></div><div class="bar" aria-hidden="true"><span style="width:' + o.a.punti + '%;background:var(--' + cl + ')"></span></div><div class="pic">' + esc(o.a.motivo) + '</div><div class="riga az" style="margin-top:auto;flex-wrap:nowrap"><button type="button" class="mini' + (sc ? ' pri' : '') + '" data-usa="' + o.t.id + '"' + (sc ? ' disabled' : '') + '>' + (sc ? 'Scelto per dosare' : 'Usa per dosare') + '</button><button type="button" class="mini" data-tt="' + o.t.id + '">Usa come target</button></div></div>';
    }).join('');
  }

  // ---------- ricettario
  const locali = () => ls.get('sg_ricette', []);
  function rRicettario() {
    $('rStato').textContent = nuvola ? (nuvolaPronta ? 'Ricettario comune attivo: lo vedono tutte le persone invitate. Ognuno modifica solo i propri rub.' : 'Collegamento al ricettario comune in corso…') : 'Ricettario solo su questo dispositivo. Aprendo la pagina da Claude diventa comune con le persone che inviti.';
    const tutti = comuni.map(r => Object.assign({ com: true }, r)).concat(locali().map(r => Object.assign({ loc: true }, r))).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    $('rLista').innerHTML = tutti.length ? tutti.map(r => {
      const o = {}; (r.items || []).forEach(i => { if (E.map[i.id]) o[i.id] = +i.g || 0; });
      const mio = r.loc || r.autore === uid, t = Object.values(o).reduce((s, v) => s + v, 0);
      return '<div class="card"><div class="riga" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0"><h3>' + esc(r.nome) + '</h3><div class="tenue pic">' + (r.loc ? 'Su questo dispositivo' : mio ? 'Tuo' : 'di ' + esc(nomi[r.autore] || 'un invitato')) + ' · ' + Math.round(t) + ' g · ' + Object.keys(o).length + ' ingredienti</div></div>' + miniP(E.profilo(o)) + '</div><div class="pic tenue">' + Object.keys(o).sort((a, b) => o[b] - o[a]).map(id => esc(E.map[id].nome.toLowerCase())).join(', ') + '</div><div class="riga az" style="margin-top:auto;flex-wrap:nowrap"><button type="button" class="mini pri cb" data-apri="' + esc(r.id) + '" data-loc="' + (r.loc ? 1 : 0) + '">' + (mio ? IC.apri + 'Apri' : IC.copia + 'Duplica') + '</button><button type="button" class="mini cb" data-rtg="' + esc(r.id) + '" data-loc="' + (r.loc ? 1 : 0) + '">' + IC.bersaglio + 'Usa come target</button></div></div>';
    }).join('') : '<p class="tenue">Ancora nessun rub salvato. Componi una ricetta e premi "Salva nel ricettario".</p>';
  }
  const cercaRic = (id, loc) => (loc ? locali() : comuni).find(r => r.id === id);
  async function salvaMiei(lista) { await db.doc('ricettario/' + uid).set({ autore: uid, rub: lista, agg: Date.now() }); }
  const miei = () => comuni.filter(r => r.autore === uid).map(r => ({ id: r.id, nome: r.nome, items: r.items, target: r.target || null, taglio: r.taglio || null, cott: r.cott || null, ts: r.ts }));
  async function salva() {
    const nome = S.nome.trim();
    if (!S.items.length) { msg('La ricetta è vuota.'); return false; }
    if (!nome) { $('nome').focus(); msg('Dai un nome al rub prima di salvarlo.'); return false; }
    const tg = S.target && S.target.tipo !== 'ricetta' ? S.target : null;
    const rec = { id: S.editId || ('r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), nome, items: S.items.map(i => ({ id: i.id, g: i.g })), target: tg, taglio: S.taglio, cott: S.cott, ts: Date.now() };
    try {
      if (nuvola) {
        if (!nuvolaPronta) { msg('Il ricettario comune sta ancora caricando: riprova tra qualche secondo.'); return false; }
        const l = miei().filter(r => r.id !== rec.id); l.push(rec); await salvaMiei(l);
      } else { const l = locali().filter(r => r.id !== rec.id); l.push(rec); ls.set('sg_ricette', l); }
      S.editId = rec.id; S.esempio = false; segnaPulito(); vola(nome); rElim(); msg('Salvato come "' + nome + '".'); if (!nuvola) rRicettario(); return true;
    } catch (e) { msg('Non sono riuscito a salvare: ' + (e && e.message ? e.message : 'permesso negato o rete assente') + '.'); }
  }

  // ---------- dati
  let dAperto = null;
  function puoModificare() { return !nuvola || proprietario; }
  function rDati() {
    const n = D.ING.length, nd = dispensa ? D.ING.filter(i => dispensa.has(i.id)).length : n;
    $('dConta').textContent = n + ' ingredienti';
    $('dNuovo').hidden = !puoModificare();
    const q = $('dCerca').value.trim().toLowerCase();
    let h = '';
    [...new Set(D.ING.map(i => i.cat))].forEach(cat => {
      const l = D.ING.filter(i => i.cat === cat && (!q || i.nome.toLowerCase().includes(q)));
      if (!l.length) return;
      h += '<h3 class="gruppo">' + esc(cat) + '</h3>' + l.map(i => '<div class="dr' + (dAperto === i.id ? ' sel' : '') + '"><button type="button" class="dn" data-det="' + esc(i.id) + '"><span>' + esc(i.nome) + '</span><small class="num">potenza ' + f1(i.pot) + (i.mod ? ' · corretto' : '') + (i.mio ? ' · tuo' : '') + '</small></button><span class="dg">' + top3(i.v).filter(o => o.v > 0).map(o => gIco(o.a, 20, AX[o.a].n + ': ' + f1(o.v) + ' su 10')).join('') + '</span></div>').join('');
    });
    $('dLista').innerHTML = h || '<p class="tenue">Nessun ingrediente trovato.</p>';
    const x = dAperto && E.map[dAperto], pn = $('dPannello');
    pn.hidden = !x; $('v-dati').classList.toggle('aperto', !!x);
    if (x) pn.innerHTML = '<aside class="pann' + (pn.dataset.era ? '" style="animation:none' : '') + '" aria-label="' + esc(x.nome) + '"><div class="riga" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><div style="min-width:0"><div class="occh">' + esc(x.cat) + '</div><h2 style="font-size:1.5rem;line-height:1.1">' + esc(x.nome) + '</h2></div><button type="button" class="ico" data-edchiudi="1" aria-label="Chiudi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div style="margin-top:10px">' + gusti(x.v) + '</div>' + ruotaSvg(x.v) + '<div class="stat"><div><b class="num">' + f1(x.pot) + '</b><span>potenza</span></div><div><b class="num">' + Math.round(x.na * 100) + '%</b><span>sale</span></div><div><b class="num">' + Math.round(x.z * 100) + '%</b><span>zucchero</span></div></div>' + (x.al.length ? '<p class="pic" style="margin:10px 0 0">Allergeni: ' + esc(x.al.join(', ')) + '</p>' : '') + '<h3 style="margin-top:16px">' + (puoModificare() ? 'Correggi i punteggi' : 'Punteggi') + '</h3>' + editor(x) + '</aside>';
  }
  // ruota statica di un profilo, con il valore accanto a ogni asse
  function ruotaSvg(p) {
    const R = 80, CY = 6, pos = (a, v) => { const th = 2 * Math.PI * a / NA - Math.PI / 2, r = R * v / 10; return [r * Math.cos(th), CY + r * Math.sin(th)]; };
    const xy = q => q[0].toFixed(1) + ',' + q[1].toFixed(1), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let o = '<svg viewBox="-148 -96 296 210" role="img" aria-label="Profilo sui nove assi" style="width:100%;height:auto;display:block;margin-top:6px">';
    for (const lv of [2.5, 5, 7.5, 10]) o += '<polygon points="' + AX.map((_, a) => xy(pos(a, lv))).join(' ') + '" fill="none" stroke="#3a414d" stroke-width="' + (lv === 10 || lv === 5 ? 0.8 : 0.4) + '"/>';
    AX.forEach((ax, a) => { o += '<path d="M0,' + CY + 'L' + xy(pos(a, 10)) + '" stroke="' + ax.c + '" stroke-opacity=".4" stroke-width=".7"/>'; });
    // uno spicchio per asse, lungo quanto il valore: resta leggibile anche con un solo sapore dominante
    p.forEach((x, a) => {
      if (x <= 0) return; const th = 2 * Math.PI * a / NA - Math.PI / 2, w = 0.3, r = R * x / 10;
      const p1 = [r * Math.cos(th - w), CY + r * Math.sin(th - w)], p2 = [r * Math.cos(th + w), CY + r * Math.sin(th + w)];
      o += '<path d="M0,' + CY + 'L' + xy(p1) + 'A' + r.toFixed(1) + ',' + r.toFixed(1) + ' 0 0 1 ' + xy(p2) + 'Z" fill="' + AX[a].c + '" fill-opacity=".9" stroke="#1c2027" stroke-width=".8"/>';
    });
    AX.forEach((ax, a) => { const q = pos(a, 11.6), anc = q[0] > 12 ? 'start' : q[0] < -12 ? 'end' : 'middle'; o += '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '" text-anchor="' + anc + '" style="font-size:10.5px;fill:' + (p[a] > 0 ? '#ece8e1' : '#7c7872') + ';font-family:inherit">' + ax.n + ' ' + f1(p[a]) + '</text>'; });
    return o + '</svg>';
  }
  function editor(i, nuovo) {
    const ro = puoModificare() ? '' : ' disabled';
    return '<div class="edbox" data-ed="' + esc(i.id || '') + '">' + (nuovo ? '<div class="ed"><label style="grid-column:1/-1">Nome<input id="ed-nome" type="text" maxlength="50"></label><label>Sale contenuto (0-1)<input id="ed-na" type="number" min="0" max="1" step="0.05" value="0"></label><label>Zucchero (0-1)<input id="ed-z" type="number" min="0" max="1" step="0.1" value="0"></label></div>' : '') +
      '<div class="ed">' + AX.map((ax, a) => '<label>' + ax.n + '<input class="num" id="ed-v' + a + '" type="number" min="0" max="10" step="0.5" value="' + i.v[a] + '"' + ro + '></label>').join('') + '<label>Potenza<input class="num" id="ed-pot" type="number" min="0.1" max="12" step="0.1" value="' + i.pot + '"' + ro + '></label></div>' +
      '<p class="pic tenue" style="margin:8px 0">Punteggi da 0 a 10: il carattere dell\'ingrediente. Potenza: quanto pesa a parità di grammi (sale = 1, cayenna = 5).</p>' +
      (puoModificare() ? '<div class="riga"><button type="button" class="mini pri" data-edsalva="' + (nuovo ? 'nuovo' : esc(i.id)) + '">Salva</button>' + (!nuovo && (i.mod || i.mio) ? '<button type="button" class="mini" data-edreset="' + esc(i.id) + '">' + (i.mio ? 'Elimina ingrediente' : 'Torna ai valori di partenza') + '</button>' : '') + '</div>' : '') + '</div>';
  }
  async function salvaConfig() {
    if (nuvola && proprietario) await db.doc('config/ingredienti').set({ ov: config.ov || {}, custom: config.custom || [], stili: config.stili || {}, agg: Date.now() });
    else ls.set('sg_config', config);
    applicaConfig(); rDati(); ricalcola(true);
  }

  // ---------- navigazione
  const VISTE = ['componi', 'target', 'carni', 'ricettario', 'dati', 'limiti'];
  function vistaAttiva() { const h = location.hash.replace('#', ''); return VISTE.includes(h) ? h : 'componi'; }
  function mostra() {
    const v = vistaAttiva();
    VISTE.forEach(x => $('v-' + x).classList.toggle('on', x === v));
    rSalva();
    document.querySelectorAll('nav.giu a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
    if (v === 'target') rTarget(); if (v === 'carni') rCarni(); if (v === 'ricettario') rRicettario(); if (v === 'dati') rDati(); if (v === 'componi') disegna();
    window.scrollTo(0, 0);
  }
  const vai = v => { if (vistaAttiva() === v) mostra(); else location.hash = v; };

  // ---------- eventi
  function eventi() {
    addEventListener('hashchange', mostra);
    $('nome').addEventListener('input', e => { S.nome = e.target.value; S.esempio = false; ls.set('sg_stato', S); rSalva(); });
    $('ricetta').addEventListener('input', e => { const k = e.target.dataset.g; if (k == null) return; S.items[k].g = Math.max(0, +e.target.value || 0); S.esempio = false; ricalcola(false); });
    $('ricetta').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.step != null) { const it = S.items[b.dataset.step], p = tot() >= 100 ? 1 : 0.5; it.g = Math.max(0, Math.round((it.g + p * b.dataset.d) * 10) / 10); $('g-' + b.dataset.step).value = it.g; ricalcola(false); }
      else if (b.dataset.lock != null) { S.items[b.dataset.lock].lock = !S.items[b.dataset.lock].lock; ricalcola(true); }
      else if (b.dataset.del != null) { ricorda(); const tolto = E.map[S.items[b.dataset.del].id].nome; S.items.splice(b.dataset.del, 1); ricalcola(true); msg(tolto + ' tolto dalla ricetta.', true); }
    });
    $('cerca').addEventListener('input', rCerca);
    $('risultati').addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (!b) return; const t = tot(); S.items.push({ id: b.dataset.add, g: t ? Math.max(1, Math.round(t * 0.05)) : 10, lock: false }); $('cerca').value = ''; S.esempio = false; ricalcola(true); });
    const scalaA = g => { const t = tot(); if (!(t > 0 && g > 0)) return; ricorda(); S.items.forEach(i => { i.g = Math.round(i.g * g / t * 10) / 10; }); ricalcola(true); };
    $('scala').addEventListener('click', () => scalaA(+$('lotto').value));
    $('scalaCarne').addEventListener('click', e => scalaA(+e.currentTarget.dataset.g));
    $('taglio').addEventListener('change', e => { S.taglio = e.target.value; S.cott = taglio().cotture[0]; rTagli(); ricalcola(false); });
    $('cottSeg').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; S.cott = b.dataset.c; rTagli(); ricalcola(false); });
    $('kg').addEventListener('input', e => { S.kg = Math.max(0, +e.target.value || 0); rDose(); ls.set('sg_stato', S); });
    $('maxN').addEventListener('input', e => { S.maxN = Math.max(2, Math.min(20, Math.round(+e.target.value) || 10)); ls.set('sg_stato', S); });
    $('soloDisp').addEventListener('change', e => { S.soloDisp = e.target.checked; ricalcola(false); });
    $('barre').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; S.asse = S.asse === +b.dataset.a ? null : +b.dataset.a; rBarre(); disegna(); });
    $('sugg').addEventListener('click', e => {
      const b = e.target.closest('[data-sg]'); if (!b) return; ricorda(); const x = $('sugg')._s[b.dataset.sg], t = tot(), g = Math.max(0.5, Math.round(x.q * t * 2) / 2);
      const it = S.items.find(i => i.id === x.id);
      if (x.tipo === 'piu') { if (it) it.g = Math.round((it.g + g) * 10) / 10; else S.items.push({ id: x.id, g, lock: false }); }
      else if (it) { it.g = Math.max(0, Math.round((it.g - g) * 10) / 10); if (it.g < 0.25) S.items = S.items.filter(i => i !== it); }
      S.esempio = false; ricalcola(true); msg('Mossa applicata: fedeltà ' + Math.round(E.fedelta(P, T.p)) + '%.', true);
    });
    $('proponi').addEventListener('click', () => {
      if (!T) return; const t = tot() || +$('lotto').value || 200, bl = {};
      S.items.forEach(i => { if (i.lock && t) bl[i.id] = i.g / t; });
      const r = E.proponi(T.r, { consentiti: consentiti(), maxN: S.maxN, bloccati: bl }), s = Object.values(r).reduce((a, b) => a + b, 0);
      if (!s) return msg('Nessun ingrediente disponibile: controlla la dispensa.');
      ricorda();
      S.items = Object.keys(r).map(id => ({ id, g: Math.round(r[id] / s * t * 10) / 10, lock: !!bl[id] })).sort((a, b) => b.g - a.g);
      S.esempio = false; ricalcola(true); msg('Ricetta proposta: fedeltà ' + Math.round(E.fedelta(P, T.p)) + '% con ' + S.items.length + ' ingredienti.', true);
    });
    $('vistaSw').addEventListener('click', () => { S.vista = S.vista === 'cotto' ? 'crudo' : 'cotto'; ricalcola(false); });
    $('interInt').addEventListener('click', () => { S.inter = !S.inter; ricalcola(false); });
    $('leg').addEventListener('click', e => { const b = e.target.closest('[data-liv]'); if (!b) return; const k = b.dataset.liv; if (k === 'carne') S.carne = !S.carne; else S.vedi[k] = !S.vedi[k]; ricalcola(false); });
    $('ribilancia').addEventListener('click', () => {
      if (!T || S.items.length < 2) return; const t = tot(), bl = {};
      S.items.forEach(i => { if (i.lock) bl[i.id] = i.g / t; });
      const ids = S.items.map(i => i.id), r = E.proponi(T.r, { consentiti: ids, maxN: ids.length, bloccati: bl }), s = Object.values(r).reduce((a, b) => a + b, 0);
      if (!s) return; ricorda(); const prima = Math.round(E.fedelta(P, T.p));
      S.items.forEach(i => { if (!i.lock) i.g = Math.round((r[i.id] || 0) / s * t * 10) / 10; });
      const tolti = S.items.filter(i => i.g <= 0).length; S.items = S.items.filter(i => i.g > 0);
      S.esempio = false; ricalcola(true); msg('Dosi ribilanciate: fedeltà da ' + prima + '% a ' + Math.round(E.fedelta(P, T.p)) + '%' + (tolti ? ', ' + tolti + (tolti > 1 ? ' ingredienti azzerati' : ' ingrediente azzerato') : '') + '.', true);
    });
    $('annulla').addEventListener('click', annulla);
    $('elimApri').addEventListener('click', () => { const r = salvatoAperto(); if (!r) return; $('cfNome').textContent = r.nome; $('cfErr').textContent = ''; $('conferma').hidden = false; $('cfAnnulla').focus(); });
    $('cfAnnulla').addEventListener('click', () => { $('conferma').hidden = true; });
    $('conferma').addEventListener('click', e => { if (e.target.id === 'conferma') $('conferma').hidden = true; });
    $('cfElimina').addEventListener('click', elimina);
    $('cInfo').addEventListener('click', () => { const t = $('cInfoTxt'); t.hidden = !t.hidden; $('cInfo').setAttribute('aria-expanded', !t.hidden); });
    const chiudiG = () => { $('guardia').hidden = true; inAttesa = null; };
    $('gdAnnulla').addEventListener('click', chiudiG);
    $('guardia').addEventListener('click', e => { if (e.target.id === 'guardia') chiudiG(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('guardia').hidden) chiudiG(); $('conferma').hidden = true; } });
    $('gdScarta').addEventListener('click', () => {
      const az = inAttesa; ricorda();
      try { S.items = JSON.parse(S.base || '[]').filter(x => E.map[x[0]]).map(x => ({ id: x[0], g: x[1], lock: false })); } catch (e) { }
      chiudiG(); ricalcola(true); if (az) az();
    });
    $('gdSalva').addEventListener('click', async () => {
      const nome = $('gdNome').value.trim(); if (!nome) { $('gdErr').textContent = 'Scrivi un nome per salvarlo.'; $('gdNome').focus(); return; }
      S.nome = nome; $('nome').value = nome; const az = inAttesa;
      if (await salva()) { chiudiG(); if (az) az(); } else $('gdErr').textContent = 'Non sono riuscito a salvare. Riprova, oppure scarta le modifiche.';
    });
    const ripiega = v => { S.grafChiuso = v; $('fisso').classList.toggle('chiuso', v); $('ripiega').setAttribute('aria-expanded', !v); $('ripiega').setAttribute('aria-label', v ? 'Mostra il grafico' : 'Riduci il grafico'); ls.set('sg_stato', S); };
    $('ripiega').addEventListener('click', () => ripiega(!S.grafChiuso)); ripiega(!!S.grafChiuso);
    if (matchMedia('(max-width:899px)').matches) $('opzGraf').open = false;
    $('salva').addEventListener('click', () => { if (salva() !== false) { barForza = false; rSalva(); } });
    $('salvaChiudi').addEventListener('click', () => { barNo = true; barForza = false; $('nome').blur(); rSalva(); });
    $('salvaMini').addEventListener('click', () => { barNo = false; barForza = true; rSalva(); });
    $('nome').addEventListener('blur', () => setTimeout(rSalva, 0));
    $('nuovo').addEventListener('click', () => { ricorda(); msg('Ricetta svuotata.', true); S.mod = null; S.items = []; S.nome = ''; S.editId = null; S.esempio = false; $('nome').value = ''; segnaPulito(); ricalcola(true); });
    $('copia').addEventListener('click', async () => {
      const t = tot(), txt = (S.nome || 'Rub') + ' (' + Math.round(t) + ' g)\n' + S.items.slice().sort((a, b) => b.g - a.g).map(i => '- ' + E.map[i.id].nome + ': ' + f1(i.g) + ' g (' + f1(i.g / t * 100) + '%)').join('\n');
      try { await navigator.clipboard.writeText(txt); msg('Ricetta copiata.'); } catch (e) { msg('Copia non consentita dal browser.'); }
    });
    const zoomA = d => { const M = scala(), nx = d > 0 ? LIV.find(l => l < M - 0.01) : LIV.slice().reverse().find(l => l > M + 0.01); if (nx == null) return; S.zoom = nx; disegna(); rZoom(); ls.set('sg_stato', S); };
    // rotellina del mouse sul grafico: zoom continuo
    $('cristallo').addEventListener('wheel', e => {
      if (!inPieno()) return; e.preventDefault(); const M = Math.max(2, Math.min(10, scala() * Math.exp(e.deltaY * 0.0015)));
      S.zoom = Math.round(M * 20) / 20; disegna(); rZoom(); clearTimeout(zoomA.t); zoomA.t = setTimeout(() => ls.set('sg_stato', S), 300);
    }, { passive: false });
    $('zPiu').addEventListener('click', () => zoomA(1)); $('zMeno').addEventListener('click', () => zoomA(-1));
    const azzera = () => { if (!inPieno()) return; S.zoom = 'auto'; pan.x = pan.y = 0; disegna(); rZoom(); ls.set('sg_stato', S); };
    $('cristallo').addEventListener('dblclick', azzera);
    $('zPieno').addEventListener('click', () => pieno(true));
    $('zChiudi').addEventListener('click', () => pieno(false));
    addEventListener('keydown', e => { if (e.key === 'Escape') { pieno(false); if (dAperto) { dAperto = null; rDati(); } } });
    addEventListener('hashchange', () => pieno(false));
    // ruota: trascinamento per spostarsi quando è ingrandita, tocco su un'etichetta per scegliere un asse
    const sv = $('cristallo'); let tr = null, mosso = false, pz = null;
    sv.addEventListener('pointerdown', e => { if (!inPieno() || scala() >= 9.99) return; tr = { x: e.clientX, y: e.clientY }; mosso = false; try { sv.setPointerCapture(e.pointerId); } catch (x) { } });
    sv.addEventListener('pointermove', e => {
      if (!tr || pz) return; const dx = e.clientX - tr.x, dy = e.clientY - tr.y; if (!mosso && Math.hypot(dx, dy) < 4) return;
      mosso = true; const bb = sv.getBoundingClientRect(), v = sv.viewBox.baseVal, k = Math.max(v.width / bb.width, v.height / bb.height); pan.x += dx * k; pan.y += dy * k; tr = { x: e.clientX, y: e.clientY }; sv.style.cursor = 'grabbing'; disegna();
    });
    const fineTr = () => { if (tr) { tr = null; rZoom(); } };
    sv.addEventListener('pointerup', fineTr); sv.addEventListener('pointercancel', fineTr);
    // pizzico a due dita: zoom continuo attorno al punto tra le dita; muovendo le due dita insieme il grafico si sposta
    const vb = (cx, cy) => { const bb = sv.getBoundingClientRect(), v = sv.viewBox.baseVal, k = Math.max(v.width / bb.width, v.height / bb.height); return [(cx - bb.left - bb.width / 2) * k, (cy - bb.top - bb.height / 2) * k + v.y + v.height / 2 - 6]; };
    const due = e => { const a = e.touches[0], b = e.touches[1]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, m: vb((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2) }; };
    sv.addEventListener('touchstart', e => { if (e.touches.length !== 2 || soloCarne() || !inPieno()) return; e.preventDefault(); const q = due(e); pz = { d: q.d, m: q.m, M: scala() }; tr = null; mosso = true; }, { passive: false });
    sv.addEventListener('touchmove', e => {
      if (!pz) return; e.preventDefault(); if (e.touches.length < 2) return;
      const q = due(e), M0 = scala(), M = Math.max(2, Math.min(10, pz.M * pz.d / q.d)), r = M0 / M;
      pan.x = q.m[0] - (pz.m[0] - pan.x) * r; pan.y = q.m[1] - (pz.m[1] - pan.y) * r; pz.m = q.m;
      S.zoom = M; disegna(); rZoom();
    }, { passive: false });
    const finePz = e => { if (!pz || e.touches.length) return; pz = null; S.zoom = Math.round(scala() * 20) / 20; disegna(); rZoom(); ls.set('sg_stato', S); };
    sv.addEventListener('touchend', finePz); sv.addEventListener('touchcancel', finePz);
    // Safari su iPhone: evita che il pizzico ingrandisca tutta la pagina
    sv.addEventListener('gesturestart', e => e.preventDefault());
    addEventListener('resize', disegna);
    sv.addEventListener('click', e => { if (mosso) { mosso = false; return; } const t = document.elementFromPoint(e.clientX, e.clientY) || e.target; if (t && t.dataset && t.dataset.a != null) { S.asse = S.asse === +t.dataset.a ? null : +t.dataset.a; rBarre(); disegna(); } });
    // target
    $('tSeg').addEventListener('click', e => { const b = e.target.closest('[data-seg]'); if (!b) return; tSeg = b.dataset.seg; tFiltro = 'tutti'; rTarget(); });
    $('tFiltro').addEventListener('click', e => { const b = e.target.closest('[data-tf]'); if (b) { tFiltro = b.dataset.tf; rTarget(); } });
    $('tCerca').addEventListener('input', rTarget);
    $('tAttuale').addEventListener('click', e => { if (!e.target.closest('#tTogli')) return; ricorda(); S.target = null; ricalcola(false); rTarget(); msg('Target rimosso. La ricetta non è stata toccata.', true); });
    $('tLista').addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.fav || b.dataset.prov) { const tipo = b.dataset.fav ? 'fav' : 'prov', k = b.dataset.fav || b.dataset.prov; if (segni[tipo][k]) delete segni[tipo][k]; else segni[tipo][k] = 1; salvaSegni(); rTarget(); return; }
      if (b.dataset.t) conGuardia(() => { ricorda(); S.target = { tipo: b.dataset.t, id: b.dataset.id }; if (b.dataset.t === 'taglio') { S.taglio = b.dataset.id; S.cott = taglio().cotture[0]; rTagli(); } ricalcola(false); vai('componi'); msg('Target ' + T.nome + ' in confronto: la tua ricetta non è cambiata.', true); });
      else if (b.dataset.load || b.dataset.mod) {
        const tipo = b.dataset.load || b.dataset.mod, x = trova(tipo === 'stile' ? D.STILI : D.COMM, b.dataset.id), eMod = !!b.dataset.mod;
        conGuardia(() => { carica(x.ric, { target: { tipo, id: x.id }, nome: eMod ? x.nome : (x.marca ? 'Clone ' + x.marca + ' ' : '') + x.nome + ' (mio)', editId: null, mod: eMod ? { tipo, id: x.id } : null });
        $('nome').value = S.nome; ricalcola(true); vai('componi'); msg(eMod ? 'Modifica le dosi, poi salva nello stile.' : 'Target ' + x.nome + ': la ricetta parte dalle sue dosi.', true); });
      } else if (b.dataset.ripr) {
        try { if (config.stili) delete config.stili[b.dataset.ripr]; await salvaConfig(); rTarget(); msg('Ricetta originale ripristinata.'); } catch (err) { msg('Non sono riuscito a ripristinare: riprova.'); }
      }
    });
    $('modEsci').addEventListener('click', () => { S.mod = null; ricalcola(false); });
    $('modSalva').addEventListener('click', async () => {
      const m = S.mod, t = tot(); if (!m || !t) return;
      const r = {}; S.items.slice().sort((a, b) => b.g - a.g).forEach(i => { if (i.g > 0) r[i.id] = Math.round(i.g / t * 1000) / 10; });
      try { config.stili = config.stili || {}; config.stili[m.id] = r; S.mod = null; segnaPulito(); await salvaConfig(); msg('Modifiche salvate nello stile.'); } catch (err) { msg('Non sono riuscito a salvare: riprova.'); }
    });
    // carni
    $('cSeg').addEventListener('click', e => { const b = e.target.closest('[data-cseg]'); if (b) { cSeg = b.dataset.cseg; rCarni(); } });
    $('cLista').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const id = b.dataset.usa || b.dataset.tt; if (!id) return;
      const fai = () => { S.taglio = id; S.cott = taglio().cotture[0]; if (b.dataset.tt) S.target = { tipo: 'taglio', id }; rTagli(); ricalcola(false); if (b.dataset.tt) vai('componi'); };
      if (b.dataset.tt) conGuardia(fai); else fai();
    });
    // ricettario
    $('rLista').addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const loc = b.dataset.loc === '1';
      if (b.dataset.apri) {
        const r = cercaRic(b.dataset.apri, loc); if (!r) return; const mio = loc || r.autore === uid;
        conGuardia(() => {
        S.items = (r.items || []).filter(i => E.map[i.id]).map(i => ({ id: i.id, g: +i.g || 0, lock: false }));
        ricorda(); S.mod = null; S.nome = mio ? r.nome : r.nome + ' (copia)'; S.editId = (mio && loc === !nuvola) ? r.id : null; S.esempio = false;
        if (r.target) S.target = r.target; if (r.taglio && trova(D.TAGLI, r.taglio)) { S.taglio = r.taglio; S.cott = r.cott; }
        $('nome').value = S.nome; rTagli(); segnaPulito(); ricalcola(true); vai('componi'); });
      } else if (b.dataset.rtg) {
        const r = cercaRic(b.dataset.rtg, loc); if (!r) return; const o = {}; r.items.forEach(i => { if (E.map[i.id]) o[i.id] = +i.g || 0; });
        S.target = { tipo: 'ricetta', nome: r.nome, p: E.profilo(o) }; ricalcola(false); vai('componi');
      } else if (b.dataset.canc) {
        if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Conferma eliminazione'; b.classList.remove('fan'); return; }
        try { if (loc) { ls.set('sg_ricette', locali().filter(r => r.id !== b.dataset.canc)); rRicettario(); } else await salvaMiei(miei().filter(r => r.id !== b.dataset.canc)); if (S.editId === b.dataset.canc) S.editId = null; }
        catch (err) { $('rStato').textContent = 'Non sono riuscito a eliminare: riprova.'; }
      }
    });
    // dati
    $('dCerca').addEventListener('input', rDati);
    const salvaDisp = () => { ls.set('sg_dispensa', dispensa ? [...dispensa] : null); rDati(); if (S.soloDisp) ricalcola(false); };
    $('dNuovo').addEventListener('click', () => { dAperto = null; $('dEditor').innerHTML = '<div class="card" style="margin-top:10px"><div class="riga" style="justify-content:space-between"><h3>Nuovo ingrediente</h3><button type="button" class="mini" data-edchiudi="1">Chiudi</button></div>' + editor({ id: '', v: new Array(NA).fill(0), pot: 1 }, true) + '</div>'; $('ed-nome').focus(); });
    const leggiEd = () => ({ v: AX.map((_, a) => Math.max(0, Math.min(10, +$('ed-v' + a).value || 0))), pot: Math.max(0.1, Math.min(12, +$('ed-pot').value || 1)) });
    $('v-dati').addEventListener('click', async e => {
      const b = e.target.closest('button,[data-edchiudi]'); if (!b) return;
      try {
        if (b.dataset.det) { $('dPannello').dataset.era = dAperto ? '1' : ''; dAperto = b.dataset.det; $('dEditor').innerHTML = ''; rDati(); }
        else if (b.dataset.edchiudi) { dAperto = null; $('dEditor').innerHTML = ''; rDati(); }
        else if (b.dataset.edsalva === 'nuovo') {
          const nome = $('ed-nome').value.trim(); if (!nome) return $('ed-nome').focus();
          const x = leggiEd(); config.custom = (config.custom || []).concat([{ id: 'mio_' + Date.now().toString(36), nome, cat: 'Personali', v: x.v, pot: x.pot, na: Math.max(0, Math.min(1, +$('ed-na').value || 0)), z: Math.max(0, Math.min(1, +$('ed-z').value || 0)) }]);
          $('dEditor').innerHTML = ''; await salvaConfig();
        } else if (b.dataset.edsalva) {
          const id = b.dataset.edsalva, x = leggiEd(), c = (config.custom || []).find(k => k.id === id);
          if (c) Object.assign(c, x); else { config.ov = config.ov || {}; config.ov[id] = x; }
          await salvaConfig();
        } else if (b.dataset.edreset) {
          const id = b.dataset.edreset; if (config.ov) delete config.ov[id]; config.custom = (config.custom || []).filter(k => k.id !== id); dAperto = null; await salvaConfig();
        }
      } catch (err) { msg('Non sono riuscito a salvare la correzione: riprova.'); }
    });
    $('dLista').addEventListener('change', e => {
      const id = e.target.dataset.disp; if (!id) return;
      if (!dispensa) dispensa = new Set(D.ING.map(i => i.id));
      if (e.target.checked) dispensa.add(id); else dispensa.delete(id);
      ls.set('sg_dispensa', [...dispensa]); if (S.soloDisp) ricalcola(false);
    });
  }

  // ---------- tour guidato: un riflettore si sposta sulle parti dell'app, un "dito" mostra i gesti, una scheda li spiega
  const TOUR = [
    { t: 'Benvenuto in SpiceGenie', x: 'Componi dry rub e mix di spezie guardando il loro profilo di gusto. Ti faccio fare un giro di un minuto.', logo: true, punti: ['Scegli un profilo da raggiungere', 'Dosa gli ingredienti e guarda il grafico muoversi', 'Scopri su quale carne funziona'] },
    { cap: 'Orientarsi', sel: 'nav.giu', t: 'Cinque sezioni', x: 'Ti muovi da qui. Si parte da Target, si lavora in Componi, si controlla in Carni. Ricettario e Speziale sono i tuoi archivi.', az: 'nav' },
    { cap: 'Target', v: 'target', sel: '#tSeg', t: 'Da cosa vuoi partire', x: 'Tre strade: uno stile regionale, un rub commerciale da replicare, oppure il taglio di carne che hai.', az: 'tseg' },
    { cap: 'Target', v: 'target', sel: '#tLista .tc', t: 'Una scheda per ogni profilo', x: '"Usa come target" porta le sue dosi nella tua ricetta. "Solo confronto" tiene la tua e cambia solo il tratteggio. La stella segna i preferiti.', az: 'scheda' },
    { cap: 'Componi', v: 'componi', sel: '#fisso', t: 'Il grafico del gusto', x: 'La forma colorata è il tuo rub su nove assi, il tratteggio bianco è il target. In alto la fedeltà dice quanto sei vicino.' },
    { cap: 'Componi', v: 'componi', sel: '#fisso', t: 'Si muove con la ricetta', x: 'Guarda: sto cambiando i grammi del primo ingrediente. La forma si sposta e la fedeltà cambia in tempo reale.', az: 'demo' },
    { cap: 'Componi', v: 'componi', sel: '#fisso', t: 'Un profilo alla volta', x: 'Rub, Target e Carne si accendono e si spengono. Li sto provando io: prima tolgo il target, poi aggiungo la carne.', az: 'leg' },
    { cap: 'Componi', v: 'componi', sel: '#ricetta .ing', t: 'La ricetta', x: 'Ogni riga è un ingrediente con i suoi grammi: usa − e + o scrivi il numero. Sopra cerchi e aggiungi, sotto porti il totale alla quantità che vuoi.', az: 'passo' },
    { cap: 'Componi', v: 'componi', sel: () => $('taglio').closest('.card'), t: 'Quanto rub sulla carne', x: 'Scegli taglio, cottura e chili: ti dice i grammi di rub che servono e quanto sale porti per chilo.' },
    { cap: 'Carni', v: 'carni', sel: '#cLista .card', t: 'L\'intesa con la carne', x: 'Per ogni taglio un numero da 0 a 100 dice quanto il tuo rub è adatto, e ti spiega perché.', az: 'carni' },
    { cap: 'Ricettario', v: 'componi', sel: '#salvaBar', t: 'Salva il tuo rub', x: 'Appena cambi qualcosa compare questa barra: dai un nome al rub e premi Salva. Vola nel Ricettario, da dove lo riapri o lo usi come target.', az: 'salva' },
    { cap: 'Speziale', v: 'dati', sel: '#dLista .dr', t: 'Tutti gli ingredienti', x: 'Tocca un ingrediente per vedere il suo profilo e correggere i punteggi dopo un assaggio. Ne apro uno.', az: 'spezia' },
    { t: 'Sei pronto', x: 'I numeri sono stime da tarare con le tue prove. Questo giro lo rivedi quando vuoi dal punto interrogativo in alto.', logo: true, fine: true }
  ];
  let tourI = -1, tourDemo = null, tourTimer = [], tourPulisci = null, tourForza = null;
  const tourEl = st => tourForza || (typeof st.sel === 'function' ? st.sel() : st.sel ? document.querySelector(st.sel) : null);
  const dopoMs = (ms, f) => { const i = tourI; tourTimer.push(setTimeout(() => { if (tourI === i) f(); }, ms)); };
  const fermo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function dito(el, tocca) {
    const d = $('tourDito'); if (!el || fermo()) { d.hidden = true; return; }
    const r = el.getBoundingClientRect(); d.hidden = false; d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
    if (tocca) dopoMs(560, () => { d.classList.remove('tocca'); void d.offsetWidth; d.classList.add('tocca'); });
  }
  function tourFerma() {
    tourTimer.forEach(clearTimeout); tourTimer = []; $('tourDito').hidden = true; tourForza = null;
    document.querySelectorAll('.tourAcceso').forEach(e => e.classList.remove('tourAcceso'));
    if (tourDemo) { cancelAnimationFrame(tourDemo.raf); const it = S.items[0]; if (it && tourDemo.id === it.id) { it.g = tourDemo.g; const inp = $('g-0'); if (inp) inp.value = it.g; ricalcola(false); } tourDemo = null; }
    if (tourPulisci) { const f = tourPulisci; tourPulisci = null; f(); }
  }
  const AZIONI = {
    nav() { const tabs = [...document.querySelectorAll('nav.giu a')]; let k = 0; const giro = () => { tabs.forEach(t => t.classList.remove('tourAcceso')); const t = tabs[k % tabs.length]; t.classList.add('tourAcceso'); dito(t, true); k++; dopoMs(950, giro); }; giro(); },
    tseg() { const b = [...document.querySelectorAll('#tSeg button')]; let k = 0; const giro = () => { b.forEach(x => x.classList.remove('tourAcceso')); const x = b[k % b.length]; if (!x) return; x.classList.add('tourAcceso'); dito(x, true); k++; dopoMs(1100, giro); }; giro(); },
    scheda() { const c = document.querySelector('#tLista .tc'); if (!c) return; const giro = () => { dito(c.querySelector('[data-load]'), true); dopoMs(1500, () => { dito(c.querySelector('[data-t]'), true); dopoMs(1500, () => { dito(c.querySelector('[data-fav]'), true); dopoMs(1500, giro); }); }); }; giro(); },
    demo() {
      const it = S.items[0]; if (!it || fermo()) return;
      tourDemo = { id: it.id, g: it.g, raf: 0 }; const t0 = performance.now(), base = it.g, amp = Math.max(20, base * 0.9);
      const passo = t => { if (!tourDemo) return; const k = (t - t0) / 2600; it.g = Math.round((base + amp * (0.5 - 0.5 * Math.cos(k * 2 * Math.PI))) * 10) / 10; const inp = $('g-0'); if (inp) inp.value = it.g; ricalcola(false); tourDemo.raf = requestAnimationFrame(passo); };
      tourDemo.raf = requestAnimationFrame(passo);
    },
    leg() {
      const prima = { tgt: S.vedi.tgt, rub: S.vedi.rub, carne: S.carne }; tourPulisci = () => { S.vedi.tgt = prima.tgt; S.vedi.rub = prima.rub; S.carne = prima.carne; ricalcola(false); };
      if (fermo()) return; const bt = k => document.querySelector('#leg [data-liv="' + k + '"]');
      const giro = () => { S.vedi.tgt = true; S.vedi.rub = true; S.carne = false; ricalcola(false); dito(bt('tgt'), true);
        dopoMs(900, () => { S.vedi.tgt = false; ricalcola(false); dopoMs(1300, () => { S.vedi.tgt = true; ricalcola(false); dito(bt('carne'), true);
          dopoMs(900, () => { S.carne = true; ricalcola(false); tourPos(); dopoMs(1700, () => { S.carne = false; ricalcola(false); tourPos(); dopoMs(700, giro); }); }); }); }); };
      giro();
    },
    passo() { const r = document.querySelector('#ricetta .ing'); if (!r) return; const piu = r.querySelector('[data-d="1"]'), meno = r.querySelector('[data-d="-1"]'); const giro = () => { dito(piu, true); dopoMs(1300, () => { dito(meno, true); dopoMs(1300, giro); }); }; giro(); },
    carni() { const b = [...document.querySelectorAll('#cSeg button')]; let k = 1; const giro = () => { const x = b[k % b.length]; if (!x) return; dito(x, true); k++; dopoMs(1200, giro); }; dopoMs(500, giro); },
    salva() { tourPos(); const giro = () => { dito($('salva'), true); dopoMs(750, () => { vola(S.nome || 'Il tuo rub'); dopoMs(2100, giro); }); }; giro(); },
    spezia() {
      const riga = document.querySelector('#dLista .dn'); if (!riga) return; tourPulisci = () => { dAperto = null; rDati(); };
      dito(riga, true); dopoMs(1100, () => { dAperto = riga.dataset.det; rDati(); $('tourDito').hidden = true; dopoMs(60, () => { tourForza = document.querySelector('.pann'); tourPos(); }); });
    }
  };
  function tourPos() {
    if (tourI < 0) return; const st = TOUR[tourI], el = tourEl(st), b = $('tourBuco'), c = $('tourCard'), fr = $('tourFreccia'), W = innerWidth, H = innerHeight, ch = c.offsetHeight, cw = c.offsetWidth;
    if (!el) { b.classList.add('vuoto'); fr.className = ''; Object.assign(b.style, { top: H / 2 + 'px', left: W / 2 + 'px', width: '0px', height: '0px' }); c.style.top = Math.max(12, (H - ch) / 2) + 'px'; c.style.left = (W - cw) / 2 + 'px'; return; }
    const r = el.getBoundingClientRect(), top = Math.max(6, r.top - 6), left = Math.max(6, r.left - 6), bot = Math.min(H - 6, r.bottom + 6), rig = Math.min(W - 6, r.right + 6);
    b.classList.remove('vuoto'); Object.assign(b.style, { top: top + 'px', left: left + 'px', width: (rig - left) + 'px', height: (bot - top) + 'px' });
    const sotto = H - bot - 16 >= ch, sopra = !sotto && top - 16 >= ch;
    const y = sotto ? bot + 16 : sopra ? top - 16 - ch : Math.max(12, H - ch - 12), x = Math.max(12, Math.min(W - cw - 12, (left + rig) / 2 - cw / 2));
    c.style.top = y + 'px'; c.style.left = x + 'px';
    fr.className = sotto ? 'su' : sopra ? 'giu' : ''; fr.style.left = Math.max(18, Math.min(cw - 32, (left + rig) / 2 - x - 7)) + 'px';
  }
  function coriandoli() {
    if (fermo() || !document.body.animate) return; const c = $('tourCard').getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + 70;
    for (let k = 0; k < 34; k++) {
      const e = document.createElement('div'); e.className = 'coriandolo'; e.style.background = AX[k % NA].c; e.style.left = cx + 'px'; e.style.top = cy + 'px'; document.body.appendChild(e);
      const an = Math.random() * Math.PI * 2, d = 90 + Math.random() * 170;
      e.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + Math.cos(an) * d + 'px,' + (Math.sin(an) * d * 0.8 - 40) + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg)', opacity: 1, offset: 0.6 }, { transform: 'translate(' + Math.cos(an) * d * 1.15 + 'px,' + (Math.sin(an) * d * 0.8 + 120) + 'px) rotate(' + (Math.random() * 720 - 360) + 'deg)', opacity: 0 }], { duration: 1500 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => e.remove();
    }
  }
  function tourVai(i) {
    tourFerma();
    document.body.classList.toggle('tourSalva', i >= 0 && i < TOUR.length && TOUR[i].az === 'salva');
    if (i < 0 || i >= TOUR.length) { $('tour').hidden = true; tourI = -1; ls.set('sg_tour', 1); return; }
    tourI = i; const st = TOUR[i], c = $('tourCard');
    $('tour').hidden = false; c.classList.toggle('grande', !!st.logo);
    $('tourPassi').innerHTML = TOUR.slice(1, -1).map((_, k) => '<i class="' + (k < i ? 'f' : '') + '"></i>').join('');
    $('tourCap').textContent = st.cap || ''; $('tourNum').textContent = st.logo ? '' : i + ' di ' + (TOUR.length - 2);
    $('tourT').textContent = st.t; $('tourX').textContent = st.x;
    const pu = $('tourPunti'); pu.hidden = !st.punti; pu.innerHTML = (st.punti || []).map((p, k) => '<li><b>' + (k + 1) + '</b><span>' + esc(p) + '</span></li>').join('');
    const lg = $('tourLogo'); lg.classList.toggle('si', !!st.logo);
    if (st.logo && !lg.firstChild) lg.innerHTML = document.querySelector('.marca svg').outerHTML.replace(/viewBox="[^"]*"/, 'viewBox="0 0 512 512"').replace(/width="\d+" height="\d+" style="[^"]*"/, '');
    $('tourIndietro').hidden = i === 0; $('tourSalta').hidden = i === TOUR.length - 1;
    $('tourAvanti').textContent = i === 0 ? 'Inizia il giro' : st.fine ? 'Scegli il primo target' : 'Avanti';
    [$('tourT'), $('tourX')].forEach(e => { e.classList.remove('cont'); void e.offsetWidth; e.classList.add('cont'); });
    const dopo = () => { const el = tourEl(st); if (el) el.scrollIntoView({ block: 'center' }); requestAnimationFrame(() => { tourPos(); if (st.fine) dopoMs(350, coriandoli); if (st.az && AZIONI[st.az]) dopoMs(650, () => AZIONI[st.az]()); }); };
    if (st.v && vistaAttiva() !== st.v) { location.hash = st.v; setTimeout(dopo, 90); } else dopo();
    $('tourAvanti').focus({ preventScroll: true });
  }
  function tourEventi() {
    $('tourApri').addEventListener('click', () => tourVai(0));
    $('tourAvanti').addEventListener('click', () => { if (tourI === TOUR.length - 1) { tourVai(-1); vai('target'); } else tourVai(tourI + 1); });
    $('tourIndietro').addEventListener('click', () => tourVai(tourI - 1));
    $('tourSalta').addEventListener('click', () => tourVai(-1));
    addEventListener('resize', tourPos); addEventListener('scroll', tourPos, { passive: true });
    addEventListener('keydown', e => { if (tourI < 0) return; if (e.key === 'Escape') tourVai(-1); else if (e.key === 'ArrowRight') tourVai(Math.min(TOUR.length - 1, tourI + 1)); else if (e.key === 'ArrowLeft' && tourI > 0) tourVai(tourI - 1); });
    if (!ls.get('sg_tour', 0)) setTimeout(() => { if (tourI < 0 && $('guardia').hidden) tourVai(0); }, 700);
  }

  // ---------- nuvola (ricettario comune)
  async function collega() {
    if (!(window.claude && window.claude.use)) return;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) { db = null; }
    if (!db || !user) return;
    try { uid = await user.id(); proprietario = (await user.isOwner()) || false; } catch (e) { return; }
    if (!uid) return;
    nuvola = true; rRicettario();
    try { const sn = await db.doc('data/users/' + uid + '/segni').get(); if (sn && sn.exists) { const x = sn.data() || {}; segni = { fav: Object.assign({}, x.fav || {}, segni.fav), prov: Object.assign({}, x.prov || {}, segni.prov) }; ls.set('sg_segni', segni); if (vistaAttiva() === 'target') rTarget(); } } catch (e) { } if (vistaAttiva() === 'dati') rDati();
    const timer = setTimeout(() => { if (!nuvolaPronta) $('rStato').textContent = 'Il ricettario comune non risponde. Le ricette salvate restano dove sono: riprova più tardi.'; }, 10000);
    try {
      db.collection('ricettario').onSnapshot(async snap => {
        clearTimeout(timer); const l = [];
        (snap.docs || []).forEach(d => { const x = d.data() || {}; (Array.isArray(x.rub) ? x.rub : []).forEach(r => { if (r && r.id && Array.isArray(r.items)) l.push(Object.assign({}, r, { autore: x.autore || d.id })); }); });
        comuni = l; nuvolaPronta = true; rElim();
        try { const ids = [...new Set(l.map(r => r.autore))].filter(i => i !== uid); if (ids.length && user.profiles) { const ps = await user.profiles(ids); ids.forEach(i => { nomi[i] = (ps && ps[i] && ps[i].name) || ''; }); } } catch (e) { }
        if (vistaAttiva() === 'ricettario') rRicettario();
      });
      db.doc('config/ingredienti').onSnapshot(snap => {
        if (!snap.exists) return; const x = snap.data() || {};
        config = { ov: Object.assign({}, x.ov || {}), custom: (x.custom || []).slice(), stili: Object.assign({}, x.stili || {}) };
        applicaConfig(); ricalcola(true); if (vistaAttiva() === 'dati') rDati();
      });
    } catch (e) { }
  }

  // ---------- avvio
  function avvia(caldo) {
    const salvato = (caldo && caldo.items) ? caldo : ls.get('sg_stato', null);
    if (salvato && Array.isArray(salvato.items)) S = Object.assign(S, salvato);
    config = Object.assign({ ov: {}, custom: [], stili: {} }, ls.get('sg_config', null) || {}); applicaConfig();
    const sg = ls.get('sg_segni', null); if (sg && sg.fav && sg.prov) segni = sg;
    dispensa = null; S.soloDisp = false;   // la dispensa per ora non si usa
    if (!trova(D.TAGLI, S.taglio)) { S.taglio = 'spare_ribs'; S.cott = 'ls'; }
    if (typeof S.base !== 'string') S.base = firma();
    if (typeof S.baseNome !== 'string') S.baseNome = S.nome || '';
    if (!S.vedi || typeof S.vedi !== 'object') S.vedi = { rub: true, tgt: true };
    $('nome').value = S.nome || ''; $('kg').value = S.kg; $('maxN').value = S.maxN; $('soloDisp').checked = !!S.soloDisp;
    rTagli(); eventi(); ricalcola(true); mostra(); tourEventi();
    if (S.esempio && ls.get('sg_tour', 0)) msg('È una ricetta di esempio: modificala o premi Svuota.');
    collega();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => S);
  if (hot && hot.ready) hot.ready(avvia); else avvia((hot && hot.data) || {});
})();
