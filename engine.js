/* SpiceGenie — motore di calcolo. Nessuna AI: solo aritmetica sui punteggi del database. */
(function (G) {
  const D = G.SGDATA, NA = D.AXES.length, K_SAT = 3;
  const E = { map: {} };

  E.reindex = function () { E.map = {}; D.ING.forEach(i => { E.map[i.id] = i; }); };
  E.reindex();

  // {id: grammi o parti} -> {id: frazione 0..1}
  E.fraz = function (ric) {
    let tot = 0; const o = {};
    for (const id in ric) if (E.map[id] && ric[id] > 0) tot += +ric[id];
    if (!tot) return o;
    for (const id in ric) if (E.map[id] && ric[id] > 0) o[id] = ric[id] / tot;
    return o;
  };
  // contributo grezzo per asse: somma di frazione × potenza × punteggio
  E.grezzo = function (fr) {
    const r = new Array(NA).fill(0);
    for (const id in fr) { const g = E.map[id], w = fr[id] * g.pot; for (let a = 0; a < NA; a++) r[a] += w * g.v[a]; }
    return r;
  };
  // saturazione: oltre una certa dose un sapore non cresce più in proporzione
  E.sat = x => 10 * (1 - Math.exp(-x / K_SAT));
  E.profilo = function (ric) { return E.grezzo(E.fraz(ric)).map(E.sat); };

  // fedeltà 0..100 tra due profili
  E.fedelta = function (p, t) {
    let d = 0, m = 0;
    for (let a = 0; a < NA; a++) { d += (p[a] - t[a]) ** 2; m += Math.max(p[a], t[a]) ** 2; }
    return m ? Math.max(0, 100 * (1 - Math.sqrt(d / m))) : 100;
  };
  // chi porta cosa su un asse (quote sul contributo grezzo)
  E.contributi = function (ric, a) {
    const fr = E.fraz(ric), out = []; let tot = 0;
    for (const id in fr) { const c = fr[id] * E.map[id].pot * E.map[id].v[a]; if (c > 0) { out.push({ id, c }); tot += c; } }
    out.forEach(o => { o.q = o.c / tot; });
    return out.sort((x, y) => y.c - x.c);
  };
  E.quotaSale = function (ric) { const fr = E.fraz(ric); let s = 0; for (const id in fr) s += fr[id] * E.map[id].na; return s; };
  E.quotaZucchero = function (ric) { const fr = E.fraz(ric); let s = 0; for (const id in fr) s += fr[id] * E.map[id].z; return s; };
  E.allergeni = function (ric) { const s = new Set(); for (const id in E.fraz(ric)) E.map[id].al.forEach(a => s.add(a)); return [...s].sort(); };

  // ---- simulazione del cotto: coefficienti stimati per tipo di cottura
  const IX = {}; D.AXES.forEach((x, a) => { IX[x.k] = a; });
  const lim = v => Math.max(0, Math.min(10, v));
  E.COTTURA = {
    ls: { erb: 0.55, agr: 0.5, pic: 0.85, dol: 0.9, fumo: 0.35, crosta: 0.8, uma: 0.08, txt: 'erbe e agrumi quasi si dimezzano, il fumo sale molto, la crosta porta un po\' di amaro' },
    hf: { erb: 0.75, agr: 0.75, pic: 0.95, dol: 0.7, fumo: 0.1, crosta: 1, uma: 0.06, txt: 'gli zuccheri caramellano e perdono dolcezza, il calore forte aggiunge amaro e una punta di fumo' }
  };
  // p = profilo crudo, z = quota di zuccheri del rub (0..1)
  E.cotto = function (p, cott, z) {
    const k = E.COTTURA[cott] || E.COTTURA.ls, q = p.slice(), perso = p[IX.dol] * (1 - k.dol);
    const bruciato = cott === 'hf' ? Math.min(3, Math.max(0, (z || 0) - 0.12) * 12) : 0;
    q[IX.dol] = p[IX.dol] * k.dol; q[IX.erb] = p[IX.erb] * k.erb; q[IX.agr] = p[IX.agr] * k.agr; q[IX.pic] = p[IX.pic] * k.pic;
    q[IX.ter] = p[IX.ter] * 1.05;
    q[IX.aff] = p[IX.aff] + (10 - p[IX.aff]) * k.fumo;
    q[IX.uma] = p[IX.uma] + (10 - p[IX.uma]) * k.uma;
    q[IX.ama] = p[IX.ama] + k.crosta + 0.5 * perso + bruciato;
    return q.map(lim);
  };
  // interazioni tra sapori: direzioni note (i sapori in miscela si smorzano a vicenda), intensità stimate
  E.interazioni = function (b) {
    const s = k => b[IX[k]] / 10, q = b.slice();
    q[IX.sal] = b[IX.sal] * (1 + 0.10 * s('uma') + 0.08 * s('agr'));
    q[IX.dol] = b[IX.dol] * (1 + 0.08 * s('sal') - 0.15 * s('agr') - 0.08 * s('ama'));
    q[IX.uma] = b[IX.uma] * (1 + 0.20 * s('sal'));
    q[IX.pic] = b[IX.pic] * (1 - 0.25 * s('dol'));
    q[IX.erb] = b[IX.erb] * (1 - 0.15 * s('pic'));
    q[IX.agr] = b[IX.agr] * (1 - 0.25 * s('dol'));
    q[IX.ama] = b[IX.ama] * (1 - 0.30 * s('dol') - 0.25 * s('sal'));
    return q.map(lim);
  };

  // ---- carne
  E.idealeTaglio = function (t) {
    const b = D.BASE[t.animale].slice(), sc = 0.75 + 0.06 * t.intens;
    D.AXES.forEach((ax, a) => {
      if (a > 0) b[a] *= sc;
      if (ax.k === 'pic') b[a] += (t.grasso - 3) * 0.4;
      if (ax.k === 'agr') b[a] += (t.grasso - 3) * 0.3;
      b[a] = Math.max(0, Math.min(10, b[a] + (t.d[ax.k] || 0)));
    });
    return b;
  };
  // ---- carattere proprio della carne (non quello che chiede al rub)
  E.CARNE_ASSI = [['gra', 'Untuosità'], ['dol', 'Dolcezza'], ['uma', 'Umami'], ['fer', 'Ferroso'], ['sel', 'Selvatico'], ['col', 'Collagene'], ['ten', 'Tenerezza']];
  E.carne = function (t) {
    const b = D.CARNE_BASE[t.animale], col = D.COLLAGENE[t.id] != null ? D.COLLAGENE[t.id] : 4, rosso = t.animale === 'manzo' || t.animale === 'agnello';
    return {
      gra: lim(t.grasso * 2), dol: lim(b.dol + (t.grasso - 3) * 0.8), uma: lim(b.uma + (t.intens - 3) * 0.8),
      fer: lim(b.fer + (t.intens - 3) * (rosso ? 0.8 : 0.3)), sel: lim(b.sel + (t.intens - 3) * (t.animale === 'agnello' ? 0.6 : 0.1)),
      col: lim(col), ten: lim(10 - col * 0.7 - (t.intens - 3) * 0.4)
    };
  };
  // la stessa carne sui nove assi del rub: di suo porta solo dolce, umami e poco altro. Niente piccante, niente agrumi.
  E.carneAssi = function (t) {
    const m = E.carne(t), p = new Array(NA).fill(0);
    p[IX.sal] = 0.5; p[IX.dol] = m.dol * 0.6; p[IX.uma] = m.uma; p[IX.ter] = m.fer * 0.25 + m.sel * 0.2; p[IX.erb] = m.sel * 0.12; p[IX.ama] = m.fer * 0.08;
    return p.map(lim);
  };
  E.aggettivi = function (t) {
    const m = E.carne(t), o = [];
    if (m.gra >= 8) o.push('molto grassa'); else if (m.gra >= 6) o.push('marezzata'); else if (m.gra <= 3) o.push('magra');
    if (m.dol >= 5.5) o.push('dolce');
    if (m.uma >= 7.5) o.push('sapore intenso'); else if (m.uma <= 4.5) o.push('delicata');
    if (m.fer >= 6) o.push('ferrosa');
    if (m.sel >= 5) o.push('selvatica');
    if (m.col >= 7) o.push('ricca di collagene');
    if (m.ten >= 8) o.push('tenerissima'); else if (m.ten <= 4) o.push('tenace');
    return o;
  };
  // perché un rub va o non va su una carne: regole lette dal carattere della carne
  E.consigli = function (ric, t, cott) {
    const m = E.carne(t), p = E.profilo(ric), o = [], g = k => p[IX[k]], add = (l, s) => o.push({ l, s });
    const forza = Math.max(g('pic'), g('aff'), g('ter'), g('erb'));
    if (m.gra >= 7) { if (g('pic') >= 4 || g('agr') >= 3) add('ok', 'Carne grassa: il piccante o l\'acidità del rub la alleggeriscono.'); else add('warn', 'Carne grassa: serve un po\' di piccante o di acidità per alleggerirla, il rub ne ha poca.'); }
    if (m.gra <= 3 && g('sal') >= 7) add('warn', 'Carne magra: con tanto sale si asciuga in fretta, tieni la dose bassa.');
    if (m.dol >= 5.5 && g('dol') >= 7) add('warn', 'Carne già dolce di suo: con tanto zucchero rischia di stuccare.');
    if (m.uma >= 7.5) { if (forza < 3) add('warn', 'Sapore intenso: regge un rub più deciso di questo.'); else add('ok', 'Sapore intenso: regge bene un rub deciso.'); }
    if (m.uma <= 4.5 && m.gra <= 5 && (forza > 7 || g('pic') > 6)) add('warn', 'Carne delicata: questo rub la copre.');
    if (m.fer >= 6) { if (g('pic') >= 3.5) add('ok', 'Nota ferrosa: il pepe la bilancia.'); else add('warn', 'Nota ferrosa: un po\' di pepe la bilancerebbe.'); }
    if (m.sel >= 5) { if (g('erb') >= 4 || g('agr') >= 3) add('ok', 'Carne selvatica: erbe o agrumi la puliscono.'); else add('warn', 'Carne selvatica: mancano erbe o agrumi per pulirla.'); }
    if (m.col >= 7 && cott === 'hf') add('warn', 'Ricca di collagene: in hot & fast resta tenace, è un taglio da low & slow.');
    if (m.col >= 7 && cott === 'ls' && g('dol') < 2.5) add('info', 'Cottura lunga: un po\' di zucchero aiuterebbe la crosta.');
    if (E.penaZucchero(ric, cott)) add('bad', 'Zuccheri al ' + Math.round(E.quotaZucchero(ric) * 100) + '%: in hot & fast bruciano.');
    return o;
  };
  E.penaZucchero = function (ric, cott) {
    const z = E.quotaZucchero(ric);
    if (cott === 'hf' && z > 0.12) return Math.min(30, (z - 0.12) * 150);
    return 0;
  };
  E.abbina = function (ric, t, cott) {
    const p = E.profilo(ric), id = E.idealeTaglio(t);
    cott = cott || t.cotture[0];
    // il sale lo regola la dose, il fumo a low & slow lo porta il fuoco: non penalizzano
    const pe = p.slice(); pe[0] = id[0];
    const iaf = D.AXES.findIndex(x => x.k === 'aff'); if (cott === 'ls' && pe[iaf] < id[iaf]) pe[iaf] = id[iaf];
    const pena = E.penaZucchero(ric, cott), punti = Math.max(0, E.fedelta(pe, id) - pena);
    const comuni = [], gap = [];
    D.AXES.forEach((ax, a) => {
      if (a === 0) return;
      if (p[a] >= 3.5 && id[a] >= 3.5) comuni.push({ n: ax.n, v: Math.min(p[a], id[a]) });
      gap.push({ n: ax.n, d: pe[a] - id[a] });
    });
    comuni.sort((x, y) => y.v - x.v); gap.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
    const parti = [];
    if (comuni.length) parti.push('Si incontrano su ' + comuni.slice(0, 2).map(c => c.n.toLowerCase()).join(' e ') + '.');
    if (gap[0] && Math.abs(gap[0].d) >= 1.5) parti.push(gap[0].d > 0 ? 'Più ' + gap[0].n.toLowerCase() + ' di quanto chieda il taglio.' : 'Meno ' + gap[0].n.toLowerCase() + ' di quanto chieda il taglio.');
    if (pena) parti.push('Zuccheri al ' + Math.round(E.quotaZucchero(ric) * 100) + '%: in ' + D.COTTURE[cott].toLowerCase() + ' bruciano.');
    return { punti, motivo: parti.join(' '), ideale: id, cott };
  };
  // dose di rub in g per kg di carne: la guida è il sale
  E.dose = function (ric, t) {
    const qs = E.quotaSale(ric), obiettivo = t ? t.sale : 9;
    if (qs < 0.02) return { gkg: 30, salekg: 30 * qs, obiettivo, senzaSale: true };
    const libera = obiettivo / qs, gkg = Math.max(12, Math.min(60, libera));
    return { gkg, salekg: gkg * qs, obiettivo, limitata: Math.abs(gkg - libera) > 0.5, alta: libera > 60 };
  };

  // ---- regole strutturali
  E.regole = function (ric, t, cott) {
    const out = [], p = E.profilo(ric), n = Object.keys(E.fraz(ric)).length;
    if (!n) return out;
    const qs = E.quotaSale(ric), qz = E.quotaZucchero(ric), d = E.dose(ric, t);
    const add = (l, s) => out.push({ l, s });
    if (d.senzaSale) add('warn', 'Rub quasi senza sale: sala la carne a parte, circa ' + d.obiettivo + ' g per kg.');
    else if (d.limitata && d.alta) add('warn', 'Poco sale (' + Math.round(qs * 100) + '%): anche con 60 g di rub per kg arrivi a ' + String(d.salekg.toFixed(1)).replace('.', ',') + ' g di sale per kg, sotto l\'obiettivo di ' + d.obiettivo + '.');
    else if (d.limitata) add('warn', 'Molto sale (' + Math.round(qs * 100) + '%): con la dose minima di 12 g per kg sei già a ' + String(d.salekg.toFixed(1)).replace('.', ',') + ' g di sale per kg.');
    else add('ok', 'Sale al ' + Math.round(qs * 100) + '%: con ' + Math.round(d.gkg) + ' g di rub per kg porti ' + String(d.salekg.toFixed(1)).replace('.', ',') + ' g di sale per kg.');
    if (qz > 0 && qs > 0) {
      const r = qz / qs;
      if (r > 3) add('warn', 'Zucchero ' + r.toFixed(1).replace('.', ',') + ' volte il sale: copre la carne e caramella presto.');
      else add('ok', 'Rapporto zucchero/sale ' + r.toFixed(1).replace('.', ',') + ' a 1.');
    }
    const pena = t ? E.penaZucchero(ric, cott || t.cotture[0]) : 0;
    if (pena) add('bad', 'Zuccheri al ' + Math.round(qz * 100) + '% in ' + D.COTTURE[cott || t.cotture[0]].toLowerCase() + ': bruciano. Scendi sotto il 12% o passa a low & slow.');
    const ord = p.map((v, a) => ({ v, a })).filter(o => o.a > 0).sort((x, y) => y.v - x.v);
    if (ord[0].v >= 8.5 && ord[0].v >= 1.8 * ord[1].v) add('warn', D.AXES[ord[0].a].n + ' domina (' + ord[0].v.toFixed(1).replace('.', ',') + ' su 10): il resto sparisce.');
    const iu = D.AXES.findIndex(x => x.k === 'uma'), ia = D.AXES.findIndex(x => x.k === 'ama'), ip = D.AXES.findIndex(x => x.k === 'pic');
    if (p[iu] < 1.5) add('warn', 'Umami basso: aggiungi aglio, cipolla, pomodoro, funghi o glutammato.');
    if (p[ia] > 4.5) add('warn', 'Amaro alto (' + p[ia].toFixed(1).replace('.', ',') + '): riduci caffè, cacao, curcuma o erbe legnose.');
    if (p[ip] > 7.5) add('warn', 'Molto piccante (' + p[ip].toFixed(1).replace('.', ',') + ' su 10).');
    if (n > 14) add('warn', n + ' ingredienti: oltre i 12-14 i sapori si confondono.');
    const al = E.allergeni(ric);
    if (al.length) add('info', 'Allergeni: ' + al.join(', ') + '.');
    return out;
  };

  // ---- ottimizzatore: scambio di quote tra coppie di ingredienti
  function costo(raw, t) { let s = 0; for (let a = 0; a < NA; a++) { const d = E.sat(raw[a]) - t[a]; s += d * d; } return s; }
  function ottimizza(x, ids, bloccati, t) {
    const M = ids.map(id => E.map[id].v.map(v => v * E.map[id].pot));
    const rar = ids.map(id => 1.5 * (3 - E.map[id].c));
    const raw = new Array(NA).fill(0);
    ids.forEach((id, i) => { for (let a = 0; a < NA; a++) raw[a] += x[i] * M[i][a]; });
    const tmp = new Array(NA);
    for (const passo of [0.08, 0.04, 0.02, 0.01, 0.005, 0.0025]) {
      for (let giro = 0; giro < 400; giro++) {
        const base = costo(raw, t); let best = -1e-9, bi = -1, bj = -1;
        for (let j = 0; j < ids.length; j++) {
          if (bloccati[j] || x[j] < passo - 1e-12) continue;
          for (let i = 0; i < ids.length; i++) {
            if (i === j || bloccati[i]) continue;
            for (let a = 0; a < NA; a++) tmp[a] = raw[a] + passo * (M[i][a] - M[j][a]);
            const g = base - costo(tmp, t) - passo * (rar[i] - rar[j]) - (x[i] < 1e-9 ? 0.03 : 0);
            if (g > best + 1e-12) { best = g; bi = i; bj = j; }
          }
        }
        if (bi < 0) break;
        x[bi] += passo; x[bj] -= passo;
        for (let a = 0; a < NA; a++) raw[a] += passo * (M[bi][a] - M[bj][a]);
      }
    }
    return x;
  }
  /* Propone una ricetta (parti su 100) vicina al target.
     opz: consentiti (array di id), maxN, bloccati {id: quota 0..1} */
  E.proponi = function (target, opz) {
    opz = opz || {};
    const bl = opz.bloccati || {}, maxN = opz.maxN || 10;
    let ids = (opz.consentiti || D.ING.map(i => i.id)).filter(id => E.map[id]);
    Object.keys(bl).forEach(id => { if (E.map[id] && !ids.includes(id)) ids.push(id); });
    const sommaBl = Math.min(0.95, Object.keys(bl).reduce((s, id) => s + (E.map[id] ? bl[id] : 0), 0));
    const liberi = ids.filter(id => !(id in bl));
    if (!liberi.length) return {};
    const avvio = (lista) => {
      const x = lista.map(id => id in bl ? bl[id] : 0);
      const start = lista.findIndex(id => !(id in bl) && E.map[id].na === 1);
      x[start >= 0 ? start : lista.findIndex(id => !(id in bl))] = 1 - sommaBl;
      return x;
    };
    let x = ottimizza(avvio(ids), ids, ids.map(id => id in bl), target);
    let attivi = ids.filter((id, i) => x[i] > 1e-9);
    for (let k = 0; k < 6 && attivi.length > maxN; k++) {
      const ord = ids.map((id, i) => ({ id, w: x[i], b: id in bl })).filter(o => o.w > 1e-9).sort((p, q) => (q.b - p.b) || (q.w - p.w));
      ids = ord.slice(0, Math.max(maxN, Object.keys(bl).length + 1)).map(o => o.id);
      x = ottimizza(avvio(ids), ids, ids.map(id => id in bl), target);
      attivi = ids.filter((id, i) => x[i] > 1e-9);
    }
    const out = {};
    ids.forEach((id, i) => { if (x[i] >= 0.004 || id in bl) out[id] = Math.round(x[i] * 1000) / 10; });
    return out;
  };

  // cosa aggiungere o togliere per avvicinarsi al target
  E.suggerisci = function (ric, target, consentiti, bloccati, tf) {
    tf = tf || (p => p);
    const fr = E.fraz(ric), f0 = E.fedelta(tf(E.profilo(ric), ric), target), out = [];
    const prova = (id, nuovo) => { const r = Object.assign({}, fr); if (nuovo <= 0) delete r[id]; else r[id] = nuovo; return E.fedelta(tf(E.profilo(r), r), target) - f0; };
    (consentiti || D.ING.map(i => i.id)).forEach(id => {
      if (!E.map[id] || (bloccati && bloccati[id])) return;
      for (const q of [0.01, 0.03, 0.06]) { const g = prova(id, (fr[id] || 0) + q); if (g > 0.4) out.push({ id, q, g, tipo: 'piu', r: g * (0.5 + 0.25 * E.map[id].c) }); }
    });
    Object.keys(fr).forEach(id => {
      if (bloccati && bloccati[id]) return;
      for (const k of [0.5, 0]) { const g = prova(id, fr[id] * k); if (g > 0.4) out.push({ id, q: fr[id] * (1 - k), g, tipo: 'meno', r: g }); }
    });
    const visti = new Set();
    return out.sort((a, b) => b.r - a.r).filter(o => { const k = o.tipo + o.id; if (visti.has(k)) return false; visti.add(k); return true; }).slice(0, 4);
  };

  G.SGE = E;
})(typeof window !== 'undefined' ? window : globalThis);
