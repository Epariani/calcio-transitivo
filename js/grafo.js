/* Calcio e Transitività · logica (stesse definizioni di codice/grafo.py e codice/hamilton.py)
 *
 * Una stagione L = { nome, n, squadre, partite: [[casa, ospite, gc, go, giornata, giorno]],
 *                    finale: ordine finale, inizio: data o null, ham: {S:{t,ciclo}, W:{...}} }
 * Dopo le prime t partite:
 *   S[i][j] = 1  se i ha battuto j almeno una volta            (frecce strette, grafo forte)
 *   W[i][j] = 1  se i ha battuto o pareggiato con j almeno una volta   (grafo debole)
 * Assurdo forte: un ciclo in S. Assurdo debole: un ciclo in W con almeno una freccia stretta.
 */
"use strict";

const G = (() => {
  // ------------------------------------------------------------------ stato al tempo t
  function stato(L, t) {
    const n = L.n, S = new Uint8Array(n * n), W = new Uint8Array(n * n);
    const V = new Uint16Array(n * n), N = new Uint16Array(n * n);   // vittorie e pareggi per coppia
    for (let k = 0; k < t; k++) {
      const [c, o, x, y] = L.partite[k];
      if (x > y) { S[c * n + o] = W[c * n + o] = 1; V[c * n + o]++; }
      else if (x < y) { S[o * n + c] = W[o * n + c] = 1; V[o * n + c]++; }
      else { W[c * n + o] = W[o * n + c] = 1; N[c * n + o]++; N[o * n + c]++; }
    }
    return { S, W, V, N, n, t };
  }

  function cicli3(A, n) {   // 3-cicli orientati = traccia(A^3)/3
    let tr = 0;
    const B = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if (A[i * n + k])
      for (let j = 0; j < n; j++) B[i * n + j] += A[k * n + j];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (A[j * n + i]) tr += B[i * n + j];
    return Math.round(tr / 3);
  }
  function traccia3(P, n) {
    const B = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
      const p = P[i * n + k]; if (!p) continue;
      for (let j = 0; j < n; j++) B[i * n + j] += p * P[k * n + j];
    }
    let tr = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) tr += B[i * n + j] * P[j * n + i];
    return tr / 3;
  }
  function cicli3Assurdi(S, W, n) {
    const L = new Uint8Array(n * n);
    for (let k = 0; k < n * n; k++) L[k] = W[k] && !S[k] ? 1 : 0;
    return cicli3(W, n) - cicli3(L, n);
  }

  // ------------------------------------------------------------------ cammini e cicli
  function cammino(A, n, a, b) {   // cammino piu' corto a -> b (lista di vertici) o null
    const prec = new Int16Array(n).fill(-2); prec[a] = -1;
    const coda = [a];
    for (let h = 0; h < coda.length; h++) {
      const u = coda[h];
      if (u === b) { const out = [b]; while (prec[out[out.length - 1]] >= 0) out.push(prec[out[out.length - 1]]); return out.reverse(); }
      for (let v = 0; v < n; v++) if (A[u * n + v] && prec[v] === -2) { prec[v] = u; coda.push(v); }
    }
    return null;
  }

  /** ciclo assurdo piu' corto (vertici; il primo arco e' stretto) o null */
  function cicloAssurdo(S, W, n) {
    let best = null;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (S[a * n + b]) {
      if (best && best.length <= 2) return best;
      const p = cammino(W, n, b, a);
      if (p && (!best || p.length < best.length)) best = [a].concat(p.slice(0, -1));
    }
    return best;
  }

  /** ciclo assurdo piu' corto che passa per x (cammino chiuso con almeno una freccia stretta) */
  function cicloPer(S, W, n, x) {
    const id = (v, f) => v * 2 + f;
    const prec = new Int32Array(2 * n).fill(-2);
    const coda = [id(x, 0)]; prec[id(x, 0)] = -1;
    for (let h = 0; h < coda.length; h++) {
      const s = coda[h], u = s >> 1, f = s & 1;
      for (let v = 0; v < n; v++) {
        if (!W[u * n + v]) continue;
        const g = f | S[u * n + v];
        if (v === x) {
          if (g) { const out = [u]; let k = s; while (prec[k] >= 0) { k = prec[k]; out.push(k >> 1); } return out.reverse(); }
          continue;
        }
        const t = id(v, g);
        if (prec[t] === -2) { prec[t] = s; coda.push(t); }
      }
    }
    return null;
  }

  // ------------------------------------------------------------------ ciclo hamiltoniano
  /** Programmazione dinamica sui sottoinsiemi che contengono la squadra 0.
   *  debole=false: ciclo in S;  debole=true: ciclo in W con almeno una freccia stretta. */
  function hamilton(S, W, n, debole, ricostruisci = true) {
    if (!debole) W = S;
    const outS = new Int32Array(n), outW = new Int32Array(n), inW = new Int32Array(n);
    let qualcheS = false;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (S[i * n + j]) { outS[i] |= 1 << j; qualcheS = true; }
      if (W[i * n + j]) { outW[i] |= 1 << j; inW[j] |= 1 << i; }
    }
    for (let i = 0; i < n; i++) if (!outW[i] || !inW[i]) return null;
    if (!qualcheS) return null;
    const full = (1 << n) - 1, tot = 1 << n;
    const f0 = new Int32Array(tot), fS = new Int32Array(tot);
    f0[1] = 1;
    for (let m = 1; m < tot; m += 2) {
      const a0 = f0[m], aS = fS[m];
      if (!(a0 | aS)) continue;
      let n0 = 0, nS = 0;
      for (let v = 0; v < n; v++) {
        const b = 1 << v;
        if (debole) {
          if (a0 & b) { n0 |= outW[v] & ~outS[v]; nS |= outS[v]; }
          if (aS & b) nS |= outW[v];
        } else if ((a0 | aS) & b) nS |= outS[v];
      }
      n0 &= ~m; nS &= ~m;
      while (n0) { const b = n0 & -n0; f0[m | b] |= b; n0 ^= b; }
      while (nS) { const b = nS & -nS; fS[m | b] |= b; nS ^= b; }
    }
    let chiudi = null;
    for (let v = 1; v < n && !chiudi; v++) {
      const b = 1 << v;
      if ((fS[full] & b) && W[v * n]) chiudi = [v, 1];
      else if (debole && (f0[full] & b) && S[v * n]) chiudi = [v, 0];
    }
    if (!chiudi) return null;
    if (!ricostruisci) return true;
    let [v, flag] = chiudi, mask = full;
    const giro = [v];
    while (mask !== 1) {
      const prec = mask & ~(1 << v);
      let ok = false;
      for (let u = 0; u < n && !ok; u++) {
        if (!((prec >> u) & 1)) continue;
        if (u === 0 && prec !== 1) continue;
        const b = 1 << u;
        let fn = -1;
        if (!debole) { if (S[u * n + v] && ((f0[prec] | fS[prec]) & b)) fn = (fS[prec] & b) ? 1 : 0; }
        else if (flag === 1) {
          if ((fS[prec] & b) && W[u * n + v]) fn = 1;
          else if ((f0[prec] & b) && S[u * n + v]) fn = 0;
        } else if ((f0[prec] & b) && W[u * n + v] && !S[u * n + v]) fn = 0;
        if (fn >= 0) { v = u; flag = fn; mask = prec; giro.push(u); ok = true; }
      }
      if (!ok) return null;
    }
    return giro.reverse();
  }

  function tempoGradoMinimo(L, debole) {
    const n = L.n, esce = new Uint8Array(n), entra = new Uint8Array(n);
    let ne = 0, ni = 0;
    const segna = (arr, k) => { if (!arr[k]) { arr[k] = 1; if (arr === esce) ne++; else ni++; } };
    for (let t = 0; t < L.partite.length; t++) {
      const [c, o, x, y] = L.partite[t];
      if (x > y) { segna(esce, c); segna(entra, o); }
      else if (x < y) { segna(esce, o); segna(entra, c); }
      else if (debole) { segna(esce, c); segna(esce, o); segna(entra, c); segna(entra, o); }
      if (ne === n && ni === n) return t;
    }
    return null;
  }

  /** primo ciclo hamiltoniano: {t (indice della partita), ciclo} o null */
  function primoHamilton(L, debole) {
    const t0 = tempoGradoMinimo(L, debole);
    if (t0 === null) return null;
    const M = L.partite.length;
    const esiste = t => { const s = stato(L, t + 1); return hamilton(s.S, s.W, L.n, debole, false) !== null; };
    let lo;
    if (esiste(t0)) lo = t0;
    else {
      if (!esiste(M - 1)) return null;
      let a = t0 + 1, b = M - 1;
      while (a < b) { const m = (a + b) >> 1; if (esiste(m)) b = m; else a = m + 1; }
      lo = a;
    }
    const s = stato(L, lo + 1);
    return { t: lo, ciclo: hamilton(s.S, s.W, L.n, debole, true) };
  }

  // ------------------------------------------------------------------ analisi completa
  function classifica(L, t) {
    const n = L.n, pt = new Array(n).fill(0), gd = new Array(n).fill(0), gf = new Array(n).fill(0);
    const pg = new Array(n).fill(0), v = new Array(n).fill(0), x = new Array(n).fill(0), p = new Array(n).fill(0);
    for (let k = 0; k < t; k++) {
      const [c, o, a, b] = L.partite[k];
      pg[c]++; pg[o]++; gf[c] += a; gf[o] += b; gd[c] += a - b; gd[o] += b - a;
      if (a > b) { pt[c] += 3; v[c]++; p[o]++; } else if (a < b) { pt[o] += 3; v[o]++; p[c]++; }
      else { pt[c]++; pt[o]++; x[c]++; x[o]++; }
    }
    const ord = [...Array(n).keys()].sort((i, j) => pt[j] - pt[i] || gd[j] - gd[i] || gf[j] - gf[i] ||
      L.squadre[i].localeCompare(L.squadre[j]));
    return { ord, pt, gd, gf, pg, v, x, p };
  }

  function analizza(L) {
    const n = L.n, M = L.partite.length;
    let h = 0, d = 0;
    for (const [, , x, y] of L.partite) { if (x > y) h++; else if (x === y) d++; }
    h /= M; d /= M; const a = 1 - h - d;
    const S = new Uint8Array(n * n), W = new Uint8Array(n * n);
    const nonvinto = new Float64Array(n * n).fill(1), nonvp = new Float64Array(n * n).fill(1);
    const pS = new Float64Array(n * n), pW = new Float64Array(n * n), pL = new Float64Array(n * n);
    const r = { c3S: [0], c3W: [0], nullS: [0], nullW: [0], archiS: [0], archiW: [0], c2: [0],
                primoS: null, primoW: null, primo3: null, h, d, a };
    let archiS = 0, archiW = 0, c2 = 0;
    for (let t = 0; t < M; t++) {
      const [c, o, x, y] = L.partite[t];
      const aggiungi = (A, i, j) => { if (!A[i * n + j]) { A[i * n + j] = 1; return 1; } return 0; };
      if (x > y) { archiS += aggiungi(S, c, o); archiW += aggiungi(W, c, o); if (S[o * n + c] && V2(S, n, c, o, t, L)) c2++; }
      else if (x < y) { archiS += aggiungi(S, o, c); archiW += aggiungi(W, o, c); if (S[c * n + o] && V2(S, n, o, c, t, L)) c2++; }
      else { archiW += aggiungi(W, c, o) + aggiungi(W, o, c); }
      nonvinto[c * n + o] *= 1 - h; nonvinto[o * n + c] *= 1 - a;
      nonvp[c * n + o] *= 1 - h - d; nonvp[o * n + c] *= 1 - a - d;
      for (const k of [c * n + o, o * n + c]) {
        pS[k] = 1 - nonvinto[k]; pW[k] = 1 - nonvp[k]; pL[k] = nonvinto[k] - nonvp[k];
      }
      r.c3S.push(cicli3(S, n)); r.c3W.push(cicli3Assurdi(S, W, n));
      r.nullS.push(traccia3(pS, n)); r.nullW.push(traccia3(pW, n) - traccia3(pL, n));
      r.archiS.push(archiS); r.archiW.push(archiW); r.c2.push(c2);
      if (r.primo3 === null && r.c3S[t + 1] > 0) r.primo3 = t;
      if (r.primoS === null) { const cy = cicloAssurdo(S, S, n); if (cy) r.primoS = { t, ciclo: cy }; }
      if (r.primoW === null) { const cy = cicloAssurdo(S, W, n); if (cy) r.primoW = { t, ciclo: cy }; }
    }
    return r;
  }
  // il 2-ciclo forte (i ha battuto j e j ha battuto i) appena nato?
  function V2(S, n, vinc, perd, t, L) {
    // e' nuovo se prima di questa partita vinc non aveva mai battuto perd
    for (let k = 0; k < t; k++) {
      const [c, o, x, y] = L.partite[k];
      if ((c === vinc && o === perd && x > y) || (o === vinc && c === perd && y > x)) return false;
    }
    return true;
  }

  // ------------------------------------------------------------------ campionati sintetici
  function rng32(seme) {   // mulberry32
    let a = seme >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function vettori(n, s, pareggio) {
    return [...Array(n).keys()].map(k => {
      const u = 0.5 + s / 2 - s * k / Math.max(n - 1, 1);
      return { u, v: (1 - pareggio) * u, x: pareggio, p: (1 - pareggio) * (1 - u) };
    });
  }
  function probPartita(A, B, regola) {
    if (regola === "accordo") {
      const a = A.v * B.p, b = A.x * B.x, c = A.p * B.v, z = a + b + c;
      return z > 0 ? [a / z, b / z, c / z] : [1 / 3, 1 / 3, 1 / 3];
    }
    return [(A.v + B.p) / 2, (A.x + B.x) / 2, (A.p + B.v) / 2];
  }
  function calendario(n, rand) {
    const sq = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [sq[i], sq[j]] = [sq[j], sq[i]]; }
    const fissa = sq[0]; let giro = sq.slice(1);
    const andata = [];
    for (let g = 0; g < n - 1; g++) {
      const cerchio = [fissa].concat(giro);
      const cp = [];
      for (let k = 0; k < n / 2; k++) {
        const a = cerchio[k], b = cerchio[n - 1 - k];
        cp.push((g + k) % 2 === 0 ? [a, b] : [b, a]);
      }
      andata.push(cp);
      giro = giro.slice(-1).concat(giro.slice(0, -1));
    }
    return andata.concat(andata.map(g => g.map(([a, b]) => [b, a])));
  }
  const MATEMATICI = ["Algebristi", "Analisti", "Analisti numerici", "Attuari", "Calcolisti", "Categoristi",
    "Combinatoristi", "Crittografi", "Fisici matematici", "Geometri", "Geometri algebrici", "Insiemisti",
    "Logici", "Modellisti", "Ottimizzatori", "Probabilisti", "Statistici", "Topologi", "Teorici dei giochi",
    "Teorici dei grafi", "Teorici dei numeri", "Informatici teorici"];

  function generaSintetico({ n, s, pareggio, regola, seme }) {
    const rand = rng32(seme);
    const vett = vettori(n, s, pareggio);
    // nomi assegnati a caso alle forze (l'ordine alfabetico non tradisce la forza)
    const perm = [...Array(MATEMATICI.length).keys()];
    for (let i = perm.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
    const nomi = perm.slice(0, n).map(k => MATEMATICI[k]);
    const cal = calendario(n, rand);
    const gol = esito => {   // un punteggio plausibile, solo per la tabella
      const r = rand();
      if (esito === 1) { const g = r < 0.3 ? 0 : r < 0.75 ? 1 : r < 0.95 ? 2 : 3; return [g, g]; }
      const w = 1 + (r < 0.45 ? 0 : r < 0.8 ? 1 : r < 0.95 ? 2 : 3);
      const l = Math.floor(rand() * w);
      return esito === 0 ? [w, l] : [l, w];
    };
    const partite = [];
    cal.forEach((g, gi) => g.forEach(([c, o]) => {
      const P = probPartita(vett[c], vett[o], regola), r = rand();
      const e = r < P[0] ? 0 : r < P[0] + P[1] ? 1 : 2;
      const [x, y] = gol(e);
      partite.push([c, o, x, y, gi + 1, 7 * gi]);
    }));
    const L = { nome: "sintetico", n, squadre: nomi, partite, inizio: null, vett, regola };
    L.finale = classifica(L, partite.length).ord;
    return L;
  }

  return { stato, cicli3, cicli3Assurdi, cicloAssurdo, cicloPer, hamilton, primoHamilton,
           tempoGradoMinimo, classifica, analizza, generaSintetico, probPartita, vettori, rng32 };
})();

if (typeof module !== "undefined") module.exports = G;
