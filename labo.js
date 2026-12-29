// Laboratoire : ce que les chercheurs font en plus des recherches. Études cliniques, programmes d'excellence, virus à étudier, publications. Aucun affichage ici.
(function (R) {
'use strict';
const { MALADIES, PIECES, RECHERCHES, JOUR, MOIS } = D, Jeu = MOTEUR.Jeu, { borne } = MOTEUR, { SERVICES, SV, VAGUES } = FLUX, pris = l => l[Math.floor(Math.random() * l.length)];

const NIV = 4, NIVV = 3; // niveaux où s'ouvrent les études et programmes, et l'étude des virus
// Études : c, points de recherche ; pr, financement ; rep, réputation ; mo, durée d'inclusion visée en mois
const GRADES = [null, { nom: 'Locale', c: 350, pr: 16000, rep: 6, mo: 1.2 }, { nom: 'Nationale', c: 900, pr: 44000, rep: 12, mo: 1.9 }, { nom: 'Internationale', c: 1800, pr: 95000, rep: 22, mo: 2.8 }];
const SUJETS = { // si : soins concernés par ce sujet, tous sinon
  molec: { nom: 'nouveau médicament', si: ['pharma', 'hospi', 'onco', 'rea'] }, court: { nom: 'traitement plus court', si: ['hospi', 'onco', 'dialyse', 'psy', 'medint'] }, relais: { nom: 'retour plus rapide à domicile', si: ['hospi', 'mater', 'bloc'] }, geste: { nom: 'opération moins lourde', si: ['bloc', 'cathe'] },
  reed: { nom: 'reprise en douceur', si: ['kine', 'platre', 'soins'] }, depist: { nom: 'dépistage plus précoce', ex: 1 }, suivi: { nom: 'meilleur suivi des patients' },
};
const ISSUES = [{ nom: 'Résultat modeste', x: .6 }, { nom: 'Résultat solide', x: 1 }, { nom: 'Résultat remarquable', x: 1.5 }];
// Programmes d'excellence : cinq paliers par service. ef, gain par palier : v vitesse, q soins, net examens, tf tarifs, sa santé rendue
const PROG = {
  consult: { nom: 'Accueil sans attente', ef: { v: .03 } }, soins: { nom: 'Soins de proximité', ef: { q: .008, v: .02 } }, exam: { nom: 'Imagerie de précision', ef: { net: .02, v: .02 } }, hospi: { nom: 'Séjours plus courts', ef: { v: .03, q: .005 } }, chir: { nom: 'Chirurgie mini-invasive', ef: { q: .01, v: .02 } },
  urg: { nom: 'La première heure', ef: { sa: 3, v: .025 } }, coeur: { nom: 'Cœur et vaisseaux', ef: { q: .01, tf: .02 } }, mere: { nom: 'Naître en douceur', ef: { v: .025, tf: .02 } }, onco: { nom: 'Thérapies ciblées', ef: { q: .01, tf: .025 } },
};
const PALP = [500, 1000, 1700, 2700, 4000], PUBP = [0, 2, 6, 14, 25]; // points et publications demandés par palier ; il faut aussi autant d'étoiles que le palier visé
const RENOM = [[0, 'Nouveau laboratoire', 1], [4, 'Laboratoire reconnu', 2], [12, 'Laboratoire national', 2], [30, 'Centre de référence', 3], [60, 'Institut international', 3]]; // publications, nom, grade d'étude accessible
const VIRUS = { grippe: { nom: 'Virus de la grippe', c: 70, pr: 1500 }, gastro: { nom: 'Virus de la gastro', c: 70, pr: 1500 }, majeure: { nom: 'Virus inconnu', c: 150, pr: 5000 } }, VITEV = 1.6, RESTE = .5; // soins plus rapides, part de la vague qui reste une fois le traitement trouvé

Object.assign(Jeu.prototype, {
  initLab() { const L = this.S.lab ||= { pub: 0, fin: 0, h: [], et: null, pr: [], pal: {}, auto: 0, av: null, vir: null, nv: 0 }; if (this.S.rech.cours && !this.lbCours()) this.S.rech.cours = null; return L; },
  lbOuvert() { return this.S.niv >= NIV; },
  lbRenom() { let n = 0; RENOM.forEach(([p], i) => { if (this.S.lab.pub >= p) n = i; }); return n; },
  lbCours(k = this.S.rech.cours) { // ce que fait le laboratoire, quel que soit le type de travail
    const S = this.S, av = S.rech.av[k] || 0; if (!k) return null; if (RECHERCHES[k]) return { k, type: 'r', nom: RECHERCHES[k].nom, d: RECHERCHES[k].d, av, c: RECHERCHES[k].cout }; const e = S.lab && S.lab.et, [t, x] = k.split(':');
    if (t === 'e') return e ? { k, type: 'e', nom: this.lbTitre(e), d: `Étude ${GRADES[e.g].nom.toLowerCase()}`, av: e.av, c: e.c } : null;
    if (t === 'p' && PROG[x]) { const n = S.lab.pal[x] || 0; return n < 5 ? { k, type: 'p', nom: `${PROG[x].nom}, palier ${n + 1}`, d: SERVICES[x].nom, av, c: PALP[n] } : null; }
    if (t === 'v' && VIRUS[x]) return { k, type: 'v', nom: VIRUS[x].nom, d: 'Un traitement écourte l’épidémie et accélère les soins.', av, c: VIRUS[x].c }; return null;
  },
  lbTravail() { return this.nbPieces('rech') > 0 && this.chercheurs().length > 0; },
  lbPossible() { return Object.keys(RECHERCHES).some(k => this.rechOk(k)) || (this.lbOuvert() && (!this.S.lab.et ? this.S.lab.pr.length > 0 : this.S.lab.et.av < this.S.lab.et.c || Object.keys(PROG).some(k => !this.lbManque(k).length))); }, // reste-t-il quelque chose à lancer ?

  // --- Lancer un travail : 'e' l'étude en cours, 'p:service' un programme, 'v:vague' un virus. Le travail interrompu garde ses points -----
  lbLancer(k) {
    const S = this.S, L = S.lab, q = S.rech, [t, x] = k.split(':'); if (q.cours === k) return false;
    if (t === 'e' ? !L.et || L.et.av >= L.et.c : t === 'p' ? !PROG[x] || this.lbManque(x).length : !this.lbVirus() || this.lbVirus().k !== x) return false;
    if (t === 'v') { L.av = q.cours; for (const s of this.chercheurs()) if (s.pi && !s.form && s.e === 'poste') { const p = this.id.get(s.pi); if (p && p.t !== 'rech' && !p.po.some(a => a)) this.liberer(s); } } q.cours = k; // urgence : les chercheurs disponibles rejoignent la paillasse
    this.tAff = 0; return true;
  },
  lbChercher(v) {
    const S = this.S, L = S.lab, q = S.rech, c = this.lbCours(); if (!c) { q.cours = null; return; }
    if (c.type === 'e') { L.et.av = Math.min(c.c, L.et.av + v); if (L.et.av < c.c) return; q.cours = null; if (!this.lbFinir() && L.et) this.emet('etudeatt', L.et); return; }
    q.av[c.k] = c.av + v; if (q.av[c.k] < c.c) return; delete q.av[c.k]; q.cours = null; const x = c.k.split(':')[1];
    if (c.type === 'p') { L.pal[x] = (L.pal[x] || 0) + 1; this.rep(4 + 3 * L.pal[x]); this.moral(2); this.emet('palier', x, L.pal[x]); return; }
    this.lbTrouve(x);
  },

  // --- Études cliniques ----------------------------------------------------------------
  lbTitre(e) { return `${MALADIES[e.m].nom} : ${SUJETS[e.t].nom}`; },
  lbFlux(k) { // patients de cette maladie guéris en un mois, à peu près
    const M = MALADIES[k], l = this.poids(!!M.urg), t = l.reduce((a, b) => a + b[1], 0), w = (l.find(a => a[0] === k) || [0, 0])[1]; return t ? w / t * (M.urg ? 30 * (.1 + this.S.niv * .075) / (1.4 - this.S.rep / 1600) : this.debit() * 30) * .75 : 0;
  },
  lbMaladies() { return Object.keys(MALADIES).filter(k => MALADIES[k].niv <= this.S.niv && this.connue(k) && [...MALADIES[k].ex.slice(0, 1), ...MALADIES[k].soin].every(t => this.nbPieces(t)) && this.lbFlux(k) >= 1.2); },
  lbProposer() { // trois études au choix, sur trois maladies différentes que l'on soigne ici
    const S = this.S, L = S.lab, ren = this.lbRenom(), mx = RENOM[ren][2], vus = new Set(L.h.slice(0, 4).map(h => h.m)), dispo = this.lbMaladies(), neuves = dispo.filter(k => !vus.has(k)), l = neuves.length > 2 ? neuves : dispo; L.pr = [];
    for (let i = 0; i < 3 && l.length; i++) {
      const m = l.splice(Math.floor(Math.random() * l.length), 1)[0], M = MALADIES[m], g = i === 0 ? 1 : i === 1 ? mx : 1 + Math.floor(Math.random() * mx), Q = GRADES[g], t = pris(Object.keys(SUJETS).filter(t => SUJETS[t].ex ? M.ex.length : !SUJETS[t].si || M.soin.some(s => SUJETS[t].si.includes(s))));
      L.pr.push({ m, t, g, c: Q.c, n: Math.round(borne(this.lbFlux(m) * Q.mo * .85, 4, 45)), pr: Math.round(Q.pr * (.4 + .1 * S.niv) * (1 + .06 * ren) / 500) * 500 });
    }
  },
  lbEtude(i) { const L = this.S.lab, e = L.pr[i]; if (!this.lbOuvert() || L.et || !e) return false; L.et = { ...e, av: 0, pa: 0, deb: this.S.t }; L.pr = []; if (!this.S.rech.cours || this.S.rech.cours.startsWith('p:')) this.lbLancer('e'); return true; },
  lbArreter() { const L = this.S.lab; if (!L.et) return false; if (this.S.rech.cours === 'e') this.S.rech.cours = null; if (L.av === 'e') L.av = null; L.et = null; this.lbProposer(); return true; },
  lbInclus(p) { const e = this.S.lab.et; return !!e && e.m === p.m && e.pa < e.n; },
  lbGueri(p) { const e = this.S.lab.et; if (!e || e.m !== p.m || e.pa >= e.n) return; e.pa++; if (e.pa >= e.n) this.lbFinir(); },
  lbComp() { const l = this.chercheurs(); return l.length ? l.reduce((t, s) => t + s.comp, 0) / l.length : 3; },
  lbFinir() { // l'étude se termine quand le laboratoire et les patients ont fait leur part. Même modeste, elle rapporte toujours
    const S = this.S, L = S.lab, e = L.et; if (!e || e.av < e.c || e.pa < e.n) return false; const c = this.lbComp() - 3, z = Math.random(), r = z < borne(.22 - .05 * c, .06, .32) ? 0 : z > 1 - borne(.22 + .07 * c + .03 * this.lbRenom(), .1, .5) ? 2 : 1, I = ISSUES[r], a = this.lbRenom();
    const prime = Math.round(e.pr * I.x / 500) * 500, pub = Math.max(1, e.g + r - 1); this.gain(prime, 'primes', null, 'etude'); this.rep(GRADES[e.g].rep * I.x); if (r === 2) this.moral(4); L.pub += pub; L.fin++; L.et = null; L.h.unshift({ m: e.m, t: e.t, g: e.g, r, pub, d: S.t }); if (L.h.length > 24) L.h.pop();
    this.lbProposer(); this.emet('etude', e, r, { prime, pub, ren: this.lbRenom() > a ? this.lbRenom() : 0 }); return true;
  },

  // --- Programmes d'excellence ------------------------------------------------------------
  lbManque(k) { const L = this.S.lab, n = L.pal[k] || 0, l = []; if (n > 4) return ['Programme terminé']; if (!this.lbOuvert()) l.push(D.NIVEAUX[NIV - 1].nom); if (!SERVICES[k].t.some(t => this.nbPieces(t))) l.push('Service à ouvrir'); else if (this.svEt(k) < n + 1) l.push(n ? `${n + 1} étoiles` : '1 étoile'); if (L.pub < PUBP[n]) l.push(`${PUBP[n]} publications`); return l; },
  lbBonus(t, x) { const k = SV[t], n = k && this.S.lab.pal[k]; return n ? n * (PROG[k].ef[x] || 0) : 0; },

  // --- Virus : dès l'annonce d'une épidémie, et jusqu'à sa fin ---------------------------------
  lbVirus() { if (this.S.niv < NIVV) return null; const t = this.S.t; return this.S.flux.v.find(v => VIRUS[v.k] && v.dit && v.fin > t && !v.lab) || null; },
  lbTrouve(k) {
    const S = this.S, L = S.lab, v = S.flux.v.find(v => v.k === k && !v.lab && v.fin > S.t), q = S.rech; q.cours = L.av && this.lbCours(L.av) ? L.av : null; L.av = null; if (!v) return; const deb = Math.max(S.t, v.deb), f = Math.ceil((deb + Math.max(JOUR, (v.fin - deb) * RESTE)) / JOUR) * JOUR, j = Math.max(0, Math.round((v.fin - f) / JOUR));
    v.lab = 1; v.fin = Math.min(v.fin, f); L.vir = { k, fin: v.fin + 6 * JOUR }; L.pub++; L.nv++; const pr = VIRUS[k].pr * S.niv; this.gain(pr, 'primes', null, 'etude'); this.rep(VAGUES[k].ex ? 24 : 9); this.moral(VAGUES[k].ex ? 6 : 2); this.emet('virus', k, VAGUES[k], j, pr);
  },
  lbSoigne(p) { const v = this.S.lab.vir; return !!v && this.S.t < v.fin && !!VAGUES[v.k].m[p.m]; }, // le traitement trouvé concerne-t-il ce patient ?
  lbDuree(p) { return this.lbSoigne(p) ? 1 / VITEV : 1; },

  // --- Horloge : une fois par seconde -----------------------------------------------------------
  lbPas(dt) {
    if ((this._tl = (this._tl || 0) - dt) > 0) return; this._tl = 1; const S = this.S, L = S.lab, q = S.rech, v = this.lbVirus(); if (L.vir && S.t > L.vir.fin) L.vir = null;
    if (q.cours && q.cours[1] === ':' && q.cours[0] === 'v' && (!v || 'v:' + v.k !== q.cours)) { q.cours = L.av && this.lbCours(L.av) ? L.av : null; L.av = null; } // l'épidémie est finie, le travail fait servira la prochaine fois
    if (this.lbOuvert() && !L.et && !L.pr.length) this.lbProposer(); if (L.auto && this.lbTravail()) this.lbAuto(v);
  },
  lbAuto(v) { // virus, puis recherches, puis une étude, puis les programmes
    const S = this.S, L = S.lab, q = S.rech; if (v && q.cours !== 'v:' + v.k) return this.lbLancer('v:' + v.k); if (q.cours) return false; const r = Object.keys(RECHERCHES).filter(k => this.rechOk(k)).sort((a, b) => RECHERCHES[a].cout - RECHERCHES[b].cout)[0]; if (r) return this.lancer(r); if (!this.lbOuvert()) return false;
    if (!L.et && L.pr.length) return this.lbEtude(L.pr.reduce((b, e, i) => e.g > L.pr[b].g ? i : b, 0)); if (L.et && L.et.av < L.et.c) return this.lbLancer('e');
    const p = Object.keys(PROG).filter(k => !this.lbManque(k).length).sort((a, b) => PALP[L.pal[a] || 0] - PALP[L.pal[b] || 0])[0]; return p ? this.lbLancer('p:' + p) : false;
  },
  lbMois() { if (this.lbOuvert() && !this.S.lab.et) this.lbProposer(); }, // de nouvelles propositions chaque mois
});
R.LABO = { NIV, NIVV, GRADES, SUJETS, ISSUES, PROG, PALP, PUBP, RENOM, VIRUS, VITEV };
})(typeof window !== 'undefined' ? window : globalThis);
