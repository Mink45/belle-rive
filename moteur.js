// Règles du jeu, sans affichage. Tout l'état tient dans S (JSON) ; le reste est recalculé.
(function (R) {
'use strict';
const { JOUR, MOIS, LARG: W, PROF: H, AILES, ENTREE, ZE, ROLES, SPECS, TRAITS, PIECES, PNIV, EQUIP, OBJETS, MALADIES, RECHERCHES, NIVEAUX, PLANS: PB, AMPLEURS, EVENEMENTS, PRENOMS, NOMS, MODES } = D;
const N = W * H, id = (x, z) => z * W + x, cx = c => c % W, cz = c => (c / W) | 0;
const alea = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pris = a => a[Math.floor(Math.random() * a.length)];
const borne = (v, a, b) => v < a ? a : v > b ? b : v;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
const GAMME = [1, 1, 1.7, 2.8]; // le matériel de pointe se paie : prix multiplié selon le niveau demandé
const RIEN = {}, SEUIL = 80, PROCHE = 5; // certitude pour traiter ; distance à laquelle on peut appeler un patient qui marche encore

function creer(mode = 'normal', nom = 'Hôpital Belle-Rive') {
  const S = { v: 1, nom, mode, t: 0, cash: MODES[mode].cash, rep: 200, niv: 1, ailes: [1], pieces: [], objets: [], staff: [], pat: [], cand: [], uid: 1,
    rech: { faits: [], cours: null, av: {} }, prix: 1, ferme: false, pret: 0, vagues: [], sale: {}, plan: null, att: null, manque: {}, transf: {},
    st: { gueris: 0, morts: 0, partis: 0, echecs: 0, transf: 0, urgOk: 0, plansOk: 0, plansKo: 0, nes: 0, actes: {}, mal: {}, attente: 60, sat: [] },
    fin: { cours: neuf(), hist: [] }, proch: { arr: 1, amb: 60, ev: 150, plan: 420, cand: MOIS }, rouge: 0, vus: {}, tuto: 0, fini: false };
  return S;
}
const PANNE = .09; // risque de panne soudaine par acte, pour une machine complètement usée
function neuf() { return { r: {}, d: {} }; }

class Jeu {
  constructor(S) {
    this.S = S; this.ec = {}; this.lay = new Map(); this.id = new Map(); this.sieges = []; this.pris = new Map();
    this.piece = new Uint16Array(N); this.own = new Uint8Array(N); this.plein = new Uint8Array(N); this.porteDe = new Map(); this.voisins = new Uint8Array(N); this.conf = new Float32Array(N); this.prop = new Uint8Array(N);
    this._g = new Float32Array(N); this._de = new Int32Array(N); this._vu = new Uint32Array(N); this._tour = 0; this.tAff = 0; this.version = 0;
    for (const a of [...S.pieces, ...S.objets, ...S.staff, ...S.pat]) this.id.set(a.id, a);
    this.refaire(true); for (const p of S.pat) if (p.sg) this.pris.set(p.sg[0] + ':' + p.sg[1], p.id); if (!S.cand.length) this.candidats(); this.initEquip(); this.initFlux(); this.initParc(); this.initLab(); if (this.initSmur) this.initSmur(); if (this.initCrit) this.initCrit(); if (this.initScen) this.initScen();
  }
  on(e, f) { (this.ec[e] ||= []).push(f); return this; }
  emet(e, ...a) { for (const f of this.ec[e] || []) f(...a); }
  log(type, txt, o) { this.emet('alerte', { type, txt, x: o && o.x, z: o && o.z, id: o && o.id }); }
  nid() { return this.S.uid++; }

  // --- Terrain -------------------------------------------------------------
  refaire(debut) {
    const S = this.S, { piece, own, plein } = this; piece.fill(0); own.fill(0); plein.fill(0); this.porteDe.clear(); this.conf.fill(0); this.prop.fill(0); this.version++;
    for (const n of S.ailes) { const a = AILES[n - 1]; for (let z = a.z; z < a.z + a.d; z++) for (let x = a.x; x < a.x + a.w; x++) own[id(x, z)] = n; }
    for (const p of S.pieces) {
      const L = R.PLANS.poser(p.t, p.x, p.z, p.w, p.d, p.r, p.pt); this.lay.set(p.id, L);
      for (let z = p.z; z < p.z + p.d; z++) for (let x = p.x; x < p.x + p.w; x++) piece[id(x, z)] = p.id;
      for (const c of L.plein) plein[id(c[0], c[1])] = 1;
      if (!PIECES[p.t].ouvert) this.porteDe.set(id(...L.dedans), id(...L.dehors));
      while (p.po.length < L.postes.length) p.po.push(0);
    }
    this.sieges = [];
    for (const o of S.objets) {
      const T = OBJETS[o.t], [w, d] = this.tailleObj(o.t, o.r);
      for (let z = o.z; z < o.z + d; z++) for (let x = o.x; x < o.x + w; x++) { plein[id(x, z)] = 1; if (T.places) this.sieges.push({ o: o.id, c: id(x, z), x: x + .5, z: z + .5, a: o.r * Math.PI / 2 }); }
      const mx = o.x + w / 2, mz = o.z + d / 2, ray = T.conf > 5 ? 6 : 4.5;
      for (let z = Math.max(0, o.z - 6); z < Math.min(H, o.z + 7); z++) for (let x = Math.max(0, o.x - 6); x < Math.min(W, o.x + 7); x++) { const q = Math.hypot(x + .5 - mx, z + .5 - mz); if (q < ray) { this.conf[id(x, z)] += T.conf * (1 - q / ray); if (T.prop) this.prop[id(x, z)] = 1; } }
    }
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      let m = 0; const c = id(x, z);
      for (let k = 0; k < 4; k++) { const a = x + DX[k], b = z + DZ[k]; if (a >= 0 && b >= 0 && a < W && b < H && this.passe(c, id(a, b))) m |= 1 << k; }
      this.voisins[c] = m;
    }
    for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { // diagonales libres
      const c = id(x, z); let m = this.voisins[c] & 15;
      for (let k = 4; k < 8; k++) { const a = DX[k] > 0 ? 0 : 1, b = DZ[k] > 0 ? 2 : 3, ca = c + DX[k], cb = c + DZ[k] * W, e = c + DX[k] + DZ[k] * W; if (m & (1 << a) && m & (1 << b) && !plein[ca] && !plein[cb] && this.voisins[ca] & (1 << b) && this.voisins[cb] & (1 << a) && !plein[e]) m |= 1 << k; }
      this.voisins[c] = m;
    }
    for (const c in S.sale) if (piece[c] || plein[c] || !own[c]) delete S.sale[c];
    if (!debut) for (const a of [...S.pat, ...S.staff]) if (a.ch && a.ch.length) { const b = a.ch[a.ch.length - 1]; a.ch = this.chemin(this.caseDe(a), b) || []; if (!a.ch.length) this.perdu(a); }
    if (!debut) this.emet('plan');
  }
  passe(a, b) {
    const { own, piece } = this, za = cz(a), zb = cz(b);
    if (!own[a] && !own[b] && this.S.smur && ((za > 37 && cx(a) > 6 && cx(a) < 19) || (zb > 37 && cx(b) > 6 && cx(b) < 19))) return false; // le garage du SMUR
    if (!own[a] && !own[b]) return za > ZE && zb > ZE && za < H - 3 && zb < H - 3;
    if (!own[a] !== !own[b]) { const x = cx(a); return cx(b) === x && ENTREE.includes(x) && Math.min(za, zb) === ZE; }
    const pa = piece[a], pb = piece[b]; if (pa === pb) return true;
    const mur = p => p && !PIECES[this.id.get(p).t].ouvert;
    if (!mur(pa) && !mur(pb)) return true;
    return this.porteDe.get(a) === b || this.porteDe.get(b) === a;
  }
  chemin(a, b, plein = this.plein, vois = this.voisins) { // A*
    if (a === b) return []; const g = this._g, de = this._de, vu = this._vu, T = ++this._tour, bx = cx(b), bz = cz(b), tas = [[0, a]]; g[a] = 0; vu[a] = T; de[a] = -1;
    const clos = this._clos ||= new Uint32Array(N);
    while (tas.length) {
      const h = tas[0], f = tas.pop(); if (tas.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= tas.length) break; if (k + 1 < tas.length && tas[k + 1][0] < tas[k][0]) k++; if (tas[k][0] >= f[0]) break; tas[i] = tas[k]; i = k; } tas[i] = f; }
      const c = h[1]; if (clos[c] === T) continue; clos[c] = T;
      if (c === b) { const p = []; for (let e = b; e !== a; e = de[e]) p.push(e); return p.reverse(); }
      const m = vois[c];
      for (let k = 0; k < 8; k++) if (m & (1 << k)) {
        const e = c + DX[k] + DZ[k] * W; if (plein[e] && e !== b) continue;
        const q = g[c] + (k < 4 ? 1 : 1.414); if (vu[e] === T && q >= g[e]) continue; vu[e] = T; g[e] = q; de[e] = c;
        const dx = Math.abs(cx(e) - bx), dz = Math.abs(cz(e) - bz), n = [q + Math.max(dx, dz) + .414 * Math.min(dx, dz), e];
        let i = tas.length; tas.push(n); while (i) { const p = (i - 1) >> 1; if (tas[p][0] <= n[0]) break; tas[i] = tas[p]; i = p; } tas[i] = n;
      }
    }
    return null;
  }
  caseDe(a) { return id(borne(Math.floor(a.x), 0, W - 1), borne(Math.floor(a.z), 0, H - 1)); }
  aller(a, c) { a.pose = null; a.ch = this.chemin(this.caseDe(a), c) || []; a.but = c; return a.ch.length || this.caseDe(a) === c; }
  perdu(a) { if (a.role) this.liberer(a); else if (a.e === 'entre' || a.e === 'soin') this.quitterPoste(a); }
  tailleObj(t, r) { const T = OBJETS[t]; return r % 2 ? [T.d, T.w] : [T.w, T.d]; }

  // --- Construction ---------------------------------------------------------
  debloque(t) { const P = PIECES[t]; return P.rech ? this.S.rech.faits.includes(P.rech) : this.S.niv >= P.niv; }
  taille(t, w, d, r) { const P = PIECES[t], lw = r % 2 ? d : w, ld = r % 2 ? w : d; return lw >= P.min[0] && ld >= P.min[1] && lw <= P.max[0] && ld <= P.max[1]; }
  cout(t, w, d) { const P = PIECES[t]; return Math.round((P.prix + (w * d - P.min[0] * P.min[1]) * (180 + P.prix * .035)) / 50) * 50; }
  coutPiece(p) { return this.cout(p.t, p.w, p.d); }
  // Accès à préserver : devant chaque porte, chaque guichet, et l'entrée principale.
  acces(sauf) { const r = [[ENTREE[0], ZE], [ENTREE[1], ZE]]; for (const p of this.S.pieces) if (p.id !== sauf) { const L = this.lay.get(p.id); if (PIECES[p.t].ouvert) { for (const q of L.postes) r.push(q.c); } else r.push(L.dehors); } return r; }
  verifier(neuve, sauf) { // tout reste-t-il accessible ?
    const S = this.S, sv = [S.pieces, S.objets], G2 = Object.create(this); G2.S = Object.assign({}, S, { pieces: S.pieces.filter(p => p.id !== sauf), objets: S.objets.filter(o => o.id !== sauf) });
    if (neuve.obj) G2.S.objets = [...G2.S.objets, neuve.obj]; else G2.S.pieces = [...G2.S.pieces, neuve.p];
    Object.assign(G2, { lay: new Map(this.lay), id: new Map(this.id), sieges: [], piece: new Uint16Array(N), own: new Uint8Array(N), plein: new Uint8Array(N), porteDe: new Map(), voisins: new Uint8Array(N), conf: new Float32Array(N), prop: new Uint8Array(N) });
    if (neuve.p) G2.id.set(neuve.p.id, neuve.p); G2.S.sale = {}; G2.refaire(true);
    const vu = new Uint8Array(N), q = [id(ENTREE[0], ZE)]; vu[q[0]] = 1; if (G2.plein[q[0]]) return false;
    while (q.length) { const c = q.pop(); for (let k = 0; k < 4; k++) if (G2.voisins[c] & (1 << k)) { const e = c + DX[k] + DZ[k] * W; if (!vu[e] && !G2.plein[e]) { vu[e] = 1; q.push(e); } } }
    for (const p of G2.S.pieces) { const L = G2.lay.get(p.id); for (const s of [...L.postes, ...L.staff.flat()]) if (!vu[id(...s.c)]) return false; if (!PIECES[p.t].ouvert && !vu[id(...L.dehors)]) return false; }
    return true;
  }
  testPiece(t, x, z, w, d, r, sauf, pt = this.id.get(sauf)?.pt) {
    if (!this.taille(t, w, d, r)) return { err: 'Taille impossible' };
    const acc = new Set(this.acces(sauf).map(c => id(...c)));
    for (let b = z; b < z + d; b++) for (let a = x; a < x + w; a++) {
      const c = a >= 0 && b >= 0 && a < W && b < H ? id(a, b) : -1;
      if (c < 0 || !this.own[c]) return { err: 'Hors du bâtiment' };
      if (this.piece[c] && this.piece[c] !== sauf) return { err: 'Emplacement occupé' };
      if (this.S.objets.some(o => { const [ow, od] = this.tailleObj(o.t, o.r); return a >= o.x && b >= o.z && a < o.x + ow && b < o.z + od; })) return { err: 'Du mobilier gêne' };
      if (acc.has(c)) return { err: 'Bloque une porte ou l’entrée' };
    }
    const L = R.PLANS.poser(t, x, z, w, d, r, pt);
    for (const s of PIECES[t].ouvert ? L.postes.map(p => p.c) : [L.dehors]) { const c = s[0] >= 0 && s[1] >= 0 && s[0] < W && s[1] < H ? id(...s) : -1; if (c < 0 || !this.own[c]) return { err: PIECES[t].ouvert ? 'Un guichet donne dehors' : 'La porte donne dehors', porte: 1 }; if ((this.piece[c] && this.piece[c] !== sauf) || (this.plein[c] && this.piece[c] !== sauf)) return { err: PIECES[t].ouvert ? 'Il faut une case libre devant chaque guichet' : 'La porte est bouchée', porte: 1 }; }
    if (!this.verifier({ p: { id: sauf || 65000, t, x, z, w, d, r, pt, po: [], q: [] } }, sauf)) return { err: 'Couperait un passage', porte: 1 };
    return { ok: 1, pt: L.pt };
  }
  // Portes qui donnent sur un endroit libre du bâtiment (sans vérifier encore que tout reste accessible).
  portesLibres(t, x, z, w, d, r, sauf) {
    return R.PLANS.portes(t, x, z, w, d, r).filter(p => { const [a, b] = p.dehors, c = a >= 0 && b >= 0 && a < W && b < H ? id(a, b) : -1; return c >= 0 && this.own[c] && (!this.piece[c] || this.piece[c] === sauf) && (!this.plein[c] || this.piece[c] === sauf); });
  }
  // La porte voulue si elle convient, sinon la plus proche qui convient.
  testPorte(t, x, z, w, d, r, sauf, pt) {
    const q = this.testPiece(t, x, z, w, d, r, sauf, pt); if (q.ok || !q.porte || PIECES[t].ouvert) return q;
    const L = R.PLANS.poser(t, x, z, w, d, r, pt), vx = (L.dedans[0] + L.dehors[0] + 1) / 2, vz = (L.dedans[1] + L.dehors[1] + 1) / 2, l = this.portesLibres(t, x, z, w, d, r, sauf).filter(p => p.pt !== L.pt).sort((a, b) => Math.hypot(a.x - vx, a.z - vz) - Math.hypot(b.x - vx, b.z - vz));
    if (!l.length) return { err: 'Aucun mur libre pour la porte' };
    for (const p of l) { const e = this.testPiece(t, x, z, w, d, r, sauf, p.pt); if (e.ok) return e; if (!e.porte) return e; }
    return q.err === 'Couperait un passage' ? q : { err: 'Aucun mur libre pour la porte' };
  }
  coutDeplacer(p, x, z, w, d, r) { // ne changer que la porte est gratuit
    return p.x === x && p.z === z && p.w === w && p.d === d && p.r === r ? 0 : Math.max(0, this.cout(p.t, w, d) - this.coutPiece(p)) + Math.round(PIECES[p.t].prix * .1 / 50) * 50;
  }
  construire(t, x, z, w, d, r, pt) {
    const cout = this.cout(t, w, d); if (!this.testPiece(t, x, z, w, d, r, undefined, pt).ok || this.S.cash < cout) return null;
    const p = { id: this.nid(), t, x, z, w, d, r, niv: 1, us: 100, q: [], po: [], n: 0, gain: 0, ne: this.S.t }; if (pt >= 0) p.pt = pt; this.S.pieces.push(p); this.id.set(p.id, p);
    this.gain(-cout, 'travaux', p, 'neuf'); delete this.S.manque[t]; this.refaire(); this.degager(p); this.emet('bati', p); this.buts(); return p;
  }
  deplacer(p, x, z, w, d, r, pt = p.pt) {
    if (!this.testPiece(p.t, x, z, w, d, r, p.id, pt).ok) return false;
    const c = this.coutDeplacer(p, x, z, w, d, r); if (this.S.cash < c) return false;
    if (p.x === x && p.z === z && p.w === w && p.d === d && p.r === r) { if (pt >= 0 && pt !== this.lay.get(p.id).pt) { p.pt = pt; this.refaire(); this.emet('bati', p); } return true; }
    this.vider(p); Object.assign(p, { x, z, w, d, r, po: [] }); if (pt >= 0) p.pt = pt; this.gain(-c, 'travaux', p, 'depl'); this.refaire(); this.degager(p); this.emet('bati', p); return true;
  }
  vider(p) { // renvoie tout le monde dans la file
    for (const i of p.po) if (i) { const a = this.id.get(i); if (!a) continue; if (a.role) { this.liberer(a); continue; } if (a.e === 'part') { a.pp = null; a.pose = null; continue; } const b = a.e === 'besoin'; a.e = 'file'; a.pp = null; a.pose = null; a.av = 0; if (!b && !p.q.includes(a.id)) p.q.unshift(a.id); }
    p.po = p.po.map(() => 0); for (const s of this.S.staff) if (s.pi === p.id) this.liberer(s);
    const L = this.lay.get(p.id), o = PIECES[p.t].ouvert ? L.postes[0].c : L.dehors;
    for (const a of [...this.S.pat, ...this.S.staff]) if (this.piece[this.caseDe(a)] === p.id) { a.x = o[0] + .5; a.z = o[1] + .5; a.ch = []; if (a.e === 'part') this.versSortie(a); }
  }
  degager(p) { const o = this.lay.get(p.id).dehors; for (const a of [...this.S.pat, ...this.S.staff]) { const c = this.caseDe(a); if (this.piece[c] === p.id && a.pi !== p.id) { a.x = o[0] + .5; a.z = o[1] + .5; a.ch = []; if (a.sg) this.leverSiege(a); if (a.e === 'libre') a.tl = 0; } } }
  demolir(p) {
    this.vider(p); const q = p.q; p.q = []; this.S.pieces = this.S.pieces.filter(a => a !== p); this.gain(this.revente(p), 'primes', p, 'vente'); this.id.delete(p.id); this.lay.delete(p.id); this.refaire();
    for (const i of q) { const a = this.id.get(i); if (a) { a.pi = 0; this.orienter(a, p.t); } }
  }
  testObjet(t, x, z, r, ex) { // ex : meuble déplacé, dont la place actuelle compte comme libre
    const [ew, ed] = ex ? this.tailleObj(ex.t, ex.r) : [0, 0], sien = (a, b) => ex && a >= ex.x && b >= ex.z && a < ex.x + ew && b < ex.z + ed, [w, d] = this.tailleObj(t, r), acc = new Set(this.acces().map(c => id(...c)));
    for (let b = z; b < z + d; b++) for (let a = x; a < x + w; a++) { const c = a >= 0 && b >= 0 && a < W && b < H ? id(a, b) : -1; if (c < 0 || !this.own[c]) return { err: 'Hors du bâtiment' }; if (this.piece[c] || (this.plein[c] && !sien(a, b))) return { err: 'Emplacement occupé' }; if (acc.has(c)) return { err: 'Bloque une porte ou l’entrée' }; }
    return this.verifier({ obj: { id: 65001, t, x, z, r } }, ex && ex.id) ? { ok: 1 } : { err: 'Couperait un passage' };
  }
  poserObjet(t, x, z, r) {
    const c = OBJETS[t].prix; if (this.S.cash < c || !this.testObjet(t, x, z, r).ok) return null;
    const o = { id: this.nid(), t, x, z, r }; this.S.objets.push(o); this.id.set(o.id, o); this.gain(-c, 'travaux', null, 'objet'); this.refaire(); this.emet('bati', o); return o;
  }
  deplacerObjet(o, x, z, r) { // gratuit ; ceux qui étaient assis cherchent une autre place
    if (!this.testObjet(o.t, x, z, r, o).ok) return false; const l = this.S.pat.filter(a => a.sg && a.sg[0] === o.id); for (const a of l) this.leverSiege(a);
    Object.assign(o, { x, z, r }); this.refaire(); for (const a of l) { const p = this.id.get(a.pi); if (a.e === 'file' && p && p.q) this.attendre(a, p); } this.emet('bati', o); return true;
  }
  retirerObjet(o) { for (const a of this.S.pat) if (a.sg && a.sg[0] === o.id) this.leverSiege(a); this.S.objets = this.S.objets.filter(a => a !== o); this.id.delete(o.id); this.gain(Math.round(OBJETS[o.t].prix * .5), 'primes', null, 'vente'); this.refaire(); }
  aileOk(a) { return !this.S.ailes.includes(a.id) && AILES.some(b => this.S.ailes.includes(b.id) && ((a.x === b.x && (a.z + a.d === b.z || b.z + b.d === a.z)) || (a.z === b.z && (a.x + a.w === b.x || b.x + b.w === a.x)))); }
  acheterAile(n) { const a = AILES[n - 1]; if (!this.aileOk(a) || this.S.niv < a.niv || this.S.cash < a.prix) return false; this.S.ailes.push(n); this.gain(-a.prix, 'travaux', null, 'aile'); this.refaire(); this.log('bon', a.nom + ' : les travaux sont terminés', { x: a.x + a.w / 2, z: a.z + a.d / 2 }); this.emet('aile', a); this.buts(); return true; }
  prixNiveau(p) { return Math.round(PIECES[p.t].prix * (p.niv === 1 ? .7 : 1.8) / 100) * 100; }
  peutNiveau(p) { const P = PIECES[p.t]; return P.t > 0 && P.staff.length > 0 && p.niv < 3 && this.fait(p.niv === 1 ? 'equip2' : 'equip3') && (p.niv < 2 || this.svDe(p.t) >= FLUX.NIV3); }
  moderniser(p) { const c = this.prixNiveau(p); if (!this.peutNiveau(p) || this.S.cash < c) return false; this.gain(-c, 'travaux', p, 'niv'); p.niv++; p.us = 100; this.emet('plan'); this.emet('bati', p); return true; }
  pniv(p, x) { return PNIV[p.niv][x] || 0; }

  // Équipements : p.equ = { ligne : n° du modèle }. Une seule machine par ligne ; changer de modèle reprend l'ancien à 60 %.
  bons(p) { // somme des effets de la pièce, gardée tant que ses équipements ne changent pas
    if (!p.equ) return RIEN; const m = this._bons ||= new Map(), c = m.get(p.id); if (c && c.de === p.equ) return c.b; const b = { nu: 1 };
    for (const k in p.equ) { const e = EQUIP[p.t][k][3][p.equ[k]][3]; for (const x in e) if (x === 'us') b.nu *= 1 - e.us; else b[x] = (b[x] || 0) + e[x]; } m.set(p.id, { de: p.equ, b }); return b;
  }
  bon(p, x) { return this.bons(p)[x] || 0; }
  usure(p) { return this.bons(p).nu ?? 1; }
  installe(p, k) { return p.equ?.[k] ?? -1; }
  prixEquip(t, k, i) { return i < 0 ? 0 : Math.max(150, Math.round(PIECES[t].prix * EQUIP[t][k][3][i][1] * GAMME[EQUIP[t][k][3][i][2]] / 50) * 50); }
  repriseEquip(p, k) { const i = this.installe(p, k); return i < 0 ? 0 : Math.round((p.pay?.[k] ?? Math.max(150, (PIECES[p.t].p0 || PIECES[p.t].prix) * EQUIP[p.t][k][3][i][1])) * .6); } // 60 % du prix payé ; p.pay manque pour ce qui a été acheté avant la hausse
  coutEquip(p, k, i) { return this.prixEquip(p.t, k, i) - this.repriseEquip(p, k); } // négatif : on vous rend la différence
  aNiveaux(t) { return PIECES[t].t > 0 && PIECES[t].staff.length > 0; }
  equipOuvert(p, k, i) { const n = EQUIP[p.t][k][3][i][2]; return this.S.niv >= 2 && (this.aNiveaux(p.t) ? p.niv >= n : this.S.niv >= n + 1) && this.svDe(p.t) >= this.etoilesEquip(p.t, k, i); }
  etoilesEquip(t, k, i) { const m = EQUIP[t][k][3][i]; return m[4] || FLUX.MODELE[m[2]]; }
  equiper(p, k, i) { const c = this.coutEquip(p, k, i); if (this.installe(p, k) === i || !this.equipOuvert(p, k, i) || this.S.cash < c) return false; this.payer_(c, p); p.equ = { ...p.equ, [k]: i }; p.pay = { ...p.pay, [k]: this.prixEquip(p.t, k, i) }; this.emet('plan'); this.emet('bati', p); return true; }
  payer_(c, p) { if (c > 0) this.gain(-c, 'travaux', p, 'option'); else if (c < 0) this.gain(-c, 'primes', p, 'vente'); }
  desequiper(p, k) { if (this.installe(p, k) < 0) return false; this.gain(this.repriseEquip(p, k), 'primes', p, 'vente'); if (p.pay) delete p.pay[k]; const { [k]: _, ...e } = p.equ; p.equ = Object.keys(e).length ? e : null; this.emet('plan'); return true; }
  // Copier les équipements d'une pièce sur une autre du même type, sans jamais remplacer un modèle plus avancé.
  copieEquip(de, p) { const l = []; let c = 0, bloq = 0; for (const k in de.equ || {}) { const i = de.equ[k], a = this.installe(p, k); if (a === i || (a >= 0 && this.prixEquip(p.t, k, a) > this.prixEquip(p.t, k, i))) continue; if (!this.equipOuvert(p, k, i)) { bloq++; continue; } l.push([k, i]); c += this.coutEquip(p, k, i); } return { l, c, bloq }; }
  copierEquip(de, ps) { const o = ps.map(p => [p, this.copieEquip(de, p)]), c = o.reduce((t, [, q]) => t + q.c, 0); if (!o.some(([, q]) => q.l.length) || this.S.cash < c) return false; for (const [p, q] of o) if (q.l.length) { this.payer_(q.c, p); p.equ = { ...p.equ, ...Object.fromEntries(q.l) }; p.pay = { ...p.pay, ...Object.fromEntries(q.l.map(([k, i]) => [k, this.prixEquip(p.t, k, i)])) }; } this.emet('plan'); this.emet('bati', o[0][0]); return true; }
  // Copier une pièce entière : mêmes dimensions, même niveau, mêmes équipements.
  coutCopie(p) { let c = 0; for (let n = 1; n < p.niv; n++) c += this.prixNiveau({ t: p.t, niv: n }); for (const k in p.equ || {}) c += this.prixEquip(p.t, k, p.equ[k]); return c; }
  copierPiece(p, x, z, w, d, r, pt) { const sup = this.coutCopie(p); if (this.S.cash < this.cout(p.t, w, d) + sup) return null; const q = this.construire(p.t, x, z, w, d, r, pt); if (!q) return null; if (sup) this.gain(-sup, 'travaux', q, 'copie'); q.niv = p.niv; if (p.equ) { q.equ = { ...p.equ }; q.pay = Object.fromEntries(Object.entries(p.equ).map(([k, i]) => [k, this.prixEquip(p.t, k, i)])); } this.emet('plan'); return q; }
  initEquip() { // parties d'avant le catalogue : chaque option devient un ou plusieurs équipements d'effet au moins comparable, sinon remboursée
    const X = { vite: ['v', .3, .19], robuste: ['us', .15, .5], precis: ['q', .3, .055], confort: ['cf', .3, 7], econome: ['eco', .3, .1] }; let n = 0;
    for (const p of this.S.pieces) { if (!p.opt) continue; for (const o of p.opt) { const [x, pr, but] = X[o] || []; if (!x) continue; let du = PIECES[p.t].prix * pr; n++;
      while (this.bon(p, x) < but && !(x === 'us' && this.usure(p) <= .5)) { let m = null; for (const k in EQUIP[p.t]) if (this.installe(p, k) < 0) EQUIP[p.t][k][3].forEach(([, , , e], i) => { if (!e[x]) return; const s = this.bon(p, x) + e[x] >= but ? 1e6 - this.prixEquip(p.t, k, i) : e[x]; if (!m || s > m[2]) m = [k, i, s]; }); if (!m) break; p.equ = { ...p.equ, [m[0]]: m[1] }; du -= this.prixEquip(p.t, m[0], m[1]); }
      this.S.cash += Math.max(0, Math.round(du)); } delete p.opt; }
    if (n) this.S.eqNeuf = n;
  }
  revente(p) { return Math.round(this.coutPiece(p) * .5 + Object.keys(p.equ || {}).reduce((t, k) => t + this.repriseEquip(p, k), 0)); }
  entretienPlein(p) { return (60 + PIECES[p.t].prix * .015 * p.niv) * (1 - this.pjEffet('ent')); }
  entretienPiece(p) { return this.entretienPlein(p) * (1 - this.fxEntretien(p)); }

  // --- Argent, réputation, moral ----------------------------------------------
  // cat : grande catégorie ; sous : détail affiché dans Finances (par défaut la pièce concernée, sinon « événement »)
  gain(v, cat, o, sous) { this.S.cash += v; const F = this.S.fin.cours, k = v >= 0 ? F.r : F.d; k[cat] = (k[cat] || 0) + Math.abs(v); if (v) { const x = (F.x ||= {}), c = (x[cat] ||= {}), q = sous || o?.t || 'evt'; c[q] = (c[q] || 0) + Math.abs(v); } if (o && v) this.emet('argent', v, o); }
  rep(v) { const r = this.S.rep; this.S.rep = borne(r + (v > 0 ? .72 * v * (1.02 - r / 1000) / (1 + .25 * (this.S.niv - 1)) : v * (.45 + r / 1000)), 0, 1000); }
  moral(v) { for (const s of this.S.staff) s.mo = borne(s.mo + v, 0, 100); }
  moralMoyen() { const a = this.S.staff; return a.length ? a.reduce((t, s) => t + s.mo, 0) / a.length : 70; }
  satisf() { const a = this.S.st.sat; return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 70; }
  hygiene() { let n = 0; for (const c in this.S.sale) n += this.S.sale[c]; return Math.round(borne(100 - 100 * n / (this.S.ailes.length * 16 + 10), 0, 100)); }
  toutNettoyer() { this.S.sale = {}; this.emet('sale'); }
  user(v) { for (const p of this.S.pieces) if (PIECES[p.t].mach) p.us = borne(p.us - v * (v > 0 ? this.usure(p) : 1), 1, 100); }
  vague(m, j) { this.S.vagues.push({ m, fin: this.S.t + j * JOUR }); }
  fait(r) { return this.S.rech.faits.includes(r); }
  nbPieces(t) { return this.S.pieces.filter(p => p.t === t).length; }
  saison() { return Math.floor(((this.S.t / MOIS + 1) % 12) / 3) % 4; } // la partie commence en avril
  date() { const j = Math.floor(this.S.t / JOUR), m = Math.floor(j / 30); return { j: j % 30 + 1, m: (m + 3) % 12, a: 1 + Math.floor((m + 3) / 12) }; }
  plafondPret() { return 30000 * this.S.niv + 20000; }
  emprunter(v) { v = Math.min(v, this.plafondPret() - this.S.pret); if (v > 0) { this.S.pret += v; this.S.cash += v; } }
  rembourser(v) { v = Math.min(v, this.S.pret, this.S.cash); if (v > 0) { this.S.pret -= v; this.S.cash -= v; } }
  tauxConso() { return .06 * (this.S.niv - 1); }
  admin() { return 1200 * (this.S.niv - 1) * this.S.niv; }
  masse() { return this.S.staff.reduce((t, s) => t + s.sal, 0); }
  entretien() { return Math.round(this.S.pieces.reduce((t, p) => t + this.entretienPiece(p), 0) + this.S.ailes.length * 350); }
  // Ce qui sera prélevé en fin de mois, détaillé : { catégorie: { sous-catégorie: montant } }
  prevision() {
    const S = this.S, act = ['consultations', 'examens', 'soins', 'urgences'].reduce((t, k) => t + (S.fin.cours.r[k] || 0), 0) - (S.fin.cours.eco || 0), bat = S.ailes.length * 350, sal = {}; for (const s of S.staff) sal[s.role] = (sal[s.role] || 0) + s.sal; if (S.flux.cadre) sal.cadre = this.salCadre();
    return { salaires: sal, consommables: { conso: Math.round(act * this.tauxConso()) }, administration: { admin: S.niv > 1 ? this.admin() : 0 }, entretien: { pieces: this.entretien() - bat, bat }, interets: { pret: Math.round((S.pret || 0) * .01) }, smur: { equipages: S.smur ? this.equipages() : 0 } };
  }
  finMois() {
    this.pcMois();
    const S = this.S, P = this.prevision(); for (const k in P) for (const q in P[k]) if (P[k][q]) this.gain(-P[k][q], k, null, q);
    const F = S.fin.cours, s = o => Math.round(Object.values(o).reduce((a, b) => a + b, 0)); S.fin.hist.push({ t: S.t, r: s(F.r), d: s(F.d), cash: Math.round(S.cash), det: F, rep: Math.round(S.rep) }); if (S.fin.hist.length > 24) S.fin.hist.shift(); S.fin.cours = neuf();
    for (const k in S.manque) if ((S.manque[k] *= .4) < 1) delete S.manque[k];
    for (const p of S.pieces) if (this.aNiveaux(p.t)) { const a = p.bm || [0, 0]; p.hm = [...(p.hm || []), [p.n - a[0], p.gain - a[1], p.niv]].slice(p.bm ? -3 : 0, p.bm ? undefined : 0); p.bm = [p.n, p.gain]; } // activité des trois derniers mois ; le premier mois compté doit être entier
    for (const p of S.pieces) if (p.t === 'cafe') { p.prec = p.mois || { n: 0, pers: 0, v: 0 }; p.mois = { n: 0, pers: 0, v: 0 }; }
    if (S.st.w) S.st.w = { c: {}, p: S.st.w.c };
    this.moisFlux(); this.lbMois(); if (S.smur) this.bilanSmur();
    S.rouge = S.cash < 0 ? (S.cash < -6000 * S.niv || S.rouge < 1 ? S.rouge + 1 : S.rouge) : 0;
    if (S.rouge === 1) this.log('mal', 'Trésorerie négative : redressez les comptes dans les trois mois'); else if (S.rouge >= 4) { S.att = { type: 'faillite' }; this.emet('attente', S.att); }
    this.emet('mois', S.fin.hist[S.fin.hist.length - 1]);
  }
  sauvetage() { const S = this.S; S.pret += 30000; S.cash = 30000; S.rouge = 0; S.rep = S.rep * .8; S.att = null; }

  // --- Personnel ---------------------------------------------------------------
  genere(role, spec) {
    const comp = borne(Math.round(alea(.6, 2.2) + this.S.niv * .28 + (this.S.lab ? this.lbRenom() * .12 : 0)), 1, 5), T = ROLES[role], fem = Math.random() < .5;
    const tr = Math.random() < .62 ? [pris(Object.keys(TRAITS))] : []; if (role === 'med' && spec === undefined && Math.random() < .34) spec = pris(this.specsUtiles());
    return { id: this.nid(), role, nom: pris(PRENOMS) + ' ' + pris(NOMS), spec: role === 'med' ? spec || null : null, comp, xp: 0, tr, en: 100, mo: 72, sal: Math.round((T.base + T.par * comp) * (1 + .03 * (this.S.niv - 1)) * (spec ? 1.18 : 1) * alea(.93, 1.08) / 10) * 10, f: fem, ch_: Math.floor(alea(1e6)), e: 'libre', pi: 0, x: 0, z: 0, ch: [], pose: null, tl: 0 };
  }
  specsUtiles() { return Object.keys(SPECS).filter(k => SPECS[k].rech ? this.fait(SPECS[k].rech) : this.S.niv >= SPECS[k].niv).concat('urg').filter((k, i, a) => a.indexOf(k) === i && (k !== 'urg' || this.S.niv >= 2)); }
  candidats() {
    const S = this.S; S.cand = []; S.proch.cand = S.t + MOIS; for (const [r, n] of [['med', 4], ['inf', 4], ['acc', 2], ['tec', 2]]) for (let i = 0; i < n; i++) S.cand.push(this.genere(r, r === 'med' && i === 0 ? null : r === 'med' && S.niv === 1 ? null : undefined));
    this.garantir();
  }
  garantir() { for (const k of this.S.niv > 1 ? this.specsUtiles() : []) if (!this.S.staff.some(s => s.spec === k) && !this.S.cand.some(s => s.spec === k)) this.S.cand.push(this.genere('med', k)); this.emet('cand'); }
  annonce() { if (this.S.cash < 500) return false; this.gain(-500, 'divers', null, 'annonce'); this.candidats(); return true; }
  recruter(i) {
    const S = this.S, c = S.cand.find(s => s.id === i); if (!c || S.cash < ROLES[c.role].prime) return null; S.cand = S.cand.filter(s => s !== c); this.gain(-ROLES[c.role].prime, 'salaires', null, 'embauche');
    c.x = pris(ENTREE) + .5; c.z = ZE + 3; S.staff.push(c); this.id.set(c.id, c); this.aller(c, id(ENTREE[0], ZE - 2)); if (S.cand.filter(s => s.role === c.role).length < 2) S.cand.push(this.genere(c.role)); this.garantir(); this.tAff = 0; this.emet('staff'); return c;
  }
  licencier(s, demission) { this.liberer(s); this.S.staff = this.S.staff.filter(a => a !== s); this.id.delete(s.id); if (!demission) { this.gain(-Math.round(s.sal * .5), 'salaires', null, 'depart'); this.moral(-3); } this.emet('staff'); this.garantir(); }
  augmenter(s) { s.sal = Math.round(s.sal * 1.08 / 10) * 10; s.mo = borne(s.mo + 22, 0, 100); }
  liberer(s) { if (s.pp) { const p = this.id.get(s.pp[0]); if (p && p.po[s.pp[1]] === s.id) p.po[s.pp[1]] = 0; s.pp = null; } if (s.tache) s.tache = null; s.pi = 0; s.vac = 0; s.la = false; s.e = s.form ? 'libre' : 'libre'; s.pose = null; s.tl = 0; }
  vit(s) { return (.76 + .1 * s.comp) * this.forme(s); }
  forme(s) { return (s.tr.includes('rapide') ? 1.15 : 1) * (s.tr.includes('lent') ? .9 : 1) * (s.en < 20 ? .7 : 1) * (.85 + s.mo / 500); }
  xp(s, v) { if (s.comp >= 5) return; s.xp += v * (s.tr.includes('curieux') ? 2 : 1); if (s.xp >= 100 * s.comp) { s.xp = 0; s.comp++; this.log('bon', s.nom + ' passe au niveau de compétence ' + s.comp, s); } }
  coutForm(s, sp) { return sp ? 3500 : 700 * s.comp; }
  former(s, sp) { const c = this.coutForm(s, sp); if (!this.nbPieces('form') || s.form || this.S.cash < c || (!sp && s.comp >= 5)) return false; this.gain(-c, 'formation', null, sp ? 'spec' : 'comp'); s.form = { sp: sp || null, av: 0, t: sp ? 80 : 45 }; this.liberer(s); return true; }
  posteLibre(t, a) { let m = null, dm = 1e9; for (const p of this.S.pieces) if (p.t === t) { const L = this.lay.get(p.id); for (let i = 0; i < L.postes.length; i++) if (!p.po[i]) { const d = Math.hypot(p.x + p.w / 2 - a.x, p.z + p.d / 2 - a.z); if (d < dm) { dm = d; m = [p, i]; } break; } } return m; }
  prendre(a, p, i) { p.po[i] = a.id; a.pp = [p.id, i]; return this.aller(a, id(...this.lay.get(p.id).postes[i].c)); }
  installer(a, p, i) { const q = this.lay.get(p.id).postes[i]; a.x = q.x; a.z = q.z; a.a = q.a; a.pose = q.pose; a.py = q.y; }

  besoin(p, q = p.q.length) { // effectif souhaité par exigence
    const P = PIECES[p.t], L = this.lay.get(p.id); if (P.staff.length === 0) return [];
    if (p.t === 'rech') return [this.S.rech.cours ? L.n : 0];
    const occ = p.po.reduce((n, a) => n + (a ? 1 : 0), 0), att = q; if (p.cl && !occ && !q) return P.staff.map(() => 0); const ch = borne(occ + att, 1, L.n);
    return P.staff.map(r => Math.ceil(ch / r.par));
  }
  affecter() {
    const S = this.S, man = [], ici = new Map(); for (const s of S.staff) if (s.pi && s.e === 'poste' && s.vac !== 3) { const k = s.pi + ':' + s.ri; ici.set(k, (ici.get(k) || 0) + 1); }
    for (const p of S.pieces) { const P = PIECES[p.t]; if (p.us <= 0 && P.mach) continue; this.besoin(p).forEach((n, i) => {
      const occ = p.po.some(a => a), act = occ || p.q.length, h = ici.get(p.id + ':' + i) || 0; if (h >= n) return;
      let u = 0; for (const a of p.q) if (this.id.get(a)?.urg) u++; for (const a of p.po) if (a && this.id.get(a)?.urg) u++;
      man.push({ p, i, act, pr: u * 60 + p.q.length * 8 + (occ ? 40 : 0) + (h ? 0 : 25) + (p.t === 'accueil' ? 30 : 0) + (p.t === 'rech' ? 6 : 0) - (act ? 0 : 60) }); }); }
    man.sort((a, b) => b.pr - a.pr);
    for (const m of man) {
      const Q = PIECES[m.p.t].staff[m.i]; let best = null, bs = 1e9;
      for (const s of S.staff) {
        if (s.role !== Q.r || s.form || (s.e === 'repos' && !(s.vac && m.act && s.en > 45)) || (Q.spec && s.spec !== Q.spec) || (s.fixe && s.fixe !== m.p.t) || s.en < 12) continue;
        let c = Math.hypot(s.x - m.p.x - m.p.w / 2, s.z - m.p.z - m.p.d / 2);
        if (s.pi) { if (!m.act) continue; if (s.pi === m.p.id) continue; const o = this.id.get(s.pi), b = this.besoin(o)[s.ri] || 0, h = ici.get(s.pi + ':' + s.ri) || 0, oa = o.po.some(a => a) || o.q.length; if (s.vac === 3 ? m.p.t === 'rech' : o.t === 'rech' ? m.pr < 60 : oa && h <= b) continue; c += 12; } else if (s.e === 'repos') c += 8;
        if (s.spec && s.spec !== Q.spec && s.spec !== Q.aide) c += s.spec === 'rch' ? 60 : 25; if (Q.aide && s.spec === Q.aide) c -= 15; c -= s.comp * .5; if (s.fixe) c -= 40;
        if (c < bs) { bs = c; best = s; }
      }
      if (!best) continue;
      if (best.pi) { const k = best.pi + ':' + best.ri; if (best.vac !== 3) ici.set(k, ici.get(k) - 1); } if (best.pp) this.sortir(best); if (m.p.t === 'rech') { const a = S.staff.filter(s => s.pi === m.p.id); if (a.length >= this.lay.get(m.p.id).n) { const v = a.find(s => s.vac === 3); if (v) this.liberer(v); } } this.liberer(best); best.pi = m.p.id; best.ri = m.i; best.e = 'poste'; best.la = false; best.sp = -1; const k = m.p.id + ':' + m.i; ici.set(k, (ici.get(k) || 0) + 1); this.placer(best, m.p);
    }
  }
  // --- Effectifs : a-t-on assez de monde ? Moyennes glissantes sur environ deux semaines, par métier et par spécialité obligatoire.
  // S.eff.k[métier] = [postes vides alors que des patients attendent, au travail, en pause ou formation, sans patient, tâches en retard (technique)]
  mesurer() {
    const S = this.S, E = S.eff ||= { t: S.t, d: 0, k: {} }, dt = Math.min(2, S.t - E.t); if (dt <= 0) return; E.t = S.t; E.d += dt; const a = Math.min(1, dt / Math.min(E.d, 14 * JOUR)), v = { med: [0, 0, 0, 0, 0], inf: [0, 0, 0, 0, 0], acc: [0, 0, 0, 0, 0], tec: [0, 0, 0, 0, 0] }, la = new Map();
    for (const s of S.staff) if (s.pi) { const k = s.pi + ':' + s.ri; la.set(k, (la.get(k) || 0) + 1); }
    for (const p of S.pieces) {
      const P = PIECES[p.t]; if (!P.staff.length || (P.mach && p.us <= 0)) continue; const qp = this.presents(p), act = p.t === 'rech' ? !!S.rech.cours : qp > 0 || p.po.some(x => x), b = p.t === 'rech' ? [1] : this.besoin(p, qp); p.mq ||= P.staff.map(() => 0);
      P.staff.forEach((r, i) => { const k = r.spec ? 'med:' + r.spec : r.r, m = act ? Math.max(0, b[i] - (la.get(p.id + ':' + i) || 0)) : 0; (v[k] ||= [0, 0, 0, 0, 0])[0] += m; p.mq[i] += (m - p.mq[i]) * a; });
    }
    let brut = 0; for (const p of S.pieces) if (PIECES[p.t].mach && p.us < 58) brut += p.us <= 0 ? 3 : 1; for (const c in S.sale) brut += .25; v.tec[4] = brut;
    for (const s of S.staff) {
      const p = s.pi && this.id.get(s.pi), i = s.vac ? 3 : s.form || s.e === 'repos' ? 2 : s.role === 'tec' ? (s.tache ? 1 : 3) : p && (p.t === 'rech' ? S.rech.cours : p.q.length || p.po.some(x => x)) ? 1 : 3;
      v[s.role][i]++; const k = 'med:' + s.spec; if (s.spec && v[k]) v[k][i]++;
    }
    for (const k in E.k) if (!v[k]) delete E.k[k]; for (const k in v) {
      const e = E.k[k], n = v[k][1] + v[k][2] + v[k][3]; if (!e) { E.k[k] = v[k]; continue; } let d = n - e[1] - e[2] - e[3]; // une arrivée ou un départ compte tout de suite, sans attendre deux semaines
      if (d > .01) { e[0] = Math.max(0, e[0] - d); e[3] += d; if (k === 'tec') e[4] /= 1 + d; } else if (d < -.01) for (const i of [3, 1, 2]) { const r = Math.min(e[i], -d); e[i] -= r; d += r; } for (let i = 0; i < 5; i++) e[i] += (v[k][i] - e[i]) * a;
    }
  }
  effectifs() { // verdict par métier : manque (à recruter), juste, bien, large (du monde en trop)
    const S = this.S, E = S.eff, l = []; if (!E) return l; for (const k in E.k) {
      const [r, spec] = k.split(':'), n = S.staff.filter(s => s.role === r && (!spec || s.spec === spec)).length, [m, tra, pau, lib, ret] = E.k[k], b = p => PIECES[p.t].staff.findIndex(q => q.r === r && (q.spec || undefined) === spec), pc = S.pieces.filter(p => b(p) >= 0); let nb = 0, etat = 'bien'; const net = m - .05 * lib; // les relèves laissent un poste vide un instant, même avec du monde libre
      if (r !== 'tec' && !pc.length && !n) continue;
      if (!n) { if (r !== 'tec' || S.niv > 1 || S.st.gueris > 5 || ret > 4) nb = Math.max(1, Math.round(m)); else continue; } else if (E.d < 3 * JOUR) etat = 'mesure';
      else if (r === 'tec') { if (tra > (tra + lib) * .8 && ret > 1.5 * n + 1) nb = ret > 8 * n ? 2 : 1; else if (tra > (tra + lib) * .75) etat = 'juste'; }
      else if (net >= .3 || (net >= .15 && m >= .15 * (m + tra))) nb = Math.max(1, Math.round(m * 1.25)); else if (net >= .08) etat = 'juste';
      const trop = Math.floor(lib - 1 - .15 * n); if (nb) etat = 'manque'; else if (etat === 'bien' && !spec && trop >= 2) etat = 'large';
      l.push({ k, r, spec, n, m, tra, pau, lib, ret, nb, trop, etat, ou: nb ? pc.filter(p => p.mq && p.mq[b(p)] > .08).sort((x, y) => y.mq[b(y)] - x.mq[b(x)]).slice(0, 3) : [] });
    }
    const o = ['med', 'inf', 'acc', 'tec']; return l.sort((x, y) => o.indexOf(x.r) - o.indexOf(y.r) || !!x.spec - !!y.spec || x.k.localeCompare(y.k));
  }
  placer(s, p) { // choisit une place de travail libre, près d'un patient si possible
    const L = this.lay.get(p.id), pl = L.staff[s.ri]; const occ = new Set(this.S.staff.filter(a => a !== s && a.pi === p.id && a.ri === s.ri).map(a => a.sp)); let l = []; for (let i = 0; i < pl.length; i++) if (!occ.has(i)) l.push(i); if (!l.length) l = pl.map((_, i) => i);
    const u = l.filter(i => p.po[i]); const i = u.length ? pris(u) : l.includes(s.sp) ? s.sp : l[0]; if (i === s.sp && s.la) return; s.sp = i; s.la = false; s.tp = alea(5, 11); if (!this.aller(s, id(...pl[i].c))) this.liberer(s);
  }
  pasStaff(s, dt) {
    const S = this.S, erg = (this.fait('ergonomie') ? .7 : 1) * (s.tr.includes('endurant') ? .5 : 1), marche = this.avance(s, dt, 2.6);
    let cible = 64; if (this.nbPieces('repos')) cible += 8; if (s.en < 25) cible -= 26; if (s.sal < (ROLES[s.role].base + ROLES[s.role].par * s.comp) * .92) cible -= 12; if (this._hyg < 50) cible -= 8; if (this.nbPieces('cafe')) cible += 5; if (s.tr.includes('raleur')) cible -= 9; if (this.fait('ergonomie')) cible += 7;
    s.mo += borne(cible - s.mo, -1, 1) * dt * .12;
    if (s.mo < 16 && S.t > (s.dem || 0)) { if (s.dem) { this.log('mal', s.nom + ' a démissionné'); this.licencier(s, true); return; } s.dem = S.t + 60; this.log('mal', s.nom + ' est à bout et menace de partir', s); } else if (s.mo > 35) s.dem = 0;
    if (s.form) return this.pasForm(s, dt, marche);
    s.faim = Math.min(100, (s.faim || 0) + dt * .2);
    if (s.e === 'repos' && s.pp && this.id.get(s.pp[0])?.t === 'cafe') { // repas à la cafétéria
      if (marche) return; const r = this.id.get(s.pp[0]); if (!s.pose) { this.installer(s, r, s.pp[1]); s.repas = 8; }
      s.en = Math.min(100, s.en + dt * 3.5); s.mo = Math.min(100, s.mo + dt * .5); if ((s.repas -= dt) > 0) return;
      s.faim = 0; this.servir(s, r, PIECES.cafe.repas); this.sortir(s); if (s.en < 60) this.pause(s); else this.liberer(s); return;
    }
    if (s.e === 'repos') {
      if (marche) return; if (s.pp && !s.pose) this.installer(s, this.id.get(s.pp[0]), s.pp[1]);
      const rp = s.pp && this.id.get(s.pp[0]); s.en = Math.min(100, s.en + dt * (rp ? 4.2 * (1 + this.bon(rp, 'rec')) : 1.6)); if (rp) s.mo = Math.min(100, s.mo + dt * .25 * (1 + this.bon(rp, 'mo'))); if (s.en >= 97) { if (s.pp) this.sortir(s); this.liberer(s); } return;
    }
    if (s.e === 'poste') {
      const p = this.id.get(s.pi); if (!p) return this.liberer(s); const occ = p.po.some(a => a), act = p.t === 'rech' ? S.rech.cours : occ;
      s.en = Math.max(0, s.en - dt * (act ? .4 : .1) * erg * (1 - this.bon(p, 'fat')) * (this.fxAide() === 1 ? .5 : 1));
      if (s.en < 26 && (!occ || p.po.length > 1 || s.en < 9)) return this.pause(s);
      if (marche) return; const q = this.lay.get(p.id).staff[s.ri][s.sp]; if (!q) return this.placer(s, p);
      if (!s.la) { s.la = true; s.x = q.x; s.z = q.z; s.a = q.a; s.pose = q.pose === 'assis' ? 'assis' : 'travail'; s.py = 0; }
      if (occ && p.po.length > 1 && p.t !== 'accueil' && (s.tp -= dt) < 0) this.placer(s, p);
      return;
    }
    s.en = Math.max(0, s.en - dt * .05); if (s.en < 26) return this.pause(s); if (s.faim > 65 && !s.tache && this.nbPieces('cafe') && this.manger(s)) return;
    if (s.role === 'tec') return this.pasTech(s, dt, marche, erg);
    if (!marche && (s.tl -= dt) < 0) { s.tl = alea(6, 16); const c = this.couloir(s, 7); if (c >= 0) this.aller(s, c); }
  }
  sortir(a) { const p = this.id.get(a.pp[0]); if (p) { const c = this.lay.get(p.id).postes[a.pp[1]].c; a.x = c[0] + .5; a.z = c[1] + .5; if (p.po[a.pp[1]] === a.id) p.po[a.pp[1]] = 0; } a.pp = null; a.pose = null; }
  manger(s) { const m = this.posteLibre('cafe', s); if (!m) return false; this.liberer(s); s.e = 'repos'; this.prendre(s, m[0], m[1]); return true; }
  pause(s) { if (s.faim > 45 && this.manger(s)) return; this.liberer(s); s.e = 'repos'; const m = this.posteLibre('repos', s); if (m) this.prendre(s, m[0], m[1]); }
  pasForm(s, dt, marche) {
    if (marche) return; if (!s.pp) { const m = this.posteLibre('form', s); if (!m) return; s.e = 'forme'; this.prendre(s, m[0], m[1]); return; }
    if (!s.pose) this.installer(s, this.id.get(s.pp[0]), s.pp[1]); if ((s.form.av += dt * (1 + this.bon(this.id.get(s.pp[0]), 'v')) * (1 + this.fxVitForm())) < s.form.t) return;
    if (s.form.sp) { s.spec = s.form.sp; s.sal = Math.round(s.sal * 1.15 / 10) * 10; this.log('bon', s.nom + ' est désormais ' + SPECS[s.spec].nom.toLowerCase(), s); } else { s.comp = Math.min(5, s.comp + 1); s.xp = 0; this.log('bon', s.nom + ' termine sa formation', s); }
    s.mo = Math.min(100, s.mo + 15); s.form = null; this.sortir(s); this.liberer(s);
  }
  pasTech(s, dt, marche, erg) {
    const S = this.S, T = s.tache;
    if (!T) {
      const pr = new Set(S.staff.filter(a => a.tache).map(a => a.tache.k)); let m = null, dm = 1e9;
      for (const p of S.pieces) if (PIECES[p.t].mach && p.us < 58 && !pr.has('m' + p.id)) { const d = Math.hypot(p.x - s.x, p.z - s.z) - (60 - p.us) * 1.5 - (p.us <= 0 ? 80 : 0); if (d < dm) { dm = d; m = { k: 'm' + p.id, p: p.id, t: p.us <= 0 ? 20 : 7 }; } }
      for (const c in S.sale) if (!pr.has('s' + c)) { const d = Math.hypot(cx(+c) - s.x, cz(+c) - s.z) - S.sale[c] * 2; if (d < dm) { dm = d; m = { k: 's' + c, c: +c, t: 1.6 }; } }
      if (m) { s.tache = m; const c = m.p ? id(...(this.lay.get(m.p).staff[0][0] || this.lay.get(m.p).postes[0]).c) : m.c; if (!this.aller(s, c)) s.tache = null; }
      else if (!marche && (s.tl -= dt) < 0) { s.tl = alea(5, 12); const c = this.couloir(s, 9); if (c >= 0) this.aller(s, c); }
      return;
    }
    if (marche) return; const p = T.p && this.id.get(T.p); if (T.p && !p) { s.tache = null; return; } if (p && p.po.some(a => a)) return; // attend la fin de l'acte
    s.pose = p ? 'travail' : 'balai'; s.en = Math.max(0, s.en - dt * .35 * erg); if (p) p.rep_ = S.t; if ((T.t -= dt * this.vit(s)) > 0) return;
    if (p) { const c = Math.round((40 + PIECES[p.t].prix * .008) * (p.us <= 0 ? 4 : 1)); p.us = 100; this.gain(-c, 'entretien', p, 'repar'); this.xp(s, 14); } else { delete S.sale[T.c]; this.xp(s, 3); this.emet('sale'); } s.tache = null; s.pose = null;
  }
  couloir(a, r) { for (let i = 0; i < 14; i++) { const x = Math.floor(a.x + alea(-r, r)), z = Math.floor(a.z + alea(-r, r)); if (x < 0 || z < 0 || x >= W || z >= H) continue; const c = id(x, z); if (this.own[c] && !this.piece[c] && !this.plein[c]) return c; } return -1; }

  // --- Patients ------------------------------------------------------------------
  connue(k) { const m = MALADIES[k]; return (!m.rech || this.fait(m.rech)) && (!m.req || this.fait(m.req)); }
  poids(urg) { const s = this.saison(), r = [], X = (this.scen && this.scen() || {}).mal || {}; for (const k in MALADIES) { const m = MALADIES[k]; if (!!m.urg !== urg || m.niv > this.S.niv) continue; const c = this.connue(k); if (urg && !c) continue; r.push([k, m.w * m.sais[s] * (c ? 1 : .3) * (X[k] || 1) * (urg ? 1 : this.fxPoids(k) * this.pjPoids(k))]); } return r; }
  tirer(l) { let t = l.reduce((a, b) => a + b[1], 0) * Math.random(); for (const [k, w] of l) if ((t -= w) <= 0) return k; return l[0][0]; }
  ouvert() { const S = this.S; return !S.ferme && this.nbPieces('accueil') && this.nbPieces('consult') && S.staff.some(s => s.role === 'med') && S.staff.some(s => s.role === 'acc'); }
  debit() { const S = this.S; if (!this.ouvert()) return 0; return (.75 + S.niv * .62) * (.5 + S.rep / 560) * borne(1.9 - .9 * S.prix, .4, 1.4) * (S.scen ? this.scen().flux || 1 : 1); } // patients par jour
  arrivee(k, urg, plan, o) { // o : patient amené par un véhicule du SMUR (position, santé, soins déjà reçus)
    const M = MALADIES[k], f = M.bebe || k === 'sein' ? true : Math.random() < .5, age = M.enf && Math.random() < .75 ? alea(4, 13) : M.vieux ? alea(58, 88) : M.bebe ? alea(22, 40) : Math.random() < .14 ? alea(4, 14) : alea(16, 84);
    const p = { id: this.nid(), nom: pris(PRENOMS) + ' ' + pris(NOMS), f, age: Math.floor(age), m: k, urg: !!urg, plan: !!plan, sante: urg ? alea(72, 92) + (this.fait('samu') ? 14 : 0) : 100, stab: 0, pat: 100, soif: alea(0, 30), wc: alea(0, 30), cert: 0, ex: [], et: 0, e: 'file', pi: 0, ne: this.S.t, ch_: Math.floor(alea(1e6)), paye: 0, ch: [], pose: null, x: 0, z: 0, att: 0 };
    p.x = urg ? ENTREE[1] + .5 + alea(-.6, .6) : Math.random() < .5 ? 3 : W - 3; p.z = urg ? ZE + 5.5 : ZE + (this.S.smur ? this.S.smur.heli && p.x < 9 ? alea(1.2, 1.8) : alea(1.3, 2.9) : alea(3, 6.5)); this.pcArrivee(p); if (o) Object.assign(p, o); else if (plan && this.S.smur) p.sante = Math.min(100, p.sante + 3 * this.S.smur.veh.length); this.S.pat.push(p); this.id.set(p.id, p); if (o && o.cert >= 100) this.suite(p); else this.orienter(p, urg ? 'sau' : 'accueil'); return p;
  }
  meilleure(t, p) {
    let b = null, bs = 1e9; const l = this.S.pieces.filter(r => r.t === t), o = l.filter(r => !r.cl); for (const r of o.length ? o : l) { const n = this.lay.get(r.id).n, occ = r.po.reduce((a, c) => a + (c ? 1 : 0), 0), s = (r.q.length + occ) / n * PIECES[t].t / (1.15 + this.pniv(r, 'v')) / (1 + this.bon(r, 'v')) + Math.hypot(r.x - p.x, r.z - p.z) * (p.v ? .35 : .12) + this.pcEcart(r, p) + (r.us <= 0 && PIECES[t].mach ? 40 : 0); if (s < bs) { bs = s; b = r; } } return b;
  }
  orienter(p, t) {
    this.quitterFile(p); const r = this.meilleure(t, p);
    if (!r) { this.S.manque[t] = (this.S.manque[t] || 0) + 1; return t === 'accueil' || t === 'consult' ? this.partir(p, 'fache') : this.transferer(p, 'Pas de ' + PIECES[t].nom.toLowerCase()); }
    p.pi = r.id; p.e = 'file'; p.av = 0; p.tw = 0; p.debut = this.S.t; r.q.push(p.id); this.attendre(p, r);
  }
  trajet_(p, r) { const d = this.S.t - p.debut; this.pcTrajet(p, r, d); r.mar = r.mar === undefined ? d : r.mar + (d - r.mar) * .06; } // temps de marche moyen pour venir jusqu'à cette pièce
  presents(r) { let n = 0; for (const i of r.q) if (this.id.get(i)?.da) n++; return n; } // vraiment dans la file, sans ceux qui sont encore en chemin
  // Temps d'attente : p.da, début de l'attente en cours, une fois arrivé devant la pièce ; p.w, attentes finies [pièce, durée]. Moyennes par mois : [nombre, attente, délai depuis l'arrivée]
  noterAttente(k, v, dep) { const m = (this.S.st.w ||= { c: {}, p: null }).c, a = m[k] ||= [0, 0, 0]; a[0]++; a[1] += v; a[2] += dep || 0; }
  finAttente(p, r) {
    const S = this.S, d = S.t - (p.da || S.t), w = p.w ||= [], P = PIECES[r.t]; if (!p.da) this.trajet_(p, r); const dep = S.t - p.ne, som = f => w.reduce((t, a) => t + (f(a[0]) ? a[1] : 0), 0); p.da = 0; w.push([r.t, d]); S.st.attente += (S.t - p.debut - S.st.attente) * .04;
    if (r.t === 'sau') { if (!p.wu) { p.wu = 1; this.noterAttente('urg', d, dep); } } else if (p.urg) return;
    else if (r.t === 'consult') { if (!p.wc_) { p.wc_ = 1; this.noterAttente('consult', som(t => t === 'accueil' || t === 'consult'), dep); } }
    else if (P.cat === 'soin' && !p.ws) { p.ws = 1; this.noterAttente('soin', d, dep); }
  }
  finDiag(p) { this.pcCompte(p); if (p.wd || p.urg) return; p.wd = 1; if (p.ex.length) this.noterAttente('diag', (p.w || []).reduce((t, a) => t + (PIECES[a[0]].cat === 'diag' && a[0] !== 'consult' ? a[1] : 0), 0), this.S.t - p.ne); }
  abandon(p) { const r = this.id.get(p.pi); if (p.da && r) (p.w ||= []).push([r.t, this.S.t - p.da]); p.da = 0; } // attente interrompue par un départ ou un décès
  attendu(p) { return (p.w || []).reduce((t, a) => t + a[1], 0) + (p.da ? this.S.t - p.da : 0); } // tout ce que ce patient a attendu depuis son arrivée
  attendre(p, r) { // s'asseoir près de la porte, sinon rester debout à proximité
    this.leverSiege(p); const L = this.lay.get(r.id), o = PIECES[r.t].ouvert ? L.postes[0].c : L.dehors; let b = null, bs = 8.5;
    if (!p.urg && !p.couche) for (let i = 0; i < this.sieges.length; i++) { const s = this.sieges[i], k = s.o + ':' + s.c; if (this.pris.has(k) && this.id.has(this.pris.get(k))) continue; const d = Math.hypot(s.x - o[0] - .5, s.z - o[1] - .5) + alea(0, .8); if (d < bs) { bs = d; b = s; } }
    if (b) { p.sg = [b.o, b.c]; this.pris.set(b.o + ':' + b.c, p.id); if (this.aller(p, b.c)) return; this.leverSiege(p); }
    const acc = this._acc ||= new Set(), v = this.version; if (this._accv !== v) { acc.clear(); for (const c of this.acces()) acc.add(id(...c)); this._accv = v; }
    let c = -1; for (let i = 0; i < 10 && c < 0; i++) { const q = this.couloir({ x: o[0] + .5, z: o[1] + .5 }, 1.6 + i * .3); if (q >= 0 && !acc.has(q)) c = q; } this.aller(p, c < 0 ? id(...o) : c);
  }
  leverSiege(p) { if (p.sg) { this.pris.delete(p.sg[0] + ':' + p.sg[1]); p.sg = null; if (p.pose) { p.pose = null; } } }
  quitterFile(p) { const r = this.id.get(p.pi); if (r && r.q) { const i = r.q.indexOf(p.id); if (i >= 0) r.q.splice(i, 1); } this.quitterPoste(p); this.leverSiege(p); p.pi = 0; }
  quitterPoste(p) { if (p.pp) this.sortir(p); if (p.e === 'entre' || p.e === 'soin') p.e = 'file'; }
  transferer(p, raison) { if (p.crit && !p.crit.fin) return this.critAttente(p); if (this.transfertSortant && this.transfertSortant(p, raison)) return; this.S.st.transf++; this.S.transf[p.m] = (this.S.transf[p.m] || 0) + 1; p.raison = raison; if (p.urg) this.S.rep = Math.max(0, this.S.rep - 1.5); else this.rep(-.5); this.partir(p, 'transf'); }
  partir(p, issue) {
    const S = this.S; if (!p.urg) this.noterAttente('total', this.attendu(p), S.t - p.ne); this.abandon(p); this.quitterFile(p); p.e = 'part'; p.issue = issue; p.fin = S.t; p.couche = 0; const gu = issue === 'gueri'; if (p.gros) this.suiviGros(p, gu);
    const sat = borne((gu ? 45 : issue === 'transf' ? 25 : 5) + p.pat * .42 + (p.bonus || 0) + (p.conf || 0) - Math.max(0, S.prix - 1) * 40 + Math.max(0, 1 - S.prix) * 25, 0, 100); S.st.sat.push(Math.round(sat)); if (S.st.sat.length > 60) S.st.sat.shift();
    if (gu) { S.st.gueris++; S.st.mal[p.m] = (S.st.mal[p.m] || 0) + 1; if (p.urg && !p.int) S.st.urgOk++; if (MALADIES[p.m].bebe) { S.st.nes++; p.bebe = 1; } this.rep((p.net ? .35 : 0) + (p.urg ? p.int ? 1.6 : 2.6 : 1.1) * (.4 + sat / 100) + (MALADIES[p.m].niv - 1) * .25); this.svGueri(p); this.lbGueri(p); this.emet('gueri', p); }
    else if (issue === 'fache') { S.st.partis++; this.rep(-3.4); this.emet('fache', p); } else if (issue === 'echec') { S.st.echecs++; this.rep(-2.4); }
    if (S.plan && p.plan) this.suiviPlan(p, gu); this.buts();
    const m = gu && !p.bebe && Math.random() < .5 && this.posteLibre('cafe', p); if (m && this.prendre(p, m[0], m[1])) { p.tq = 7 / (1 + this.bon(m[0], 'v')); return; } if (m) this.sortir(p); // un repas avant de rentrer
    this.versSortie(p);
  }
  versSortie(p) {
    const ga = Math.random() < .5; if (!this.aller(p, id(ga ? 2 : W - 3, ZE + (this.S.smur ? this.S.smur.heli && ga ? 1 : 2 : 4)))) p.e = 'sorti';
  }
  mourir(p) { const S = this.S; this.abandon(p); this.quitterFile(p); if (p.gros) this.suiviGros(p, false); S.st.morts++; this.rep(p.crit ? -8 + 5.5 * (p.crit.eff || 0) : -9); p.e = 'mort'; p.fin = S.t; p.ch = []; p.pose = 'lit'; p.py = .62; this.log('mal', 'Décès de ' + p.nom + ' (' + MALADIES[p.m].nom.toLowerCase() + ')', p); if (S.plan && p.plan) this.suiviPlan(p, false); this.emet('mort', p); }
  suite(p) { // que faire après un acte ?
    const M = MALADIES[p.m];
    if (!this.connue(p.m)) { if (p.cert >= 40 || p.ex.length) return this.transferer(p, 'Protocole inconnu'); }
    if (p.v && p.et === 0 && this.pcSuite(p)) return;
    if (p.cert < SEUIL) {
      const l = M.ex.filter(t => !p.ex.includes(t)), d = l.filter(t => this.nbPieces(t)); if (d.length) { d.sort((a, b) => this.charge(a) + M.ex.indexOf(a) * 6 - this.charge(b) - M.ex.indexOf(b) * 6); return this.orienter(p, d[0]); }
      if (p.cert < 45) { if (l.length) this.S.manque[l[0]] = (this.S.manque[l[0]] || 0) + 1; return this.transferer(p, l.length ? 'Pas de ' + PIECES[l[0]].nom.toLowerCase() : 'Diagnostic incertain'); }
      if (l.length) this.S.manque[l[0]] = (this.S.manque[l[0]] || 0) + .5;
    }
    this.finDiag(p); if (!M.soin.length) return this.partir(p, 'gueri');
    for (let i = p.et; i < M.soin.length; i++) if (!this.nbPieces(M.soin[i])) { this.S.manque[M.soin[i]] = (this.S.manque[M.soin[i]] || 0) + 1; return this.transferer(p, 'Pas de ' + PIECES[M.soin[i]].nom.toLowerCase()); }
    this.orienter(p, M.soin[p.et]);
  }
  charge(t) { const r = this.S.pieces.filter(p => p.t === t && !(p.cl && this.S.pieces.some(q => q.t === t && !q.cl))); return Math.min(...r.map(p => (p.q.length + p.po.filter(a => a).length) / this.lay.get(p.id).n * PIECES[t].t + (p.us <= 0 ? 60 : 0))); }
  netete(r) { return this.bon(r, 'q') + this.lbBonus(r.t, 'net') + (r.t === 'consult' || r.t === 'sau' || r.t === 'medint' ? this.pniv(r, 'd') : 0); }
  acte(p, r, eq) { // fin d'un acte dans une pièce
    const S = this.S, P = PIECES[r.t], M = MALADIES[p.m], c = eq.length ? eq.reduce((t, s) => t + s.comp, 0) / eq.length : 3;
    S.st.actes[r.t] = (S.st.actes[r.t] || 0) + 1; r.n++; const v = Math.round(P.tarif * 1.68 * S.prix * MODES[S.mode].rev * (p.plan ? 1.1 : 1) * this.pcDuree(p, r) * (1 + this.bon(r, 'tf') + this.pniv(r, 'tf') + this.svBonus(r.t, 'tf'))); this.svActe(p, r); if (v) { if (this.bon(r, 'eco')) S.fin.cours.eco = (S.fin.cours.eco || 0) + v * this.bon(r, 'eco'); this.gain(v, P.cat === 'diag' ? 'examens' : r.t === 'consult' ? 'consultations' : r.t === 'sau' || p.urg ? 'urgences' : 'soins', r); r.gain += v; p.paye += v; }
    for (const s of eq) { this.xp(s, 1.6 + P.t * .12); if (s.tr.includes('humain')) p.bonus = 14; }
    const net = this.netete(r), cf = this.bon(r, 'cf') + this.pniv(r, 'cf'); if (cf) p.conf = Math.min(14, (p.conf || 0) + cf);
    if (net) p.net = Math.min(1, (p.net || 0) + net * 12); // soins d'excellence : la réputation en profite
    if (P.mach) { r.us = Math.max(0, r.us - 2.4 * this.usure(r) * (this.fait('predictif') ? .5 : 1) / (1 + .25 * (r.niv - 1))); if (this.S.niv > 1 && Math.random() < PANNE * (this.S.mode === 'calme' ? .6 : 1) * (1 - r.us / 100) * this.usure(r) * (this.fait('predictif') ? .5 : 1) / (1 + .25 * (r.niv - 1))) r.us = 0; if (r.us <= 0) this.log('mal', P.nom + ' en panne', { x: r.x + r.w / 2, z: r.z + r.d / 2, id: r.id }); }
    this.quitterPoste(p); p.pi = 0; p.da = 0; p.lr = r.t; if (p.v && r.t !== 'accueil') { (p.pa ||= []).push(r.t); if (p.pa.length > 14) p.pa.shift(); } p.pat = Math.min(100, p.pat + 14); if (p.crit && !p.crit.fin) return this.critActe(p, r, eq, c);
    if (r.t === 'accueil') return this.orienter(p, 'consult');
    if (p.v && p.yo && (r.t === 'sau' || r.t === 'rea')) { p.yo = 0; p.stab = 1; p.sante = Math.min(100, Math.max(p.sante, 58) + (r.t === 'rea' ? 24 : 14) + c * 3 + this.bon(r, 'sa') + this.lbBonus(r.t, 'sa')); this.pcFragile(p, r, c); return this.suite(p); } // stabilisé, il reprend son parcours où il l'avait laissé
    if (r.t === 'medint') { this.pcInterne(p, c, net); return this.suite(p); }
    if (r.t === 'consult' && p.v && p.wr) { this.pcResultats(p, c, net); return this.suite(p); }
    if (r.t === 'consult') { p.cert = Math.min(100, M.fac + 14 + c * 5 + net * 150 + alea(-6, 8)); if (p.v) this.pcVu(p, c, net); return this.suite(p); }
    if (r.t === 'sau') { p.stab = 1; if (p.gros) this.suiviGros(p, true); p.sante = Math.min(100, Math.max(p.sante, p.v ? 54 : 62) + 14 + c * 3 + this.bon(r, 'sa') + this.lbBonus(r.t, 'sa')); p.cert = Math.min(100, M.fac + 24 + c * 5 + net * 150 + (p.pre || 0)); if (p.v) { this.pcVu(p, c, net, 1); this.pcFragile(p, r, c); } if (this.declencher && this.declencher(p)) return; return this.suite(p); }
    if (P.cat === 'diag' && p.v) { this.pcExamen(p, r.t, r, c, net); return this.suite(p); }
    if (P.cat === 'diag') { p.ex.push(r.t); p.cert = Math.min(100, p.cert + (M.ex.indexOf(r.t) === 0 ? 50 : 40) * (.82 + .05 * c) + r.niv * 3 + net * 200); return this.suite(p); }
    p.sante = Math.min(100, p.sante + 45); p.et++; if (p.et < M.soin.length) return this.suite(p);
    const soigneux = eq.some(s => s.tr.includes('soigneux')) ? .05 : 0, ch = Math.min(.99, (.81 + .034 * c + this.pniv(r, 'q') + net + this.svBonus(r.t, 'q') + soigneux + (r.t === 'pharma' ? .04 : 0) + (this.lbSoigne(p) ? .04 : 0)) * (.72 + .28 * p.cert / 100) - (this._hyg < 60 ? (60 - this._hyg) / 500 : 0) * (this.gelPres(r) ? .3 : 1));
    if (p.critok || Math.random() < ch) return this.partir(p, 'gueri');
    if (!p.essai) { p.essai = 1; p.et--; p.pat *= .8; this.emet('rechute', p); return this.suite(p); }
    if (M.grav > .2 && this.declencher && this.declencher(p, true)) return;
    if (M.grav > .3 && Math.random() < .4) return this.mourir(p); this.partir(p, 'echec');
  }
  gelPres(r) { return this.bon(r, 'hy') || this.S.objets.some(o => o.t === 'gel' && o.x >= r.x - 4 && o.x <= r.x + r.w + 4 && o.z >= r.z - 4 && o.z <= r.z + r.d + 4); }
  pasPatient(p, dt) {
    const S = this.S, M = MALADIES[p.m], md = MODES[S.mode], marche = this.avance(p, dt, p.urg || p.couche ? 3.1 : p.age > 65 ? 1.75 : 2.15);
    if (p.e === 'mort') { if (S.t - p.fin > 6) p.e = 'sorti'; return; }
    if (p.e === 'part') {
      if (marche) return; if (!p.pp) { p.e = 'sorti'; return; } const r = this.id.get(p.pp[0]); if (r && !p.pose) this.installer(p, r, p.pp[1]);
      if ((p.tq -= dt) > 0) return; if (r) this.servir(p, r, PIECES.cafe.tarif); this.sortir(p); this.versSortie(p); return;
    } if (p.e === 'quai') return; const crit = p.crit && !p.crit.fin; if (crit && this.pasCrit(p, dt)) return;
    if (p.e !== 'soin' && !crit) {
      p.sante -= this.pcChute(p) * md.grav * dt; if (this.pcSuit(p)) return; if (p.sante <= 0) { if (p.urg || M.grav > .25) return this.mourir(p); p.sante = 1; }
      p.soif = Math.min(100, p.soif + dt * .28); p.wc = Math.min(100, p.wc + dt * .22 * (p.m === 'gastro' ? 2 : 1));
    }
    if ((p.tv = (p.tv || 0) - dt) < 0) { // remet d'aplomb un patient dérangé par des travaux
      p.tv = 2; const r = this.id.get(p.pi); if (p.pp && this.id.get(p.pp[0])?.po[p.pp[1]] !== p.id) { p.pp = null; p.pose = null; p.e = 'file'; }
      if (p.e === 'file' && r && r.q && !r.q.includes(p.id)) { r.q.push(p.id); if (!p.ch.length) this.attendre(p, r); }
    }
    if (p.e === 'soin') { if (!p.pp) p.e = 'file'; return; }
    if (p.e === 'entre') { if (marche) return; const r = this.id.get(p.pp[0]); this.installer(p, r, p.pp[1]); p.e = 'soin'; p.av = 0; this.pcSejour(p, r, r.eq_); this.finAttente(p, r); return; }
    if (p.e === 'besoin') return this.pasBesoin(p, dt, marche);
    if (p.e !== 'file') return; const r = this.id.get(p.pi); if (!r) return this.orienter(p, p.vu || 'consult'); if (!p.ch.length && !p.da) { p.da = S.t; this.trajet_(p, r); } // l'attente commence une fois sur place
    if (!marche && p.sg && !p.pose) { const s = this.sieges.find(q => q.o === p.sg[0] && q.c === p.sg[1]); if (s) { p.x = s.x; p.z = s.z; p.a = s.a; p.pose = 'assis'; p.py = 0; } else p.sg = null; }
    if (marche) return; p.att += dt;
    if (!p.urg && !p.couche) {
      const cf = this.conf[this.caseDe(p)]; p.pat -= dt * .5 * md.pat * (1 - Math.min(.6, this.bon(r, 'pat'))) * (p.pose === 'assis' ? .55 : 1) / (1 + cf * .07) * (this._hyg < 50 ? 1.3 : 1) * (p.soif > 88 ? 1.4 : 1) * (p.wc > 88 ? 1.5 : 1);
      if (p.pat <= 0) { this.log('mal', p.nom + ' repart sans soins, lassé d’attendre', p); return this.partir(p, 'fache'); }
      if ((p.tb = (p.tb || 0) - dt) < 0) { p.tb = 4; if (p.wc > 62) this.besoinDe(p, 'wc'); else if (p.soif > 62) this.besoinDe(p, 'soif'); else if (p.soif > 35 && this.tempsManger(p, r)) this.besoinDe(p, 'cafe'); }
      if ((p.tw += dt) > 25) { p.tw = 0; const m = this.meilleure(r.t, p); if (m && m !== r && m.q.length + 2 < r.q.indexOf(p.id)) this.orienter(p, r.t); else if (!p.sg) this.attendre(p, r); }
    }
  }
  tempsManger(p, r) { // une place libre à la cafétéria, et le temps d'y aller sans rater son tour
    const m = this.nbPieces('cafe') && this.posteLibre('cafe', p); if (!m || !r || !r.q) return null; const c = m[0], d = Math.hypot(c.x + c.w / 2 - p.x, c.z + c.d / 2 - p.z);
    return r.q.indexOf(p.id) / this.lay.get(r.id).n * PIECES[r.t].t > 9 + d * 1.4 ? m : null;
  }
  servir(p, r, v) { // un repas servi à la cafétéria r
    const m = r.mois ||= { n: 0, pers: 0, v: 0 }; m.n++; if (p.role) m.pers++; v = Math.round(v * (1 + this.bon(r, 'tf'))); m.v += v; if (!p.role && this.bon(r, 'cf')) p.conf = Math.min(14, (p.conf || 0) + this.bon(r, 'cf')); this.gain(v, 'boutique', p, 'cafe');
  }
  besoinDe(p, b) {
    if (b === 'wc') { const m = this.posteLibre('wc', p); if (!m) return; this.leverSiege(p); p.e = 'besoin'; p.bs = 'wc'; p.tq = 4 / (1 + this.bon(m[0], 'v')); this.prendre(p, m[0], m[1]); return; }
    const c = (b === 'cafe' || this.tempsManger(p, this.id.get(p.pi))) && this.posteLibre('cafe', p); if (c) { this.leverSiege(p); p.e = 'besoin'; p.bs = 'cafe'; p.tq = 7 / (1 + this.bon(c[0], 'v')); this.prendre(p, c[0], c[1]); return; }
    let o = null, bd = 20; for (const q of this.S.objets) if (OBJETS[q.t].soif) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; o = q; } } if (!o) return;
    const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][o.r], k = id(o.x + f[0], o.z + f[1]); if (this.plein[k] || this.piece[k]) return; this.leverSiege(p); p.e = 'besoin'; p.bs = 'soif'; p.tq = 2.5; this.aller(p, k);
  }
  pasBesoin(p, dt, marche) {
    if (marche) return; if (p.pp && !p.pose) { const r = this.id.get(p.pp[0]); if (r) this.installer(p, r, p.pp[1]); } if ((p.tq -= dt) > 0) return;
    if (p.bs === 'wc') { p.wc = 0; const r = p.pp && this.id.get(p.pp[0]), cf = r ? this.bon(r, 'cf') : 0; if (cf) p.conf = Math.min(14, (p.conf || 0) + cf); } else { p.soif = 0; p.pat = Math.min(100, p.pat + (p.bs === 'cafe' ? 22 : 8)); const r = p.bs === 'cafe' && p.pp && this.id.get(p.pp[0]); if (r) this.servir(p, r, PIECES.cafe.tarif); else this.gain(OBJETS.distrib.tarif, 'boutique', p, 'distrib'); }
    if (p.pp) this.sortir(p); p.e = 'file'; const r = this.id.get(p.pi); if (r) this.attendre(p, r);
  }
  avance(a, dt, v) { // déplacement le long du chemin ; vrai tant que ça marche
    if (!a.ch || !a.ch.length) return false; let q = v * dt;
    while (q > 0 && a.ch.length) {
      const c = a.ch[0], der = a.ch.length === 1, dec = !der && !this.piece[c] ? .24 : 0, tx = cx(c) + .5 + dec * Math.sin(a.ch_), tz = cz(c) + .5 + dec * Math.cos(a.ch_ * 1.7), dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
      if (d > .001) a.a = Math.atan2(dx, dz); if (d <= q) { a.x = tx; a.z = tz; q -= d; a.ch.shift(); if (!a.role && this.own[c] && !this.piece[c]) this.salir(a, c); } else { a.x += dx / d * q; a.z += dz / d * q; q = 0; }
    }
    return true;
  }
  // Les files d'attente : longueur, temps estimé pour qui arrive maintenant, et ce qui bloque
  attentes() {
    const S = this.S, l = []; for (const p of S.pieces) {
      const P = PIECES[p.t]; if (!P.staff.length || p.t === 'rech' || this.fxFermee(p)) continue; const n = this.lay.get(p.id).n, q = this.presents(p), d = p.deb || 0; let c = null;
      if (P.mach && p.us <= 0) c = { k: 'panne' }; else if (q) { const b = this.besoin(p); P.staff.forEach((r, i) => { const m = b[i] - S.staff.filter(s => s.pi === p.id && s.ri === i).length; if (m > 0 && !c) c = { k: 'staff', r: r.r, spec: r.spec, n: m, dispo: S.staff.some(s => s.role === r.r && (!r.spec || s.spec === r.spec)) }; }); if (!c && p.po.filter(a => a).length >= n) c = { k: 'plein' }; }
      l.push({ p, q, n, ch: p.q.length - q, moy: p.qm || 0, s: !q ? 0 : d < .12 ? Infinity : q * P.t / d + q / n * 3, c });
    }
    return l;
  }
  salir(p, c) { if (Math.random() < .0045 * (MALADIES[p.m].sale ? 6 : 1) * (this.fait('hygiene') ? .5 : 1) * (this.prop[c] ? .4 : 1)) { this.S.sale[c] = Math.min(3, (this.S.sale[c] || 0) + 1); this.emet('sale'); } }

  allure(r, id = r) { return (1 + this.pniv(r, 'v')) * (1 + this.bon(r, 'v')) * ((r.t === 'accueil' || r.t === 'consult') && this.fait('dossier') ? 1.25 : 1) * (r.t === 'hospi' && this.fait('ambulatoire') ? 1.5 : 1) * (1 + this.pcBonus(id)) * (1 + this.lbBonus(r.t, 'v')); }
  // Ce que vaut une pièce, équipe au complet : actes par jour, qualité (de 0 à 1), recette d'un acte, usure d'un acte. o : { niv, equ } pour essayer autre chose
  perf(p, o) {
    const S = this.S, r = { ...p, ...o, id: 'essai' }, P = PIECES[p.t], l = P.staff.map(q => { const a = S.staff.filter(s => s.role === q.r && (!q.spec || s.spec === q.spec)); return a.length ? a.reduce((t, s) => t + s.comp, 0) / a.length : 3; }), c = l.reduce((a, b) => a + b, 0) / l.length, net = this.netete(r); let q = null, k = null;
    if (P.cat === 'diag') { k = 'exam'; q = .82 + (c - 3) * .035 + (r.niv - 1) * .035 + net * .9; }
    else if (p.t === 'consult' || p.t === 'sau') { k = 'diag'; const m = Object.keys(MALADIES).filter(m => this.connue(m) && MALADIES[m].ex.length && !!MALADIES[m].urg === (p.t === 'sau')).map(m => borne((p.t === 'sau' ? .6 : 1) * (MALADIES[m].fac - 34) / 80, 0, .5)); if (m.length) q = m.reduce((a, b) => a + b, 0) / m.length + (c - 3) * .03 + net * .8 + (p.t === 'sau' ? .1 : 0); }
    else if (P.cat === 'soin' && p.t !== 'medint') { k = 'soin'; q = .81 + .034 * c + this.pniv(r, 'q') + net + this.svBonus(p.t, 'q') + (p.t === 'pharma' ? .04 : 0); }
    return { act: Math.min(1.9, ...l.map(c => .76 + .1 * c)) * this.allure(r, p) * this.lay.get(p.id).n * JOUR / P.t, k: q === null ? null : k, q: q === null ? 0 : borne(q, 0, .99), rec: P.tarif * 1.68 * S.prix * MODES[S.mode].rev * (1 + this.bon(r, 'tf') + this.pniv(r, 'tf') + this.svBonus(p.t, 'tf')), us: P.mach ? this.usure(r) / (1 + .25 * (r.niv - 1)) : 0, cf: this.bon(r, 'cf') + this.pniv(r, 'cf') };
  }
  equipMax(t) { return Object.fromEntries(Object.entries(EQUIP[t] || {}).map(([k, l]) => [k, l[3].length - 1])); } // la pièce la mieux équipée possible
  pasPiece(r, dt) {
    const P = PIECES[r.t]; if (!P.staff.length || r.t === 'rech') return; if (this.fxFermee(r)) { r.tx = 0; r.qm = (r.qm || 0) * (1 - Math.min(1, dt / 180)); return; } const L = this.lay.get(r.id), eq = r.eq_ = this.S.staff.filter(s => s.pi === r.id && s.la), bes = this.besoin(r); let tx = 9;
    P.staff.forEach((q, i) => { let v = 0, n = 0; for (const s of eq) if (s.ri === i) { n++; v += this.vit(s) * (q.aide && s.spec === q.aide ? 1.2 : 1); } tx = Math.min(tx, v / (r.t === 'accueil' ? Math.max(1, n) : bes[i])); });
    tx = Math.min(tx, 1.9) * this.allure(r) * (this.fxAide() === 1 ? 1.2 : 1);
    if (P.mach && r.us <= 0) tx = 0; if (r.rep_ && this.S.t - r.rep_ < 1) tx = 0; r.tx = tx;
    r.oc = r.oc === undefined ? 0 : r.oc + (r.po.filter(a => a).length / L.n - r.oc) * Math.min(1, dt / 240);
    const deb = tx * (r.t === 'accueil' ? eq.length : L.n); r.deb = r.deb === undefined ? deb : r.deb + (deb - r.deb) * Math.min(1, dt / 25); const qp = this.presents(r); r.qm = r.qm === undefined ? qp : r.qm + (qp - r.qm) * Math.min(1, dt / 180); // cadence et file moyennes, pour l'écran Attente
    if (tx > 0) for (let i = 0; i < L.postes.length && r.q.length; i++) if (!r.po[i] && (r.t !== 'accueil' || eq.some(s => s.sp === i))) {
      const pt = L.postes[i]; let k = -1, ks = 1e9; for (let j = 0; j < r.q.length; j++) { const a = this.id.get(r.q[j]); if (!a) { r.q.splice(j--, 1); continue; } if (a.e !== 'file') continue; if (a.urg) { if (k < 0 || !this.id.get(r.q[k]).urg || a.sante - (a.vip ? 40 : 0) < this.id.get(r.q[k]).sante - (this.id.get(r.q[k]).vip ? 40 : 0)) k = j; } else if (k < 0 || !this.id.get(r.q[k]).urg) {
        // on n'appelle pas quelqu'un qui est encore loin : la place resterait vide pendant son trajet. À attente égale, le plus proche passe d'abord
        const d = Math.hypot(a.x - pt.x, a.z - pt.z); if (a.ch.length && d > PROCHE) continue; const s = d * .47 - (a.da ? (this.S.t - a.da) * .4 : 0) - this.pcPasse(a, r); if (s < ks) { ks = s; k = j; }
      } }
      if (k < 0) break; const a = this.id.get(r.q[k]); r.q.splice(k, 1); this.leverSiege(a); a.vu = r.t; a.e = 'entre'; if (!this.prendre(a, r, i)) { this.quitterPoste(a); r.q.push(a.id); }
    }
    for (let i = 0; i < r.po.length; i++) if (r.po[i]) {
      const a = this.id.get(r.po[i]); if (!a || !a.pp || a.pp[0] !== r.id) { r.po[i] = 0; continue; } if (a.e !== 'soin') continue;
      if (P.cat === 'soin' || r.t === 'sau') a.sante = Math.min(100, a.sante + dt * (tx > 0 ? .8 : 0)); a.av += dt * tx / (a.crit && !a.crit.fin ? Math.min(11, P.t) : P.t * this.pcDuree(a, r) * this.lbDuree(a)); if (a.cx && a.av >= a.cx) { this.pcComplique(a, r); continue; } if (a.av >= 1) this.acte(a, r, eq);
    }
  }

  // --- Recherche, objectifs, événements --------------------------------------------
  rechOk(k) { const q = RECHERCHES[k]; return !this.fait(k) && this.S.niv >= q.niv && q.pre.every(p => this.fait(p)); }
  lancer(k) { if (!this.rechOk(k)) return false; this.S.rech.cours = k; this.tAff = 0; return true; }
  chercher(v) { const q = this.S.rech; if (!q.cours) return; if (!RECHERCHES[q.cours]) return this.lbChercher(v); q.av[q.cours] = (q.av[q.cours] || 0) + v; if (q.av[q.cours] < RECHERCHES[q.cours].cout) return; const k = q.cours; q.faits.push(k); q.cours = null; this.log('bon', 'Recherche terminée : ' + RECHERCHES[k].nom); this.rep(8); this.garantir(); this.emet('trouve', k); this.buts(); }
  debitRech(sans) { let v = 0; for (const s of this.S.staff) if (!(sans && s.vac === 3) && s.pi && s.la && this.id.get(s.pi).t === 'rech') v += this.apportRech(s, this.bonusLabo(this.id.get(s.pi))); return v; }
  // Recherche : en points par seconde. La compétence compte beaucoup plus qu'aux soins (niveau 1 : 0,7 ; niveau 3 : 1,1 ; niveau 5 : 1,5).
  apportRech(s, labo = 1, comp = s.comp) { return (.5 + .2 * comp) * .62 * this.forme(s) * labo * (s.vac === 3 ? .5 : 1) * (1 + this.pjEffet('rech')); }
  bonusLabo(p, niv = p.niv, v = this.bon(p, 'v')) { return (1 + v) * (1 + .1 * (niv - 1)); }
  chercheurs() { return this.S.staff.filter(s => s.spec === 'rch' && !(s.fixe && s.fixe !== 'rech')); }
  placesRech(f) { return this.S.pieces.filter(p => p.t === 'rech').flatMap(p => Array(this.lay.get(p.id).n).fill(f ? f(p) : this.bonusLabo(p))).sort((a, b) => b - a); } // une entrée par poste : le bonus de son laboratoire
  potentielRech(l = this.chercheurs().map(s => [s, s.comp]), places = this.placesRech()) { return [...l].map(([s, c]) => this.apportRech(s, 1, c)).sort((a, b) => b - a).slice(0, places.length).reduce((t, v, i) => t + v * places[i], 0); } // quand tout le monde est à son poste
  presenceRech() { return this.S.rech.pres ?? .8; } // part du temps réellement passée à la paillasse (repos, repas, trajets)
  leviersRech() { // ce qui accélérerait la recherche, et de combien
    const S = this.S, ch = this.chercheurs(), l = ch.map(s => [s, s.comp]), pl = this.placesRech(), base = this.potentielRech(l, pl), pr = this.presenceRech(), r = [], aj = (k, o, v) => { if ((v - base) * pr * JOUR > .05) r.push({ k, ...o, gain: (v - base) * pr, total: v * pr }); };
    if (ch.length < pl.length) { const c = S.cand.filter(s => s.spec === 'rch').sort((a, b) => b.comp - a.comp)[0] || { comp: 3, tr: [], en: 100, mo: 72, moyen: 1 }; aj('recrute', { s: c, libres: pl.length - ch.length }, this.potentielRech([...l, [c, c.comp]], pl)); }
    else { const n = Math.max(1.1, ...pl), c = { comp: 3, tr: [], en: 100, mo: 72 }; aj('place', {}, this.potentielRech([...l, [c, 3]], [...pl, n > 1.1 ? 1 : n])); }
    const f = ch.filter(s => s.comp < 5 && !s.form).sort((a, b) => a.comp - b.comp)[0]; if (f) aj('forme', { s: f }, this.potentielRech(l.map(([s, c]) => [s, s === f ? c + 1 : c]), pl));
    for (const p of S.pieces) if (p.t === 'rech') {
      if (this.peutNiveau(p)) aj('niveau', { p }, this.potentielRech(l, this.placesRech(q => this.bonusLabo(q, q.niv + (q === p ? 1 : 0)))));
      let m = null; for (const k in EQUIP.rech) EQUIP.rech[k][3].forEach(([nom, , , e], i) => { const a = this.installe(p, k), d = (e.v || 0) - (a < 0 ? 0 : EQUIP.rech[k][3][a][3].v || 0), c = this.coutEquip(p, k, i); if (d > 0 && this.equipOuvert(p, k, i) && (!m || d / Math.max(200, c) > m.d / Math.max(200, m.c))) m = { p, kl: k, i, nom, d, c }; });
      if (m) aj('equipe', m, this.potentielRech(l, this.placesRech(q => this.bonusLabo(q, q.niv, this.bon(q, 'v') + (q === p ? m.d : 0)))));
    }
    return r.sort((a, b) => b.gain - a.gain);
  }
  buts() { const S = this.S; if (S.fini) return; const n = NIVEAUX[S.niv - 1]; if (!n.but.every(b => { const [a, t] = b.f(this); return a >= t; })) return; this.gain(n.prime, 'primes', null, 'certif'); this.rep(12); if (n.fin) S.fini = true; else { S.niv++; } this.garantir(); this.emet('niveau', n); }
  repondre(i) { // choix d'un événement ou d'un plan blanc
    const S = this.S, A = S.att; if (!A) return ''; S.att = null;
    if (A.type === 'ev') { const c = EVENEMENTS.find(e => e.id === A.id).ch[i]; return c.f(this) || c.s; }
    if (A.type === 'crise') return this.fxPreparer(i);
    if (A.type === 'crit') return this.critRepondre(A, i);
    if (A.type === 'gros') { if (i) this.rep(-3); else if (S.smur) this.lancerGros(A); return ''; }
    if (A.type === 'plan') {
      if (i) { this.rep(-6); return ''; } const n = A.n; S.plan = { nom: A.nom, fin: S.t + A.duree, duree: A.duree, prime: A.prime, n, ok: 0, ko: 0, reste: A.mal, tp: 0 }; this.emet('sirene'); return '';
    } return '';
  }
  ampleur(o) { // tire une ampleur, jamais deux fois de suite la même au-dessus de la plus petite
    const l = AMPLEURS.map((a, i) => [i, this.S.niv >= (a.niv || 0) && (!i || i !== o.amp) ? a.p : 0]); let x = Math.random() * l.reduce((t, a) => t + a[1], 0); return o.amp = (l.find(a => a[1] && (x -= a[1]) < 0) || l[0])[0];
  }
  victimes(mal, n) { const w = mal.map(() => alea(.3, 1.8)), t = w.reduce((a, b) => a + b, 0); return Array.from({ length: n }, () => { let x = Math.random() * t; return mal[Math.max(0, w.findIndex(v => (x -= v) < 0))]; }); } // chaque événement a son mélange de blessures
  proposerPlan() {
    const S = this.S, s = this.saison(), l = PB.filter(p => p.niv <= S.niv && (p.sais === undefined || p.sais === s) && p.nom !== S.proch.pnom), P = pris(l), mal = P.mal.filter(k => this.connue(k) && MALADIES[k].soin.every(t => this.nbPieces(t)));
    if (!mal.length) return; S.proch.pnom = P.nom; const amp = this.ampleur(S.proch), n = Math.max(3, Math.round((2.8 + S.niv * 1.3) * alea(...AMPLEURS[amp].pl) * (P.gros ? 1.3 : 1))), duree = Math.round((95 + n * 7) * (this.fait('samu') ? 1.4 : 1));
    S.att = { type: 'plan', nom: P.nom, d: P.d, amp, n, mal: this.victimes(mal, n), duree, prime: Math.round((900 + S.niv * 260) * n / 100) * 100 }; this.emet('attente', S.att);
  }
  suiviPlan(p, ok) { const P = this.S.plan; if (!P) return; if (ok) P.ok++; else P.ko++; if (P.ok + P.ko >= P.n) this.finPlan(); }
  finPlan() {
    const S = this.S, P = S.plan; S.plan = null; for (const p of S.pat) p.plan = false; const q = P.ok / P.n, ok = q >= .75; if (ok) { const v = Math.round(P.prime * q); this.gain(v, 'primes', null, 'plan'); this.rep(10 + P.n); S.st.plansOk++; P.recu = v; } else { this.rep(-10); S.st.plansKo++; }
    this.emet('finplan', P, ok); this.buts();
  }
  pas(dt) {
    const S = this.S; if (S.att) return; S.t += dt; this._hyg = this._hyg === undefined || (this._th = (this._th || 0) - dt) < 0 ? (this._th = 2, this.hygiene()) : this._hyg;
    if ((this.tAff -= dt) <= 0) { this.tAff = .5; this.affecter(); this.mesurer(); }
    for (const s of [...S.staff]) this.pasStaff(s, dt); for (const r of S.pieces) this.pasPiece(r, dt); for (const p of [...S.pat]) this.pasPatient(p, dt);
    let sorti = false; for (const p of S.pat) if (p.e === 'sorti') { this.quitterFile(p); this.id.delete(p.id); sorti = true; } if (sorti) S.pat = S.pat.filter(p => p.e !== 'sorti');
    const v = this.debitRech(); if (S.rech.cours) { const m = this.potentielRech(); if (m > 0) S.rech.pres = this.presenceRech() + (Math.min(1, this.debitRech(true) / m) - this.presenceRech()) * dt / (15 * JOUR); S.rech.aid = (S.rech.aid || 0) + (v - this.debitRech(true) - (S.rech.aid || 0)) * Math.min(1, dt / (5 * JOUR)); } if (v) this.chercher(v * dt); this.lbPas(dt); const q = S.proch;
    this.pasFlux(dt); if ((q.arr -= dt * this.debit() * this.affluence() / JOUR) <= 0) { q.arr = alea(.6, 1.4); if (S.pat.length < 190) this.arrivee(this.tirer(this.poids(false))); }
    for (const w of S.vagues) if (this.ouvert() && Math.random() < dt / JOUR * 1.5) this.arrivee(w.m); S.vagues = S.vagues.filter(w => w.fin > S.t);
    const sau = this.nbPieces('sau');
    if (sau && !S.ferme && S.t > q.amb) { q.amb = S.t + JOUR / (.1 + S.niv * .075) * alea(.6, 1.4) * (1.4 - S.rep / 1600) / (S.scen ? this.scen().amb || 1 : 1); this.arrivee(this.tirer(this.poids(true)), true); this.emet('ambulance'); }
    if (S.smur) this.pasSmur(dt); if (S.scen) this.pasScen(dt);
    if (S.plan) { const P = S.plan; if (P.reste.length && (P.tp -= dt) < 0) { P.tp = 2.2; const m = P.reste.pop(); if (!(P.reste.length % 3 === 1 && this.visite && this.visite(m, true))) { this.arrivee(m, true, true); this.emet('ambulance'); } } if (S.t > P.fin) { P.ko = P.n - P.ok; this.finPlan(); } }
    if (sau && S.t > q.plan && !this.fxCrise() && !S.plan && !S.att && !(S.smur && S.smur.gros) && !S.ferme) { q.plan = S.t + alea(1.5, 2.6) * MOIS; this.proposerPlan(); }
    if (S.t > q.ev && !S.att && !S.plan && S.pieces.length > 3) { q.ev = S.t + alea(.8, 1.5) * MOIS; const s = this.saison(), l = EVENEMENTS.filter(e => e.niv <= S.niv && !(S.vus[e.id] > S.t) && (e.sais === undefined || e.sais === s) && (!e.si || e.si(this))); if (l.length) { const e = pris(l); S.vus[e.id] = S.t + 7 * MOIS; S.att = { type: 'ev', id: e.id }; this.emet('attente', S.att); } }
    if (S.t > q.cand) this.candidats();
    if (Math.floor(S.t / MOIS) !== Math.floor((S.t - dt) / MOIS)) this.finMois();
  }
  // Ce qui mérite l'attention du joueur, par ordre d'importance.
  conseils() {
    const S = this.S, l = [], ef = this.effectifs(), nb = r => S.staff.filter(s => s.role === r).length, aj = (p, t, go) => l.push({ p, t, go });
    for (const r of S.pieces) if (PIECES[r.t].mach && r.us <= 0) aj(95, PIECES[r.t].nom + ' en panne' + (nb('tec') ? '' : ' : recrutez un agent technique'), nb('tec') ? { piece: r.id } : { staff: 'tec' });
    const vus = new Set(); for (const r of S.pieces) { if (this.fxFermee(r)) continue; const P = PIECES[r.t]; P.staff.forEach((q, i) => { const k = q.r + (q.spec || ''); if (vus.has(k) || S.staff.some(s => s.pi === r.id && s.ri === i)) return; if (r.t === 'rech' && !S.rech.cours && S.staff.some(s => s.spec === 'rch')) return; const dispo = S.staff.filter(s => s.role === q.r && (!q.spec || s.spec === q.spec)); const eq = ef.find(e => e.k === (q.spec ? 'med:' + q.spec : q.r)); if (dispo.length && !(eq && eq.etat !== 'mesure' ? eq.etat === 'manque' : r.q.length > 2)) return; vus.add(k); aj(dispo.length ? 60 : 90, P.nom + (dispo.length ? ' : équipe débordée, recrutez ' : ' : il manque ') + (q.spec ? 'un·e ' + SPECS[q.spec].nom.toLowerCase() : { med: 'un médecin', inf: 'un·e infirmier·ère', acc: 'un agent d’accueil' }[q.r]), { staff: q.r }); }); }
    if (S.niv > 1 || S.st.gueris > 5) { if (!nb('tec')) aj(50, 'Personne pour nettoyer et réparer', { staff: 'tec' }); if (!this.nbPieces('wc')) aj(45, 'Les patients réclament des toilettes', { batir: 'wc' }); if (!this.nbPieces('repos')) aj(48, 'Le personnel n’a pas de salle de repos', { batir: 'repos' }); if (S.objets.filter(o => o.t === 'banc').length < 2) aj(40, 'Ajoutez des bancs près des files d’attente', { batir: 'banc' }); if (!S.objets.some(o => o.t === 'distrib')) aj(28, 'Rien à boire pour les patients', { batir: 'distrib' }); }
    for (const t in S.manque) if (S.manque[t] >= 2 && PIECES[t] && this.debloque(t) && !this.nbPieces(t)) aj(55 + Math.min(20, S.manque[t]), PIECES[t].nom + ' : ' + Math.floor(S.manque[t]) + ' patients transférés faute de salle', { batir: t });
    for (const r of S.pieces) if (this.presents(r) > 5 + this.lay.get(r.id).n) aj(52 + this.presents(r), 'Longue file : ' + PIECES[r.t].nom.toLowerCase() + ', ' + this.presents(r) + ' en attente' + (S.pieces.some(q => q.t === r.t && q.cl) ? ', rouvrez une salle' : ''), S.pieces.some(q => q.t === r.t && q.cl) ? { flux: 1 } : { piece: r.id });
    const va = this.fxAnnoncee(); if (va) aj(51, `${FLUX.VAGUES[va.k].nom} dans ${Math.max(1, Math.ceil((va.deb - S.t) / JOUR))} j`, { flux: 1 }); if (S.pj.att) aj(66, 'Grand projet : lancez l’étape suivante', { buts: 'proj' }); else if (S.pj.k && !S.pj.ok) aj(64, 'Grand projet en pause : une condition n’est plus tenue', { buts: 'proj' }); else if (!S.pj.k && S.niv > 2) { const l = this.pjListe().find(p => p.ok && S.cash > p.P.prix[0] * 2); if (l) aj(44, 'Projet possible : ' + l.P.nom, { buts: 'proj' }); }
    if (S.niv > 1 && !S.pc.lu && S.st.gueris > 120) aj(71, 'Nouveau : le parcours des patients', { flux: 'par' }); if (!S.eq3) { const p = S.pieces.find(p => p.niv > 2 && this.aNiveaux(p.t) && Object.entries(EQUIP[p.t]).some(([k, l]) => l[3].some((m, i) => m[4] && this.installe(p, k) !== i && this.equipOuvert(p, k, i)))); if (p) aj(70, 'Niveau 3 : nouvel équipement disponible', { piece: p.id }); } if (this.debloque('medint') && !this.nbPieces('medint') && this.pcStat().ret > 22) aj(47, 'Beaucoup de retours chez le médecin : pensez à la médecine interne', { batir: 'medint' });
    const vi = this.lbTravail() && this.lbVirus(); if (vi && S.rech.cours !== 'v:' + vi.k) aj(83, `${FLUX.VAGUES[vi.k].nom} : étudiez le virus`, { rech: 1 }); if (this.nbPieces('rech') && !S.rech.cours && this.lbPossible()) aj(70, Object.keys(RECHERCHES).some(k => this.rechOk(k)) ? 'Aucune recherche en cours' : 'Laboratoire libre : lancez une étude', { rech: S.lab.et ? 'pro' : 1 });
    if (this.hygiene() < 55) aj(58, 'Hygiène insuffisante', { staff: 'tec' }); if (S.cash < 0) aj(88, 'Trésorerie négative', { fin: 1 }); if (this.moralMoyen() < 45) aj(57, 'Le moral du personnel est bas', { equipe: 1 });
    if (S.smur) { const na = S.smur.app.length; if (S.smur.gros && !S.smur.auto && !S.smur.gros.tout) aj(90, S.smur.gros.nom + ' : des victimes attendent', { smur: 1 }); else if (na && !S.smur.auto) aj(82, na > 1 ? na + ' missions en attente' : { prim: 'Un appel d’urgence en attente', sec: 'Une demande de transfert vers vous', sort: 'Un patient attend son transfert', spe: 'Une mission spéciale vous est proposée' }[S.smur.app[0].k], { smur: 1 }); } else if (!S.vuSmur && this.smurOuvrable && this.smurOuvrable() && S.cash > 60000) aj(72, 'Nouveau : créez votre service d’ambulances', { smur: 1 });
    return l.sort((a, b) => b.p - a.p);
  }
  sauver() { return JSON.stringify(this.S, (k, v) => k.endsWith('_') && k !== 'ch_' ? undefined : v); }
}
R.MOTEUR = { creer, Jeu, W, H, DX, DZ, id, cx, cz, borne, SEUIL };
})(typeof window !== 'undefined' ? window : globalThis);
