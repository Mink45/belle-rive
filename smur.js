// Service pré-hospitalier (SMUR) : appels, ambulances, hélicoptères. Règles seulement, l'affichage est dans vue.js et jeu.js.
// Tout l'état tient dans S.smur (JSON). Les distances sont en unités de la carte de la ville (360 × 230).
(function (R) {
'use strict';
const { MOIS, MALADIES, PRENOMS, NOMS, MODES } = D, { Jeu, borne, id } = MOTEUR;
const alea = (a, b) => a + Math.random() * (b - a), pris = l => l[Math.floor(Math.random() * l.length)];

// --- La ville. r : route depuis l'hôpital. p : fréquence des appels.
const HOP = [150, 140];
const LIEUX = [
  { nom: 'Vieille ville', p: 5, r: [[148, 112], [118, 104]] }, { nom: 'Place du Marché', p: 5, r: [[192, 113]] }, { nom: 'Les Quais', p: 4, r: [[96, 143]] },
  { nom: 'Gare centrale', p: 4, r: [[202, 137], [206, 168]] }, { nom: 'Quartier nord', p: 4, r: [[146, 90], [150, 52]] }, { nom: 'Lycée Pasteur', p: 3, r: [[146, 90], [92, 80]] },
  { nom: 'Zone industrielle', p: 3, r: [[202, 137], [252, 134], [272, 113]] }, { nom: 'Port de plaisance', p: 3, r: [[96, 143], [58, 146], [26, 149]] }, { nom: 'Rive sud', p: 3, r: [[202, 137], [206, 176], [218, 210]] },
  { nom: 'Forêt des Pins', p: 2, r: [[146, 90], [150, 52], [138, 14]] }, { nom: 'Autoroute', p: 3, r: [[192, 113], [215, 98], [252, 58], [304, 30]] },
  { nom: 'Saint-Aubin', p: 2, r: [[146, 90], [92, 80], [50, 50], [22, 20]] }, { nom: 'Col des Crêtes', p: 2, r: [[202, 137], [252, 134], [286, 100], [330, 82], [346, 40]] },
];
for (const l of LIEUX) { l.r = [HOP, ...l.r]; l.d = 0; for (let i = 1; i < l.r.length; i++) l.d += Math.hypot(l.r[i][0] - l.r[i - 1][0], l.r[i][1] - l.r[i - 1][1]); const f = l.r[l.r.length - 1]; l.x = f[0]; l.y = f[1]; l.vol = Math.hypot(l.x - HOP[0], l.y - HOP[1]); }

// Ce que dit la personne qui appelle. vite : le bloc ou le scanner presse, mieux vaut rouler que rester sur place.
const MOTIFS = {
  deshy: ['Malaise, grande faiblesse'], anaph: ['Gorge qui gonfle après une piqûre'], asthmeg: ['Crise d’asthme, n’arrive plus à parler'], plaie: ['Plaie qui saigne beaucoup', 1], trauma: ['Chute, jambe déformée'],
  monox: ['Maux de tête, chauffage en panne'], peritonite: ['Ventre dur, douleur intense', 1], embolie: ['Essoufflement brutal'], naisurg: ['Contractions toutes les deux minutes', 1], mening: ['Fièvre, nuque raide'],
  infarctus: ['Douleur dans la poitrine'], septi: ['Fièvre et confusion'], polytrau: ['Accident grave, victime coincée', 1], avc: ['Visage paralysé, ne parle plus', 1],
};
// v : vitesse. soin : qualité des soins sur place. mois : équipage. niv : certification requise.
const VEHICULES = {
  amb: [
    { nom: 'Ambulance de secours', prix: 26000, v: 6.5, soin: .55, mois: 5200, niv: 3, d: 'Fiable et simple. Idéale pour débuter.' },
    { nom: 'Ambulance de réanimation', prix: 24000, v: 7.4, soin: .8, mois: 6200, niv: 4, d: 'Médecin à bord, soins intensifs pendant le trajet.' },
    { nom: 'Unité mobile avancée', prix: 40000, v: 8.6, soin: 1, mois: 7400, niv: 5, d: 'La plus rapide, avec le matériel d’une salle de réanimation.' } ],
  hel: [
    { nom: 'Hélicoptère léger', prix: 165000, v: 21, soin: .8, mois: 15000, niv: 4, d: 'Trois fois plus rapide, sans détour. Cloué au sol par le brouillard.' },
    { nom: 'Hélicoptère lourd', prix: 120000, v: 26, soin: 1, mois: 19000, niv: 5, d: 'Vole par tous les temps, plus vite et mieux équipé.' } ],
};
const MATERIEL = {
  gps: { nom: 'Guidage en temps réel', ic: 'eclair', coul: 0xb97a0e, prix: 5000, d: 'Trajets 15 % plus rapides' },
  respi: { nom: 'Respirateur et moniteur', ic: 'coeur', coul: 0xc05a78, prix: 6500, d: 'Patient stabilisé 40 % plus vite' },
  echo: { nom: 'Échographe portable', ic: 'oeil', coul: 0x2f7fb5, prix: 8000, d: 'Diagnostic déjà avancé à l’arrivée' },
};
const BASE = { prix: 18000, niv: 3 }, PLACES = [null, { prix: 14000, niv: 3 }, { prix: 24000, niv: 4 }, { prix: 36000, niv: 5 }], HELI = { prix: 48000, niv: 4 };
const ATTENTE = 36, DEPOT = 5, REMISE = 7, SOIN = 10, POSE = 6;

Object.assign(Jeu.prototype, {
  // --- Achats -----------------------------------------------------------------
  smurOuvrable() { return this.S.niv >= BASE.niv && this.nbPieces('sau') > 0; },
  acheterBase() { const S = this.S; if (S.smur || !this.smurOuvrable() || S.cash < BASE.prix) return false; this.gain(-BASE.prix, 'travaux', null, 'smur'); S.smur = { places: 1, heli: 0, veh: [], app: [], auto: false, proch: S.t + 6, trans: 0, vis: null, brume: 0, meteo: S.t + MOIS, st: { n: 0, rates: 0, sante: 0, delai: 0, trans: 0 } }; this.refaireSmur(); return true; },
  acheterPlace() { const q = this.S.smur, p = q && PLACES[q.places]; if (!p || this.S.niv < p.niv || this.S.cash < p.prix) return false; this.gain(-p.prix, 'travaux', null, 'smur'); q.places++; this.refaireSmur(); return true; },
  acheterHeli() { const q = this.S.smur; if (!q || q.heli || this.S.niv < HELI.niv || this.S.cash < HELI.prix) return false; this.gain(-HELI.prix, 'travaux', null, 'smur'); q.heli = 1; q.trans = this.S.t + 25; this.refaireSmur(); return true; },
  peutVehicule(t) { const q = this.S.smur; if (!q || this.S.niv < VEHICULES[t][0].niv) return false; const n = q.veh.filter(v => v.t === t).length; return t === 'amb' ? n < q.places : !!q.heli && !n && this.fait('heliporte'); },
  acheterVehicule(t) {
    const q = this.S.smur, m = VEHICULES[t][0]; if (!this.peutVehicule(t) || this.S.cash < m.prix) return null; this.gain(-m.prix, 'travaux', null, 'smur');
    const pl = t === 'hel' ? 0 : [0, 1, 2, 3].find(i => !q.veh.some(v => v.t === 'amb' && v.pl === i)), v = { id: this.nid(), t, pl, mod: 1, eq: [], e: 'base', t0: this.S.t, d: 0, c: null, n: 0 }; q.veh.push(v); this.emet('smur'); this.emet('bati', v); return v;
  },
  ameliorer(v) { const m = VEHICULES[v.t][v.mod]; if (!m || this.S.niv < m.niv || this.S.cash < m.prix || v.e !== 'base') return false; this.gain(-m.prix, 'travaux', null, 'smur'); v.mod++; this.emet('smur'); this.emet('bati', v); return true; },
  prixMateriel(v, k) { return MATERIEL[k].prix * (v.t === 'hel' ? 2 : 1); },
  materiel(v, k) { const c = this.prixMateriel(v, k); if (v.eq.includes(k) || this.S.cash < c) return false; this.gain(-c, 'travaux', null, 'smur'); v.eq.push(k); this.emet('bati', v); return true; },
  valeurVehicule(v) { return Math.round((VEHICULES[v.t].slice(0, v.mod).reduce((t, m) => t + m.prix, 0) + v.eq.reduce((t, k) => t + this.prixMateriel(v, k), 0)) * .5); },
  vendreVehicule(v) { if (v.e !== 'base') return false; const q = this.S.smur; this.gain(this.valeurVehicule(v), 'primes', null, 'vente'); q.veh = q.veh.filter(a => a !== v); this.emet('smur'); return true; },
  equipages() { const q = this.S.smur; return q ? q.veh.reduce((t, v) => t + VEHICULES[v.t][v.mod - 1].mois, 0) : 0; },
  refaireSmur() { // le garage occupe le trottoir : on écarte les passants avant de recalculer les chemins
    for (const a of [...this.S.pat, ...this.S.staff]) if (a.z >= 37 && a.x < 20) { a.z = 36.5; } this.refaire(); this.emet('smur'); this.emet('bati', null);
  },

  // --- Interventions ------------------------------------------------------------
  modele(v) { return VEHICULES[v.t][v.mod - 1]; },
  trajet(v, l) { return (v.t === 'hel' ? LIEUX[l].vol : LIEUX[l].d) / this.modele(v).v * (v.eq.includes('gps') ? .85 : 1) + (v.t === 'hel' ? 5 : 2); },
  auSol(v) { return v.t === 'hel' && v.mod < 2 && this.S.t < this.S.smur.brume; },
  libre(v) { return v.e === 'base' && !this.auSol(v); },
  appel() {
    const q = this.S.smur, l = this.poids(true); if (!l.length) return; const pris2 = new Set([...q.app, ...q.veh.map(v => v.c).filter(Boolean)].map(a => a.l)), lib = LIEUX.map((a, i) => [i, a.p]).filter(([i]) => !pris2.has(i)); if (!lib.length) return;
    const m = this.tirer(l), M = MALADIES[m], f = Math.random() < .5 || !!M.bebe, age = M.enf ? alea(1, 15) : M.bebe ? alea(20, 41) : M.vieux ? alea(58, 90) : alea(6, 85);
    const a = { id: this.nid(), m, l: +this.tirer(lib), t: this.S.t, exp: this.S.t + ATTENTE, s: alea(64, 88), age: Math.floor(age), f }; q.app.push(a); this.emet('appel', a); return a;
  },
  envoyer(v, a) {
    const q = this.S.smur, S = this.S; if (!q || !this.libre(v) || !q.app.includes(a)) return false; q.app = q.app.filter(b => b !== a);
    a.vif = S.t - a.t < 8; v.c = a; a.q = 0; this.phase(v, 'aller', this.trajet(v, a.l)); this.gain(-Math.round(v.t === 'hel' ? 420 + LIEUX[a.l].vol * 3 : 60 + LIEUX[a.l].d * .9), 'smur', null, 'route'); this.emet('depart', v); return true;
  },
  phase(v, e, d) { v.e = e; v.t0 = this.S.t; v.d = d; },
  dureeSoin(v) { return SOIN / (.55 + .45 * this.modele(v).soin) / (v.eq.includes('respi') ? 1.4 : 1); },
  partirVite(v) { if (v.e !== 'place') return false; this.phase(v, 'retour', this.trajet(v, v.c.l)); return true; }, // on charge et on roule
  saturees() { let u = 0, n = 0; for (const p of this.S.pieces) if (p.t === 'sau') { n += this.lay.get(p.id).n; u += p.q.length + p.po.filter(a => a).length; } return u > n * 1.6; },
  // Santé du patient : baisse avant l'équipe, remonte avec les soins, baisse moins vite s'il est stabilisé.
  pasSmur(dt) {
    const S = this.S, q = S.smur; if (!q) return; const md = MODES[S.mode].grav, actif = this.nbPieces('sau') && !S.ferme;
    if (S.t > q.meteo) { q.meteo = S.t + alea(1, 2.4) * MOIS; const s = this.saison(); if (Math.random() < (s === 3 || s === 2 ? .8 : .35)) { q.brume = S.t + alea(28, 50); if (q.heli) this.log('mal', 'Brouillard : hélicoptère léger au sol', { x: 3, z: 38 }); } }
    if (actif && q.veh.length && S.t > q.proch && q.app.length < 4) { q.proch = S.t + MOIS / (4.5 + 1.9 * S.niv + 1.6 * q.veh.length + (this.fait('samu') ? 2 : 0)) * alea(.55, 1.45); if (S.pat.length < 190) this.appel(); }
    for (const a of q.app) a.s = Math.max(14, a.s - MALADIES[a.m].grav * md * .42 * dt);
    if (q.app.some(a => S.t > a.exp)) { for (const a of q.app) if (S.t > a.exp) { q.st.rates++; if (q.veh.some(v => this.libre(v))) this.rep(-.3); this.emet('rate', a); } q.app = q.app.filter(a => S.t <= a.exp); }
    if (q.auto && !this.saturees()) for (const a of q.app) if (S.t - a.t > 9) { // la régulation automatique attend d'avoir fait le tri
      const l = q.veh.filter(v => this.libre(v)).map(v => [this.trajet(v, a.l) + (v.t === 'hel' && LIEUX[a.l].d < 130 ? 60 : 0), v]).sort((x, y) => x[0] - y[0])[0]; if (l) { this.envoyer(l[1], a); break; } }
    for (const v of q.veh) {
      const a = v.c, M = a && MALADIES[a.m], fin = S.t >= v.t0 + v.d;
      if (v.e === 'aller') { a.s = Math.max(14, a.s - M.grav * md * .42 * dt); if (fin) { q.st.delai += S.t - a.t; this.phase(v, 'place', this.dureeSoin(v)); this.emet('place', v); } }
      else if (v.e === 'place') { const k = dt / v.d, soin = this.modele(v).soin, lent = MOTIFS[a.m][1]; a.q = Math.min(1, a.q + k); a.s = Math.min(98, a.s + k * 26 * soin * (lent ? .35 : 1) - (lent ? M.grav * md * .5 * dt : 0)); if (fin) this.phase(v, 'retour', this.trajet(v, a.l)); }
      else if (v.e === 'retour') { a.s = Math.max(10, a.s - M.grav * md * .4 * (1 - .75 * a.q * this.modele(v).soin) * dt); if (fin) this.deposer(v); }
      else if (v.e === 'depot') { if (fin) this.phase(v, 'remise', REMISE); }
      else if (v.e === 'remise' && fin) { v.c = null; this.phase(v, 'base', 0); }
    }
    this.pasTransferts(actif);
  },
  forfait(v, a) { return Math.round((v.t === 'hel' ? 1500 + LIEUX[a.l].d * 6 : 520 + LIEUX[a.l].d * 5.2) * MODES[this.S.mode].rev * (1 + .3 * (v.mod - 1)) * (a.vif ? 1.25 : 1)); }, // un véhicule mieux équipé est mieux financé
  quai(v) { return v.t === 'hel' ? { x: 1, z: 38.4 } : { x: 37.6 + v.pl * 3, z: 39.4 }; }, // où le brancard descend
  deposer(v) {
    const q = this.S.smur, a = v.c, o = this.quai(v); this.phase(v, 'depot', DEPOT); v.n++; q.st.n++; q.st.sante += a.s; this.gain(this.forfait(v, a), 'secours', { x: o.x, z: o.z }, v.t); this.rep(.3 + .6 * a.q * this.modele(v).soin);
    this.arrivee(a.m, true, false, { x: o.x, z: o.z, sante: a.s, stabq: a.q * this.modele(v).soin, pre: v.eq.includes('echo') ? 20 : 0, smur: v.t, age: a.age, f: a.f }); this.emet('depot', v);
  },
  // Hélistation : le SAMU régional confie des cas graves, et une partie des victimes d'un plan blanc.
  pasTransferts(actif) {
    const S = this.S, q = S.smur; if (!q.heli) return;
    if (!q.vis && actif && S.t > q.trans) { q.trans = S.t + alea(.45, .95) * MOIS; const l = this.poids(true).filter(([k]) => MALADIES[k].grav >= .5); if (S.t > q.brume && l.length && !this.saturees()) this.visite(this.tirer(l), false); }
    if (q.vis && !q.vis.ok && S.t > q.vis.t0 + POSE + .6) {
      const w = q.vis; w.ok = 1; q.st.trans++; const p = this.arrivee(w.m, true, w.plan, { x: 5.6, z: 38.4, sante: alea(56, 76), stabq: .8, pre: 14, smur: 'vis' }); if (!w.plan) { this.gain(Math.round(2100 * MODES[S.mode].rev), 'secours', { x: 4, z: 38 }, 'trans'); this.log('bon', 'Transfert héliporté : ' + MALADIES[w.m].nom.toLowerCase(), p); }
    }
    if (q.vis && S.t > q.vis.t0 + POSE * 2 + 6) q.vis = null;
  },
  visite(m, plan) { const q = this.S.smur; if (!q || !q.heli || q.vis) return false; q.vis = { m, plan, t0: this.S.t, ok: 0 }; this.emet('helico'); return true; },
});
R.SMUR = { HOP, LIEUX, MOTIFS, VEHICULES, MATERIEL, BASE, PLACES, HELI, ATTENTE, POSE, DEPOT, REMISE };
})(typeof window !== 'undefined' ? window : globalThis);
