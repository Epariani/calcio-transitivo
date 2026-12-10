/* Calcio e Transitività · interfaccia */
"use strict";

const $ = id => document.getElementById(id);
const COL = { blu: "#1C5CAB", blu2: "#2A78D6", aran: "#EB6834", verde: "#1BAF7A", viola: "#6250D6",
  rosso: "#C8323C", tenue: "#d6dde8", muto: "#6b7280", fbl: "#9dbbe3", far: "#f2b394", fgr: "#c4ccd8" };
const ST = { scheda: "veri", L: null, A: null, ham: { S: null, W: null }, t: 0, modo: "S", ordine: "finale",
  ciclo: "primo", fuoco: null, timer: null, chiave: null };

// ====================================================================== caricamento
function caricaVera(chiave) {
  const s = DATI.stagioni[chiave];
  const L = { nome: chiave, n: s.squadre.length, squadre: s.squadre, partite: s.partite, finale: s.finale,
    inizio: s.inizio, completa: s.completa };
  ST.chiave = chiave;
  imposta(L, { S: s.ham.S || null, W: s.ham.W || null });
  try { history.replaceState(null, "", "#" + chiave); } catch (e) { /* file:// */ }
}

function caricaSintetica() {
  const par = { n: +$("sint-n").value, s: +$("sint-s").value, pareggio: +$("sint-d").value,
    regola: document.querySelector("input[name=regola]:checked").value,
    seme: Math.floor(Math.random() * 1e9) };
  const L = G.generaSintetico(par);
  L.par = par;
  imposta(L, { S: G.primoHamilton(L, false), W: G.primoHamilton(L, true) });
}

function imposta(L, ham) {
  ferma();
  ST.L = L; ST.A = G.analizza(L); ST.ham = ham; ST.fuoco = null;
  const M = L.partite.length;
  $("t").max = M;
  const p = ST.A.primoS;
  ST.t = p ? Math.min(M, p.t + 1) : M;
  $("t").value = ST.t;
  disegna();
}

// ====================================================================== utilità
const blocco = () => ST.L.n / 2;
function data(t) {
  if (!ST.L.inizio || t <= 0) return "";
  const d = new Date(ST.L.inizio + "T12:00:00");
  d.setDate(d.getDate() + ST.L.partite[t - 1][5]);
  return d.toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
}
const nome = k => ST.L.squadre[k];
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
function partitaTxt(k) {
  const [c, o, x, y, g] = ST.L.partite[k];
  return `${nome(c)}–${nome(o)} ${x}-${y}`;
}
function ordineCorrente(cl) {
  const L = ST.L;
  if (ST.ordine === "attuale") return cl.ord;
  if (ST.ordine === "alfa") return [...Array(L.n).keys()].sort((a, b) => nome(a).localeCompare(nome(b)));
  return L.finale;
}
// partite tra a e b giocate prima di t: [{k, rel}] con rel '>' (a vince), '=' (pari), '<'
function scontri(a, b, t) {
  const out = [];
  for (let k = 0; k < t; k++) {
    const [c, o, x, y] = ST.L.partite[k];
    if ((c === a && o === b) || (c === b && o === a)) {
      const ga = c === a ? x : y, gb = c === a ? y : x;
      out.push({ k, rel: ga > gb ? ">" : ga === gb ? "=" : "<" });
    }
  }
  return out;
}

function cicloCorrente(st) {
  const n = ST.L.n, W = ST.modo === "S" ? st.S : st.W;
  if (ST.fuoco !== null) return { tipo: "fuoco", ciclo: G.cicloPer(st.S, W, n, ST.fuoco) };
  if (ST.ciclo === "ham") {
    const h = ST.ham[ST.modo];
    return { tipo: "ham", ciclo: h && ST.t > h.t ? h.ciclo : null, h };
  }
  const p = ST.modo === "S" ? ST.A.primoS : ST.A.primoW;
  return { tipo: "primo", ciclo: p && ST.t > p.t ? p.ciclo : null, p };
}

// ====================================================================== disegno
function disegna() {
  const L = ST.L, t = ST.t, st = G.stato(L, t), cl = G.classifica(L, t);
  const ord = ordineCorrente(cl);
  const cc = cicloCorrente(st);
  const archiCiclo = new Set();
  if (cc.ciclo) cc.ciclo.forEach((a, i) => archiCiclo.add(a + "," + cc.ciclo[(i + 1) % cc.ciclo.length]));
  infoTempo(); salti();
  matrice(st, ord, archiCiclo);
  grafo(st, ord, archiCiclo);
  numeri(st, cl);
  prova(st, cc);
  grafico();
  classifica(cl, st);
  spiegazione();
}

function infoTempo() {
  const L = ST.L, t = ST.t, M = L.partite.length;
  const g = t > 0 ? L.partite[t - 1][4] : 0;
  let s = `Partite giocate <b>${t}</b> su ${M}`;
  if (t > 0) s += ` · giornata <b>${g}</b>` + (data(t) ? ` · ${data(t)}` : "") + ` · ultima: ${esc(partitaTxt(t - 1))}`;
  $("info-t").innerHTML = s;
  $("t").value = t;
}

function salti() {
  const A = ST.A, L = ST.L, b = blocco();
  const gq = t => Math.ceil((t + 1) / b);
  const ev = [
    ["Primo assurdo debole", A.primoW, "W", "primo", COL.verde],
    ["Primo assurdo forte", A.primoS, "S", "primo", COL.blu],
    ["Primo triangolo", A.primo3 !== null ? { t: A.primo3 } : null, "S", "primo", COL.blu2],
    ["Giro completo debole", ST.ham.W, "W", "ham", COL.verde],
    ["Giro completo forte", ST.ham.S, "S", "ham", COL.viola]];
  $("salti").innerHTML = ev.map(([lab, e, m, c, col], i) =>
    `<button type="button" data-i="${i}" ${e ? "" : "disabled"}><span class="pallino" style="background:${col}"></span>` +
    `${lab} ${e ? `<small>(g. ${gq(e.t)})</small>` : "<small>(mai)</small>"}</button>`).join("") +
    `<button type="button" data-i="fine">Fine</button>`;
  $("salti").querySelectorAll("button").forEach(bt => bt.onclick = () => {
    ferma();
    if (bt.dataset.i === "fine") { ST.t = L.partite.length; disegna(); return; }
    const [, e, m, c] = ev[+bt.dataset.i];
    ST.t = e.t + 1; ST.modo = m; ST.ciclo = c; ST.fuoco = null;
    document.querySelector(`input[name=modo][value=${m}]`).checked = true;
    document.querySelector(`input[name=ciclo][value=${c}]`).checked = true;
    disegna();
  });
}

// ---------------------------------------------------------------- matrice
function matrice(st, ord, archiCiclo) {
  const n = ST.L.n, cs = Math.min(26, Math.floor(460 / n)), top = 20;
  const lw = Math.max(118, 22 + 6.2 * Math.max(...ST.L.squadre.map(s => s.length)));
  const W = lw + n * cs + 4, H = top + n * cs + 4;
  const pos = new Array(n); ord.forEach((k, i) => pos[k] = i);
  const posF = new Array(n); ST.L.finale.forEach((k, i) => posF[k] = i);
  const ultima = ST.t > 0 ? ST.L.partite[ST.t - 1] : null;
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
  for (let j = 0; j < n; j++)
    s += `<text x="${lw + j * cs + cs / 2}" y="${top - 6}" text-anchor="middle" font-size="${cs > 20 ? 10 : 8.5}" fill="#888">${j + 1}</text>`;
  for (let i = 0; i < n; i++) {
    const a = ord[i], f = ST.fuoco === a ? " fuoco" : "";
    s += `<text class="etichetta${f}" data-sq="${a}" x="${lw - 5}" y="${top + i * cs + cs / 2 + 3.5}" text-anchor="end">${i + 1} ${esc(nome(a))}</text>`;
    for (let j = 0; j < n; j++) {
      const b = ord[j];
      let col = "#fff";
      if (a === b) col = "#5c5f66";
      else if (st.S[a * n + b]) col = ST.ordine === "alfa" ? (posF[a] < posF[b] ? COL.blu : COL.aran) : (i < j ? COL.blu : COL.aran);
      else if (ST.modo === "W" && st.W[a * n + b]) col = COL.tenue;
      let op = 1;
      if (ST.fuoco !== null && a !== ST.fuoco && b !== ST.fuoco && a !== b) op = 0.35;
      s += `<rect class="cella" data-a="${a}" data-b="${b}" x="${lw + j * cs}" y="${top + i * cs}" width="${cs}" height="${cs}" fill="${col}" opacity="${op}"/>`;
    }
  }
  // bordo delle celle del ciclo e dell'ultima partita
  archiCiclo.forEach(e => {
    const [a, b] = e.split(",").map(Number);
    s += `<rect x="${lw + pos[b] * cs + 1}" y="${top + pos[a] * cs + 1}" width="${cs - 2}" height="${cs - 2}" fill="none" stroke="${COL.viola}" stroke-width="2.4"/>`;
  });
  if (ultima) {
    const [c, o] = ultima;
    for (const [a, b] of [[c, o], [o, c]])
      s += `<rect x="${lw + pos[b] * cs + 0.5}" y="${top + pos[a] * cs + 0.5}" width="${cs - 1}" height="${cs - 1}" fill="none" stroke="#f2c230" stroke-width="2" stroke-dasharray="3 2"/>`;
  }
  s += `<rect x="${lw}" y="${top}" width="${n * cs}" height="${n * cs}" fill="none" stroke="#c3c2b7" stroke-width=".6"/></svg>`;
  $("matrice").innerHTML = s;
  const altoBasso = ST.ordine === "alfa" ? "rispetto alla classifica finale" : "rispetto all'ordine scelto";
  $("leg-matrice").innerHTML =
    `<span><i style="background:${COL.blu}"></i>vittoria della squadra più in alto</span>` +
    `<span><i style="background:${COL.aran}"></i>vittoria della più in basso (sorpresa, ${altoBasso})</span>` +
    (ST.modo === "W" ? `<span><i style="background:${COL.tenue}"></i>solo pareggi</span>` : "") +
    `<span><i style="background:#fff;border:2px solid ${COL.viola}"></i>ciclo</span>` +
    `<span><i style="background:#fff;border:2px dashed #f2c230"></i>ultima partita</span>`;
  $("matrice").querySelectorAll("rect.cella").forEach(r => {
    r.onmousemove = ev => tooltipCella(ev, +r.dataset.a, +r.dataset.b);
    r.onmouseleave = () => $("tooltip").hidden = true;
  });
  $("matrice").querySelectorAll(".etichetta").forEach(e => e.onclick = () => toggleFuoco(+e.dataset.sq));
}

function tooltipCella(ev, a, b) {
  const tt = $("tooltip");
  if (a === b) { tt.hidden = true; return; }
  const sc = scontri(a, b, ST.t);
  let h = `<b>${esc(nome(a))}</b> contro <b>${esc(nome(b))}</b><br>`;
  h += sc.length ? sc.map(x => `${esc(partitaTxt(x.k))} <span style="color:#888">(g. ${ST.L.partite[x.k][4]})</span>`).join("<br>")
    : `<span style="color:#888">non si sono ancora incontrate</span>`;
  tt.innerHTML = h; tt.hidden = false;
  tt.style.left = Math.min(ev.clientX + 14, innerWidth - 290) + "px"; tt.style.top = (ev.clientY + 14) + "px";
}

// ---------------------------------------------------------------- grafo
function grafo(st, ord, archiCiclo) {
  const n = ST.L.n, W = 560, H = 520, cx = W / 2, cy = H / 2, R = 190;
  const xy = new Array(n);
  ord.forEach((k, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; xy[k] = [cx + R * Math.cos(a), cy + R * Math.sin(a), a]; });
  const posF = new Array(n); ST.L.finale.forEach((k, i) => posF[k] = i);
  const pos = new Array(n); ord.forEach((k, i) => pos[k] = i);
  const rif = ST.ordine === "alfa" ? posF : pos;
  const fz = ST.fuoco;
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs>`;
  for (const [id, c, sz] of [["fb", COL.fbl, 6], ["fa", COL.far, 6], ["fv", COL.viola, 7]])
    s += `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${sz}" markerHeight="${sz}" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`;
  s += `</defs>`;
  const arco = (a, b, curv) => {
    const [x1, y1] = xy[a], [x2, y2] = xy[b];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L, r = 8;
    const sx = x1 + ux * r, sy = y1 + uy * r, ex = x2 - ux * r, ey = y2 - uy * r;
    const mx = (sx + ex) / 2 - uy * curv * L, my = (sy + ey) / 2 + ux * curv * L;
    return `M${sx.toFixed(1)},${sy.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
  };
  // pareggi (solo modo debole): linee senza verso
  if (ST.modo === "W")
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      const solo = (st.W[a * n + b] && !st.S[a * n + b]) || (st.W[b * n + a] && !st.S[b * n + a]);
      if (!solo || (st.S[a * n + b] && st.S[b * n + a])) continue;
      const op = fz !== null && a !== fz && b !== fz ? 0.08 : 0.55;
      s += `<path d="${arco(a, b, 0)}" fill="none" stroke="${COL.fgr}" stroke-width="0.8" stroke-dasharray="3 3" opacity="${op}"/>`;
    }
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (!st.S[a * n + b] || archiCiclo.has(a + "," + b)) continue;
    const giu = rif[a] < rif[b];
    const op = fz !== null && a !== fz && b !== fz ? 0.07 : 0.8;
    s += `<path d="${arco(a, b, 0.06)}" fill="none" stroke="${giu ? COL.fbl : COL.far}" stroke-width="1" opacity="${op}" marker-end="url(#${giu ? "fb" : "fa"})"/>`;
  }
  archiCiclo.forEach(e => {
    const [a, b] = e.split(",").map(Number);
    const stretta = st.S[a * n + b];
    s += `<path d="${arco(a, b, 0.06)}" fill="none" stroke="${COL.viola}" stroke-width="2.6" ${stretta ? "" : 'stroke-dasharray="6 3"'} marker-end="url(#fv)"/>`;
  });
  const nelCiclo = new Set([...archiCiclo].map(e => +e.split(",")[0]));
  for (let k = 0; k < n; k++) {
    const [x, y, a] = xy[k], cos = Math.cos(a);
    const anc = cos > 0.2 ? "start" : cos < -0.2 ? "end" : "middle";
    const lx = x + 14 * Math.cos(a), ly = y + 14 * Math.sin(a) + 4;
    const colN = k === fz ? COL.viola : nelCiclo.has(k) ? COL.viola : COL.blu;
    s += `<g class="nodo${k === fz ? " fuoco" : ""}" data-sq="${k}"><circle cx="${x}" cy="${y}" r="${nelCiclo.has(k) || k === fz ? 6.5 : 5}" fill="${colN}" stroke="#fff" stroke-width="1.2"/>` +
      `<text x="${lx}" y="${ly}" text-anchor="${anc}">${esc(nome(k))}</text></g>`;
  }
  s += `</svg>`;
  $("grafo").innerHTML = s;
  $("grafo").querySelectorAll(".nodo").forEach(g => g.onclick = () => toggleFuoco(+g.dataset.sq));
  $("leg-grafo").innerHTML =
    `<span><i style="background:${COL.fbl}"></i>vince la più in alto</span><span><i style="background:${COL.far}"></i>vince la più in basso</span>` +
    (ST.modo === "W" ? `<span><i style="background:${COL.fgr}"></i>pareggio (freccia nei due versi)</span>` : "") +
    `<span><i style="background:${COL.viola}"></i>ciclo${ST.modo === "W" ? " (tratteggio: pareggio)" : ""}</span>`;
}

function toggleFuoco(k) {
  ST.fuoco = ST.fuoco === k ? null : k;
  disegna();
}

// ---------------------------------------------------------------- numeri
function numeri(st, cl) {
  const L = ST.L, A = ST.A, t = ST.t, n = L.n, M = L.partite.length;
  const forte = ST.modo === "S";
  const archi = forte ? A.archiS[t] : A.archiW[t];
  const c3 = forte ? A.c3S[t] : A.c3W[t], nul = forte ? A.nullS[t] : A.nullW[t];
  const posF = new Array(n); L.finale.forEach((k, i) => posF[k] = i);
  let su = 0, tot = 0;
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (st.S[a * n + b]) { tot++; if (posF[a] > posF[b]) su++; }
  // chi blocca il giro completo
  const imb = [], zero = [];
  for (let k = 0; k < n; k++) {
    if (cl.pg[k] === 0) continue;
    if (forte) { if (cl.p[k] === 0) imb.push(k); if (cl.v[k] === 0) zero.push(k); }
    else { if (cl.p[k] === 0 && cl.x[k] === 0) imb.push(k); if (cl.v[k] === 0 && cl.x[k] === 0) zero.push(k); }
  }
  const mai = [...Array(n).keys()].filter(k => cl.pg[k] === 0);
  const chips = arr => arr.length ? `<div class="chips-sq">${arr.slice(0, 12).map(k => `<span class="chip-sq">${esc(nome(k))}</span>`).join("")}${arr.length > 12 ? "…" : ""}</div>` : "";
  const nomeImb = forte ? "ancora imbattute" : "a punteggio pieno", nomeZero = forte ? "ancora senza vittorie" : "ancora a zero punti";
  $("numeri").innerHTML =
    `<div class="numero"><div class="v">${archi}<small> / ${n * (n - 1)}</small></div><div class="e">frecce ${forte ? "forti" : "deboli"}: matrice piena al ${(100 * archi / (n * (n - 1))).toFixed(0)}%</div></div>` +
    `<div class="numero"><div class="v">${c3}<small> (${nul.toFixed(0)})</small></div><div class="e">3-cicli${forte ? "" : " assurdi"}; fra parentesi se fossero tutte uguali</div></div>` +
    `<div class="numero"><div class="v">${tot ? (100 * su / tot).toFixed(0) : 0}%</div><div class="e">vittorie “all'insù”, contro la classifica finale</div></div>` +
    `<div class="numero"><div class="v">${A.c2[t]}</div><div class="e">coppie che si sono battute a vicenda (A&gt;B e B&gt;A)</div></div>` +
    `<div class="numero largo"><div class="e">Squadre ${nomeImb}: <b>${imb.length}</b> · ${nomeZero}: <b>${zero.length}</b>` +
    (mai.length ? ` · non hanno giocato: ${mai.length}` : "") + `</div>${chips(imb.concat(zero))}` +
    `<div class="e" style="margin-top:4px">Finché ce n'è almeno una, un giro che passa da <i>tutte</i> le squadre è impossibile: ` +
    `${forte ? "a un'imbattuta non arriva nessuna freccia, da una squadra senza vittorie non ne parte nessuna" : "ogni squadra deve avere almeno una freccia uscente (un punto) e una entrante (una non-vittoria)"}.</div></div>`;
}

// ---------------------------------------------------------------- prova
function prova(st, cc) {
  const L = ST.L, n = L.n, forte = ST.modo === "S";
  const tit = { fuoco: `Un ciclo che passa da ${ST.fuoco !== null ? esc(nome(ST.fuoco)) : ""}`, ham: "Il giro completo", primo: "Il primo assurdo" };
  $("titolo-prova").textContent = tit[cc.tipo];
  const b = blocco();
  if (!cc.ciclo) {
    let msg;
    if (cc.tipo === "fuoco") msg = `Per ora nessun ciclo${forte ? "" : " assurdo"} passa da ${esc(nome(ST.fuoco))}. Clicca di nuovo sulla squadra per tornare al ciclo generale.`;
    else if (cc.tipo === "ham") msg = cc.h ? `Il primo giro completo ${forte ? "forte" : "debole"} arriva alla partita ${cc.h.t + 1} (giornata ${Math.ceil((cc.h.t + 1) / b)}): ${esc(partitaTxt(cc.h.t))}.`
      : `In questa stagione un giro ${forte ? "forte" : "debole"} che passa da tutte le squadre non arriva mai.` +
        (forte ? " Basta una squadra che non perde mai (o non vince mai)." : "");
    else msg = cc.p ? `Ancora nessun ciclo${forte ? "" : " con una vittoria dentro"}: per ora le frecce si possono mettere in ordine. Il primo assurdo arriva alla partita ${cc.p.t + 1} (giornata ${L.partite[cc.p.t][4]}).`
      : "Nessun assurdo in tutta la stagione.";
    $("prova").innerHTML = `<p class="vuoto">${msg}</p>`;
    return;
  }
  const cy = cc.ciclo, k = cy.length;
  let righe = "", stretto = false;
  for (let i = 0; i < k; i++) {
    const a = cy[i], c = cy[(i + 1) % k];
    const sc = scontri(a, c, ST.t);
    let x = sc.find(z => z.rel === ">"), rel = ">";
    if (!x) { x = sc.find(z => z.rel === "="); rel = "≥"; } else stretto = true;
    righe += `<li><span><b>${esc(nome(a))}</b><span class="rel">${rel}</span>${esc(nome(c))}</span>` +
      `<span class="part">${x ? esc(partitaTxt(x.k)) + ", g. " + L.partite[x.k][4] : ""}</span></li>`;
  }
  const a0 = esc(nome(cy[0]));
  const lungo = k > 10 ? ` (un giro di ${k} squadre)` : "";
  $("prova").innerHTML = `<ol>${righe}</ol><div class="conclusione">Se “battere” fosse transitivo: <b>${a0} &gt; ${a0}</b>${lungo}. ` +
    `${a0} sarebbe più forte di sé stessa: <b>assurdo</b>.` +
    (forte ? "" : ` <small>(≥: pareggio, “almeno forte quanto”; basta una sola vittoria nel giro)</small>`) + `</div>`;
}

// ---------------------------------------------------------------- grafico nel tempo
function grafico() {
  const L = ST.L, A = ST.A, M = L.partite.length, b = blocco(), forte = ST.modo === "S";
  const ser = forte ? A.c3S : A.c3W, nul = forte ? A.nullS : A.nullW;
  const W = 420, H = 250, ml = 42, mr = 10, mt = 10, mb = 30;
  const gmax = M / b, ymax = Math.max(...nul, ...ser) * 1.05 || 1;
  const X = t => ml + (W - ml - mr) * (t / b) / gmax, Y = v => H - mb - (H - mt - mb) * v / ymax;
  const pass = Math.max(1, Math.floor(M / 200));
  const linea = arr => arr.map((v, t) => (t % pass === 0 || t === M) ? `${X(t).toFixed(1)},${Y(v).toFixed(1)}` : null).filter(Boolean).join(" ");
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
  const passoY = Math.pow(10, Math.floor(Math.log10(ymax))) * (ymax / Math.pow(10, Math.floor(Math.log10(ymax))) > 4 ? 1 : 0.5);
  for (let v = 0; v <= ymax; v += passoY)
    s += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eceae4"/><text x="${ml - 5}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#898781">${Math.round(v)}</text>`;
  for (let g = 0; g <= gmax; g += 5)
    s += `<text x="${X(g * b)}" y="${H - mb + 15}" text-anchor="middle" font-size="11" fill="#898781">${g}</text>`;
  s += `<text x="${(ml + W - mr) / 2}" y="${H - 3}" text-anchor="middle" font-size="11.5" fill="#52514e">giornata</text>`;
  const ev = [[forte ? A.primoS : A.primoW, COL.viola, "primo assurdo"], [ST.ham[ST.modo], COL.verde, "giro completo"]];
  ev.forEach(([e, c, lab], i) => { if (e) s += `<line x1="${X(e.t + 1)}" x2="${X(e.t + 1)}" y1="${mt}" y2="${H - mb}" stroke="${c}" stroke-dasharray="2 3"/><text x="${X(e.t + 1) + 3}" y="${mt + 10 + 13 * i}" font-size="10" fill="${c}">${lab}</text>`; });
  const col = forte ? COL.blu : COL.verde;
  s += `<polyline points="${linea(nul)}" fill="none" stroke="${col}" stroke-width="1.4" stroke-dasharray="5 4" opacity=".8"/>`;
  s += `<polyline points="${linea(ser)}" fill="none" stroke="${col}" stroke-width="2"/>`;
  s += `<line x1="${X(ST.t)}" x2="${X(ST.t)}" y1="${mt}" y2="${H - mb}" stroke="#f2c230" stroke-width="2"/>`;
  s += `<circle cx="${X(ST.t)}" cy="${Y(ser[ST.t])}" r="4" fill="${col}"/>`;
  s += `<line x1="${ml}" x2="${W - mr}" y1="${H - mb}" y2="${H - mb}" stroke="#c3c2b7"/></svg>`;
  $("grafico").innerHTML = s;
}

// ---------------------------------------------------------------- classifica
function classifica(cl, st) {
  const L = ST.L, n = L.n;
  let h = `<table class="cl"><thead><tr><th>#</th><th class="sq">Squadra</th><th>Pt</th><th>G</th><th>V</th><th>N</th><th>P</th><th>DR</th>` +
    `<th title="squadre battute (frecce uscenti)">→</th><th title="squadre da cui ha perso (frecce entranti)">←</th></tr></thead><tbody>`;
  cl.ord.forEach((k, i) => {
    let out = 0, inn = 0;
    for (let j = 0; j < n; j++) { out += st.S[k * n + j]; inn += st.S[j * n + k]; }
    const badge = cl.pg[k] ? (cl.p[k] === 0 ? `<span class="badge imb">imbattuta</span>` : "") + (cl.v[k] === 0 ? `<span class="badge zero">senza vittorie</span>` : "") : "";
    h += `<tr data-sq="${k}" class="${ST.fuoco === k ? "fuoco" : ""}"><td>${i + 1}</td><td class="sq">${esc(nome(k))}${badge}</td><td><b>${cl.pt[k]}</b></td>` +
      `<td>${cl.pg[k]}</td><td>${cl.v[k]}</td><td>${cl.x[k]}</td><td>${cl.p[k]}</td><td>${cl.gd[k] > 0 ? "+" : ""}${cl.gd[k]}</td><td>${out}</td><td>${inn}</td></tr>`;
  });
  $("classifica").innerHTML = h + "</tbody></table>";
  $("classifica").querySelectorAll("tr[data-sq]").forEach(r => r.onclick = () => toggleFuoco(+r.dataset.sq));
}

// ---------------------------------------------------------------- spiegazione
function sblocco(t) {   // che cosa ha reso possibile il giro completo forte alla partita t
  const L = ST.L, [c, o, x, y] = L.partite[t];
  if (x === y) return "un pareggio";
  const v = x > y ? c : o, p = x > y ? o : c;
  let vintoPrima = false, persoPrima = false;
  for (let k = 0; k < t; k++) {
    const [c2, o2, x2, y2] = L.partite[k];
    if ((c2 === v && x2 > y2) || (o2 === v && y2 > x2)) vintoPrima = true;
    if ((c2 === p && x2 < y2) || (o2 === p && y2 < x2)) persoPrima = true;
  }
  if (!persoPrima) return `la prima sconfitta di <b>${esc(nome(p))}</b>`;
  if (!vintoPrima) return `la prima vittoria di <b>${esc(nome(v))}</b>`;
  return `una freccia che chiude il giro (${esc(nome(v))} batte ${esc(nome(p))})`;
}

function spiegazione() {
  const L = ST.L, A = ST.A, b = blocco();
  const gq = t => Math.ceil((t + 1) / b);
  if (ST.scheda === "veri") {
    const [lega, stag] = ST.chiave.split("/");
    const camp = nome(L.finale[0]);
    const hS = ST.ham.S, hW = ST.ham.W;
    let h = `<p><b>${esc(DATI.leghe[lega])} ${stag}</b>, vinta da <b>${esc(camp)}</b>.</p>`;
    h += `<p>Con le sole vittorie (frecce <b>forti</b>) il primo ciclo arriva alla giornata ${gq(A.primoS.t)}, ` +
      `un giro di ${A.primoS.ciclo.length} squadre; il primo triangolo A→B→C→A alla giornata ${gq(A.primo3)}. ` +
      `Contando anche i pareggi (frecce <b>deboli</b>: “A non perde con B”) l'assurdo arriva prima, alla giornata ${gq(A.primoW.t)}.</p>`;
    h += hS ? `<p>Il primo <b>giro completo</b> (un ciclo che passa da tutte le ${L.n} squadre) arriva alla giornata ${gq(hS.t)} con ${esc(partitaTxt(hS.t))}: ${sblocco(hS.t)}.</p>`
      : `<p>Un giro completo forte non arriva mai: c'è una squadra che non ha mai perso (o mai vinto), e a lei non arriva (o da lei non parte) nessuna freccia.</p>`;
    if (hW) h += `<p>Con i pareggi il giro completo arriva già alla giornata ${gq(hW.t)}.</p>`;
    const M = L.partite.length;
    h += `<p>A fine stagione ci sono ${A.c3S[M]} triangoli assurdi forti, contro i ${A.nullS[M].toFixed(0)} attesi se tutte le squadre fossero uguali: ` +
      `più il campionato è squilibrato, meno cicli ci sono.</p>`;
    const c = DATI.stagioni[ST.chiave].cal;
    if (c) h += `<p>Nel modello dei campionati sintetici (regola dell'accordo) questa stagione corrisponde a una disuguaglianza ` +
      `<b>s ≈ ${c.s.toFixed(2)}</b> (tra ${c.s_lo.toFixed(2)} e ${c.s_hi.toFixed(2)}) e a un pareggio nel vettore x ≈ ${c.x.toFixed(2)}: ` +
      `stessa dispersione dei punti (${c.sd.toFixed(2)} a partita) e stessi pareggi (${(100 * c.pareggi).toFixed(0)}%). ` +
      `Puoi generarne una copia nella scheda “Campionato sintetico”, alla voce “Come la stagione”.</p>`;
    $("spiegazione").innerHTML = h;
    return;
  }
  // sintetico
  const v = L.vett, n = L.n, par = L.par, regola = L.regola;
  const ordForza = [...Array(n).keys()];   // indice = forza decrescente
  const posF = new Array(n); L.finale.forEach((k, i) => posF[k] = i);
  const cl = G.classifica(L, L.partite.length);
  const come = $("sint-come").value;
  let h = come ? `<p><b>Copia sintetica di ${esc(DATI.leghe[come.split("/")[0]])} ${come.split("/")[1]}</b>: stesse squadre in numero, ` +
    `disuguaglianza s = ${par.s.toFixed(2)} e pareggio x = ${par.pareggio.toFixed(2)} stimati su quella stagione. Ogni clic su “Nuovo campionato” è un'altra stagione possibile.</p>` : "";
  h += `<p>Ogni squadra ha un vettore (<i>v, n, p</i>) di probabilità di vincere, pareggiare e perdere contro una squadra “media”. ` +
    (regola === "accordo"
      ? `Regola dell'<b>accordo</b>: ciascuna estrae dal proprio vettore il risultato che si aspetta; se i due esiti sono compatibili (V–P, N–N, P–V) è il risultato, altrimenti si ripete. Quindi</p>` +
        `<div class="formula">P(A vince) ∝ v<sub>A</sub>p<sub>B</sub>, &nbsp; P(pari) ∝ n<sub>A</sub>n<sub>B</sub>, &nbsp; P(B vince) ∝ p<sub>A</sub>v<sub>B</sub>.</div>` +
        `<p class="nota">È il modello di Bradley–Terry con forza v/p, più una propensione al pareggio per squadra.</p>`
      : `Regola della <b>media</b>: si lancia una moneta per decidere quale delle due squadre “decide” e si estrae dal suo vettore:</p>` +
        `<div class="formula">P(A vince) = (v<sub>A</sub>+p<sub>B</sub>)/2, &nbsp; P(pari) = (n<sub>A</sub>+n<sub>B</sub>)/2, &nbsp; P(B vince) = (p<sub>A</sub>+v<sub>B</sub>)/2.</div>`);
  h += `<div class="calc"><select id="calc-a">${ordForza.map(k => `<option value="${k}">${esc(nome(k))}</option>`).join("")}</select> contro ` +
    `<select id="calc-b">${ordForza.map(k => `<option value="${k}" ${k === n - 1 ? "selected" : ""}>${esc(nome(k))}</option>`).join("")}</select></div><div id="calc-out"></div>`;
  h += `<table><thead><tr><th>Squadra (dalla più forte)</th><th>u</th><th>v</th><th>n</th><th>p</th><th>Pt</th><th>Pos.</th></tr></thead><tbody>` +
    ordForza.map(k => `<tr><td>${esc(nome(k))}</td><td>${v[k].u.toFixed(2)}</td><td>${v[k].v.toFixed(2)}</td><td>${v[k].x.toFixed(2)}</td><td>${v[k].p.toFixed(2)}</td><td>${cl.pt[k]}</td><td>${posF[k] + 1}</td></tr>`).join("") +
    `</tbody></table>`;
  if (par.s === 0) {
    const P = G.probPartita(v[0], v[1], regola), q = P[0], r = P[1];
    const C3 = n * (n - 1) * (n - 2) / 6;
    h += `<p><b>Squadre tutte uguali.</b> Ogni partita è una moneta equa più il pareggio: q = ${q.toFixed(3)} per parte, r = ${r.toFixed(3)} di pareggio. ` +
      `In media ci sono 2·C(n,3)·q³ = <b>${(2 * C3 * q ** 3).toFixed(0)}</b> triangoli assurdi forti dopo l'andata e 2·C(n,3)·(2q−q²)³ = <b>${(2 * C3 * (2 * q - q * q) ** 3).toFixed(0)}</b> a fine stagione.</p>`;
  }
  $("spiegazione").innerHTML = h;
  const calc = () => {
    const a = +$("calc-a").value, bb = +$("calc-b").value, P = G.probPartita(v[a], v[bb], regola);
    const pc = x => (100 * x).toFixed(0) + "%";
    $("calc-out").innerHTML = `<div class="barra3"><div style="width:${pc(P[0])};background:${COL.blu}">${esc(nome(a))} ${pc(P[0])}</div>` +
      `<div style="width:${pc(P[1])};background:#9aa3b0">pari ${pc(P[1])}</div><div style="width:${pc(P[2])};background:${COL.aran}">${esc(nome(bb))} ${pc(P[2])}</div></div>`;
  };
  $("calc-a").onchange = $("calc-b").onchange = calc; calc();
}

// ====================================================================== tempo
function vaiA(t) { ST.t = Math.max(0, Math.min(ST.L.partite.length, t)); disegna(); }
function passo(dir) {
  const b = blocco();
  if (dir > 0) vaiA((Math.floor(ST.t / b) + 1) * b);
  else vaiA((Math.ceil(ST.t / b) - 1) * b);
}
function ferma() { if (ST.timer) { clearInterval(ST.timer); ST.timer = null; } $("play").textContent = "▶"; $("play").setAttribute("aria-label", "Avvia"); }
function avvia() {
  if (ST.t >= ST.L.partite.length) ST.t = 0;
  const g = $("velocita").value === "g";
  ST.timer = setInterval(() => {
    if (ST.t >= ST.L.partite.length) { ferma(); return; }
    if (g) passo(1); else vaiA(ST.t + 1);
  }, g ? 450 : 90);
  $("play").textContent = "❚❚"; $("play").setAttribute("aria-label", "Pausa");
}

// ====================================================================== avvio
function init() {
  const leghe = Object.keys(DATI.leghe);
  $("lega").innerHTML = leghe.map(l => `<option value="${l}">${DATI.leghe[l]}</option>`).join("");
  const stagioniDi = l => Object.keys(DATI.stagioni).filter(k => k.startsWith(l + "/")).map(k => k.split("/")[1]).sort().reverse();
  const riempiStagioni = (l, sel) => {
    $("stagione").innerHTML = stagioniDi(l).map(s => `<option value="${s}" ${s === sel ? "selected" : ""}>${s}</option>`).join("");
  };
  let iniziale = decodeURIComponent(location.hash.slice(1));
  if (!DATI.stagioni[iniziale]) iniziale = "it/2024-25";
  const [l0, s0] = iniziale.split("/");
  $("lega").value = l0; riempiStagioni(l0, s0);
  $("lega").onchange = () => { riempiStagioni($("lega").value); caricaVera($("lega").value + "/" + $("stagione").value); };
  $("stagione").onchange = () => caricaVera($("lega").value + "/" + $("stagione").value);

  $("tab-veri").onclick = () => scheda("veri");
  $("tab-sint").onclick = () => scheda("sint");
  for (const [id, out, f] of [["sint-n", "n-val", x => x], ["sint-s", "s-val", x => (+x).toFixed(2)], ["sint-d", "d-val", x => (+x).toFixed(2)]])
    $(id).oninput = () => $(out).textContent = f($(id).value);
  $("genera").onclick = caricaSintetica;
  // "come la stagione ...": n, s e pareggio stimati su una stagione vera (exp2_calibrazione.py)
  const chiavi = Object.keys(DATI.stagioni).sort((a, b) => leghe.indexOf(a.split("/")[0]) - leghe.indexOf(b.split("/")[0]) ||
    b.localeCompare(a));
  $("sint-come").innerHTML = `<option value="">valori a mano</option>` + chiavi.map(k => {
    const [l, s] = k.split("/"), c = DATI.stagioni[k].cal;
    return `<option value="${k}">${DATI.leghe[l]} ${s} (s = ${c.s.toFixed(2)})</option>`;
  }).join("");
  $("sint-come").onchange = () => {
    const k = $("sint-come").value; if (!k) return;
    const st = DATI.stagioni[k], c = st.cal;
    $("sint-n").value = st.squadre.length; $("sint-s").value = c.s; $("sint-d").value = c.x;
    ["sint-n", "sint-s", "sint-d"].forEach(id => $(id).oninput());
    caricaSintetica();
  };
  ["sint-n", "sint-s", "sint-d"].forEach(id => $(id).addEventListener("change", () => $("sint-come").value = ""));

  document.querySelectorAll("input[name=modo]").forEach(r => r.onchange = () => { ST.modo = r.value; disegna(); });
  document.querySelectorAll("input[name=ciclo]").forEach(r => r.onchange = () => { ST.ciclo = r.value; ST.fuoco = null; disegna(); });
  $("ordine").onchange = () => { ST.ordine = $("ordine").value; disegna(); };
  $("t").oninput = () => { ferma(); vaiA(+$("t").value); };
  $("avanti").onclick = () => { ferma(); passo(1); };
  $("indietro").onclick = () => { ferma(); passo(-1); };
  $("play").onclick = () => ST.timer ? ferma() : avvia();
  document.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT" && e.target.type !== "range" || e.target.tagName === "SELECT") return;
    if (e.key === "ArrowRight") { ferma(); vaiA(ST.t + 1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { ferma(); vaiA(ST.t - 1); e.preventDefault(); }
    if (e.key === " ") { ST.timer ? ferma() : avvia(); e.preventDefault(); }
  });
  caricaVera(iniziale);
}

function scheda(s) {
  ST.scheda = s;
  $("tab-veri").classList.toggle("attiva", s === "veri"); $("tab-sint").classList.toggle("attiva", s === "sint");
  $("tab-veri").setAttribute("aria-selected", s === "veri"); $("tab-sint").setAttribute("aria-selected", s === "sint");
  $("ctrl-veri").hidden = s !== "veri"; $("ctrl-sint").hidden = s !== "sint";
  if (s === "veri") caricaVera($("lega").value + "/" + $("stagione").value);
  else caricaSintetica();
}

init();
