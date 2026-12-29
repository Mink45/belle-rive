// Parcours des patients : diagnostics par étapes, retour chez le médecin, états qui évoluent, rechutes, médecine interne, salles voisines. Aucun affichage ici.
(function (R) {
'use strict';
const { MALADIES, PIECES, MODES, JOUR, MOIS } = D, Jeu = MOTEUR.Jeu, { borne, SEUIL, W, H } = MOTEUR, alea = (a, b) => a + Math.random() * (b - a), pris = l => l[Math.floor(Math.random() * l.length)];

// Façon de diagnostiquer : fl, chances de conclure dès la consultation ; ne, chances d'un résultat net ; ce, certitude gagnée en plus
const REGLES = [
  { nom: 'Aller vite', d: 'Moins d’examens et de retours chez le médecin, mais des traitements un peu moins sûrs.', fl: .2, ne: .2, ce: -9 },
  { nom: 'Équilibré', d: 'Un examen quand il est utile, un second en cas de doute.', fl: 0, ne: 0, ce: 0 },
  { nom: 'Tout vérifier', d: 'Plus d’examens et de recettes, des traitements plus sûrs, et des files plus longues.', fl: -.3, ne: -.14, ce: 8 },
];
const ETATS = ['Stable', 'À surveiller', 'Prioritaire'], PASSE = [0, 16, 60]; // secondes d'attente « gagnées » dans la file selon l'état
const RETOUR = .38; // durée et tarif d'une visite de résultats, par rapport à une consultation
const VOC = [['Tous', 'Reçoit tout le monde.'], ['Premiers', 'Reçoit d’abord les nouveaux patients.'], ['Résultats', 'Reçoit d’abord les retours d’examens. À placer près des salles d’examen.']];
const EXAMS = ['labo', 'radio', 'echo', 'cardio', 'scan', 'irm'], LEGERS = ['labo', 'radio', 'echo', 'cardio']; // examens que la médecine interne organise au lit du patient
// Les salles qui travaillent ensemble. Proches (dix pas de porte à porte), elles gagnent du temps.
const LIENS = {
  consult: ['labo', 'radio', 'echo', 'cardio', 'scan', 'irm', 'medint', 'pharma'], labo: ['consult', 'sau', 'medint', 'onco'], radio: ['consult', 'sau', 'platre', 'medint'], echo: ['consult', 'mater', 'medint', 'sau'], cardio: ['consult', 'cathe', 'medint'], scan: ['sau', 'consult', 'medint', 'onco'], irm: ['consult', 'medint', 'scan'],
  sau: ['scan', 'radio', 'labo', 'rea', 'bloc'], rea: ['sau', 'hospi', 'bloc'], hospi: ['rea', 'bloc', 'medint'], bloc: ['rea', 'hospi', 'sau'], medint: ['labo', 'radio', 'echo', 'scan', 'hospi', 'consult'],
  pharma: ['consult'], soins: ['consult', 'sau'], platre: ['radio', 'sau'], kine: ['hospi', 'platre', 'bloc'], cathe: ['cardio', 'sau', 'rea'], mater: ['echo', 'bloc'], onco: ['scan', 'labo', 'irm'], dialyse: ['labo', 'hospi'], psy: ['consult'],
};
const PRES = 10, GAIN = .06, MAXL = 3; // distance en pas, vitesse gagnée par type de salle voisine, nombre de types comptés
const RECH = 30, EPIS = 3; // santé sous laquelle un patient repart aux urgences ou en réanimation, nombre d'épisodes possibles
const neuf = () => ({ n: 0, ex: [0, 0, 0], ret: 0, mi: 0, agg: 0, rea: 0, cx: 0, tr: {}, ma: 0 });

Object.assign(Jeu.prototype, {
  initParc() { const P = this.S.pc ||= { pol: 1, c: neuf(), p: null, dit: -1e9 }; P.c ||= neuf(); },
  pcMois() { const P = this.S.pc; P.p = P.c; P.c = neuf(); },
  pcStat() { const P = this.S.pc; return P.c.n > 25 || !P.p ? P.c : P.p; }, // ce mois-ci s'il est assez avancé, sinon le précédent
  pcExams(p) { return MALADIES[p.m].ex.filter(t => this.nbPieces(t)); },
  pcRestants(p) { return this.pcExams(p).filter(t => !p.ex.includes(t)); },

  // --- État du patient -----------------------------------------------------------------
  pcArrivee(p) { // chacun arrive plus ou moins atteint et n'évolue pas à la même vitesse
    const g = MALADIES[p.m].grav; if (this.S.niv < 2) return; p.v = 1; const h = Math.random(), sm = this.fait('samu') ? 14 : 0;
    if (p.urg) { p.ev = h < .3 ? 1.25 : 1; p.sante = Math.min(96, (p.plan ? alea(62, 88) : h < .3 ? alea(40, 58) : h < .72 ? alea(58, 78) : alea(76, 92)) + sm); }
    else { p.ev = h < .55 ? 1 : h < .82 ? 2 : 3.4; p.sante = 100 - Math.random() * (6 + 95 * g); }
  },
  pcChute(p) { // santé perdue par seconde, avant le niveau de difficulté
    const g = MALADIES[p.m].grav * (this.lbSoigne(p) ? .5 : 1); if (!p.v) return g * (p.stab ? .3 : p.urg ? .85 * (1 - .45 * (p.stabq || 0)) : 1);
    return g * (p.stab ? (p.frag ? .85 : .3) : p.urg ? .85 * (p.ev || 1) * (1 - .45 * (p.stabq || 0)) : p.ev || 1);
  },
  pcSerieux(p) { return p.urg || MALADIES[p.m].grav >= .15; },
  pcEtat(p) { return !this.pcSerieux(p) || p.sante >= 60 ? 0 : p.sante >= 35 ? 1 : 2; },
  pcSuit(p) { // vrai si le patient vient de changer de service
    if (!p.v) return false; if (!this.pcSerieux(p)) { p.sante = Math.max(p.sante, 45); return false; }
    if (p.sante >= RECH || p.e !== 'file' || (p.agg || 0) >= EPIS || p.critok || !this.nbPieces('sau')) return false; const r = this.id.get(p.pi); if (r && (r.t === 'sau' || r.t === 'rea')) return false;
    this.pcAggrave(p); return true;
  },
  pcAggrave(p, cx) { // stabiliser avant de continuer : urgences la première fois, réanimation ensuite ou depuis l'hospitalisation
    this.abandon(p);
    const c = this.S.pc.c, re = this.S.pieces.filter(r => r.t === 'rea'), lib = re.some(r => r.q.length < 2), t = lib && (cx || p.agg || MALADIES[p.m].grav >= .5) ? 'rea' : 'sau';
    p.agg = (p.agg || 0) + 1; c.agg++; if (t === 'rea') c.rea++; if (cx) c.cx++; if (!p.urg) { p.urg = true; p.int = 1; } p.stab = 0; p.yo = t; this.pcDire(p, t); this.orienter(p, t); this.emet('aggrave', p, t);
  },
  pcDire(p, t) { const P = this.S.pc; if (this.S.t < P.dit) return; P.dit = this.S.t + 5 * JOUR; this.log('mal', `${p.nom} s’aggrave : ${t === 'rea' ? 'passage en réanimation' : p.agg > 1 ? 'retour aux urgences' : 'passage aux urgences'}`, p); },
  pcFragile(p, r, c) { // une fois stabilisé, restera-t-il stable ?
    if (p.plan || p.gros) { p.frag = 0; return; } const g = MALADIES[p.m].grav;
    p.frag = Math.random() < .75 * borne(g / .55, .4, 1.25) * (1 - .09 * (c - 3)) * (1 - Math.min(.5, this.bon(r, 'sa') / 30)) * .45 ** (p.agg || 0) * (r.t === 'rea' ? .2 : 1) ? 1 : 0;
  },
  pcSejour(p, r, eq) { // à l'entrée en hospitalisation : une complication est-elle à craindre ?
    p.cx = 0; if (p.hv && p.hv[0] === r.t) { p.av = p.hv[1]; p.hv = null; } if (!p.v || r.t !== 'hospi' || p.plan || p.gros || p.critok || p.crit || (p.agg || 0) >= EPIS || !this.nbPieces('sau')) return; const g = MALADIES[p.m].grav, c = eq && eq.length ? eq.reduce((t, s) => t + s.comp, 0) / eq.length : 3; if (g < .15) return;
    if (Math.random() < (.07 + .3 * g) * (p.frag ? 1.6 : 1) * (1.24 - .08 * c) * (1 - Math.min(.5, this.bon(r, 'q') * 4)) * (this.pcVoisins(r).includes('rea') ? .75 : 1) * .5 ** (p.agg || 0) * (p.mi ? .7 : 1)) p.cx = Math.max(p.av + .1, alea(.3, .75));
  },
  pcComplique(p, r) { p.hv = [r.t, Math.min(.7, p.av)]; p.cx = 0; this.quitterPoste(p); p.sante = alea(20, 32); p.da = 0; this.pcAggrave(p, 1); },

  // --- Diagnostic -------------------------------------------------------------------------
  pcVu(p, c, net, urg) { // premier regard du médecin : évident, ou des examens à faire
    const M = MALADIES[p.m], P = REGLES[this.S.pc.pol]; p.dc = c; p.der = 'med'; if (!this.pcExams(p).length || !this.connue(p.m)) return;
    const f = borne(((urg ? .6 : 1) * (M.fac - 34)) / 80, 0, .5) + (c - 3) * .03 + net * .8 + (urg ? (p.pre || 0) / 100 + .1 : 0) + P.fl + (M.fac > 39 ? borne((Math.min(...this.pcExams(p).map(t => this.charge(t))) - 14) / 40, 0, .55) : 0); // examens débordés : on se passe de ceux qui ne sont pas indispensables
    p.cert = Math.random() < f ? borne(84 + 3 * (c - 3) + net * 60 + P.ce, SEUIL, 100) : Math.min(p.cert, 70);
  },
  pcExamen(p, t, r, c, net) { // le résultat : net, douteux, ou normal (la cause est ailleurs)
    const M = MALADIES[p.m], P = REGLES[this.S.pc.pol], b = M.ex.includes(t), reste = this.pcRestants(p).filter(e => e !== t).length, deja = (p.dx || []).some(a => a[1] === 0), q = (c - 3) * .035 + (r.niv - 1) * .035 + net * .9 + P.ne;
    const ok = b && (!reste || Math.random() < (p.mi ? 1 : deja ? .85 + q : .08 + q + borne((Math.min(...this.pcRestants(p).filter(e => e !== t).map(e => this.charge(e))) - 22) / 90, 0, .4))) && (reste || deja || p.mi || Math.random() < .82 + q); (p.dx ||= []).push([t, ok ? 1 : b ? 0 : -1]); p.ex.push(t); p.der = 'ex';
    p.cert = ok ? borne(Math.max(p.cert, 86) + 3 * (c - 3) + r.niv + net * 60 + P.ce, SEUIL, 100) : Math.min(78, p.cert + (b ? 22 : 10));
  },
  pcResultats(p, c, net) { // visite courte : le médecin lit les résultats et tranche
    const c0 = this.S.pc.c; p.wr = 0; p.der = 'med'; p.dc = c; c0.ret++; const b = (p.dx || []).filter(a => a[1] === 0).length; p.cert = Math.min(this.pcRestants(p).length ? 78 : 100, p.cert + (b ? 8 : 2) + 2 * c + net * 100);
    if (!this.pcRestants(p).length) p.cert = Math.max(p.cert, borne(80 + 3 * (c - 3) + REGLES[this.S.pc.pol].ce, SEUIL, 100)); else if (b && this.S.pc.pol === 0) p.cert = SEUIL;
  },
  pcInterne(p, c, net) { p.wr = 0; p.mi = 1; p.der = 'med'; p.dc = c; p.frag = 0; this.S.pc.c.mi++; p.sante = Math.min(100, p.sante + 30); // suivi, et plusieurs examens faits au lit en une seule fois
    if (!this.pcRestants(p).filter(t => !LEGERS.includes(t)).length || p.dx?.some(a => a[1] === 0)) p.cert = borne(90 + 3 * (c - 3) + net * 60, SEUIL, 100); else p.cert = Math.max(p.cert, 72); },
  pcVersInterne(p) { return !p.mi && !p.urg && this.S.pieces.some(r => r.t === 'medint' && !r.cl && !(r.tx === 0 && r.q.length > 1)) && this.charge('medint') < 34 && (MALADIES[p.m].ex.length > 1 || this.pcEtat(p) > 0); },
  pcSuite(p) { // la suite du diagnostic ; vrai si le patient est orienté
    const M = MALADIES[p.m]; if (p.cert >= SEUIL || !this.connue(p.m)) return false; const l = this.pcRestants(p); if (!this.pcExams(p).length) return false;
    if (p.der === 'ex' && !p.urg) { p.wr = 1; this.orienter(p, this.pcVersInterne(p) ? 'medint' : 'consult'); return true; }
    if (!l.length) { p.cert = Math.max(p.cert, 80); return false; }
    if (this.pcEtat(p) > 0 && this.pcVersInterne(p)) { p.wr = 1; this.orienter(p, 'medint'); return true; }
    const c = p.dc || 3, faux = EXAMS.filter(t => !M.ex.includes(t) && !p.ex.includes(t) && this.nbPieces(t) && t !== 'irm' && this.charge(t) < 13); // un médecin expérimenté se trompe moins de piste
    if (!p.urg && !p.mi && faux.length && !(p.dx || []).some(a => a[1] < 0) && Math.random() < (this.S.pc.pol === 0 ? .06 : this.S.pc.pol === 2 ? .2 : .13) - .03 * (c - 3)) { this.orienter(p, pris(faux)); return true; }
    l.sort((a, b) => this.charge(a) + M.ex.indexOf(a) * 6 - this.charge(b) - M.ex.indexOf(b) * 6); this.orienter(p, l[0]); return true;
  },
  pcCompte(p) { if (!p.v || p.pcn || p.int || p.urg) return; p.pcn = 1; const c = this.S.pc.c; c.n++; c.ex[Math.min(2, p.ex.length)]++; },

  // --- Files et cabinets ---------------------------------------------------------------------
  pcPasse(a, r) { return a.v ? PASSE[this.pcEtat(a)] + (r.t === 'consult' ? (r.vo === 2 && a.wr ? 30 : r.vo === 1 && !a.wr ? 30 : a.wr ? 9 : 0) : 0) : 0; },
  pcEcart(r, p) { return r.t === 'consult' && r.vo && (r.vo === 2) !== !!p.wr ? 16 : 0; }, // un cabinet réservé n'accueille les autres que s'il est nettement plus libre
  pcVocation(r, v) { if (r.t !== 'consult' || !VOC[v]) return false; r.vo = v; return true; },
  pcDuree(a, r) { return a.wr && r.t === 'consult' ? RETOUR : 1; },

  // --- Voisinage et trajets ----------------------------------------------------------------------
  pcVoisinage() { // pour chaque salle, les types utiles à dix pas ou moins, d'après les portes et les couloirs
    if (this._pv === this.version && this._pvn === this.S.pieces.length) return this._pm; this._pv = this.version; this._pvn = this.S.pieces.length; const m = this._pm = new Map();
    for (const r of this.S.pieces) if (LIENS[r.t]) m.set(r.id, this.pcPres(r.t, this.lay.get(r.id).dehors, r.id)); return m;
  },
  pcPas(o) { // nombre de pas par les couloirs depuis une case
    const k = MOTEUR.id(...o); if (this._ppv !== this.version || !this._pp) { this._ppv = this.version; this._pp = new Map(); } let vu = this._pp.get(k); if (vu) return vu; vu = new Map([[k, 0]]); this._pp.set(k, vu); const q = [k];
    for (let i = 0; i < q.length; i++) { const c = q[i], d = vu.get(c); for (let j = 0; j < 4; j++) if (this.voisins[c] & (1 << j)) { const e = c + MOTEUR.DX[j] + MOTEUR.DZ[j] * W; if (!vu.has(e) && !this.plein[e]) { vu.set(e, d + 1); q.push(e); } } } return vu;
  },
  pcPres(t, o, sauf) { const vu = this.pcPas(o), l = []; for (const r of this.S.pieces) if (r.id !== sauf && LIENS[t].includes(r.t) && !l.includes(r.t) && (vu.get(MOTEUR.id(...this.lay.get(r.id).dehors)) ?? 99) <= PRES) l.push(r.t); return l; }, // voisins utiles si la porte était là
  pcPaire(a, b, loin) { let m = null, md = loin ? -1 : 1e9; for (const r of this.S.pieces) if (r.t === a) { const vu = this.pcPas(this.lay.get(r.id).dehors); for (const s of this.S.pieces) if (s.t === b && s !== r) { const d = vu.get(MOTEUR.id(...this.lay.get(s.id).dehors)); if (loin ? d > md : d < md) { md = d; m = [r, s, d]; } } } return m; }, // les deux salles les plus proches de ces types, ou les plus éloignées
  pcDistance(a, b) { const m = this.pcPaire(a, b); return m ? m[2] : null; },
  pcVoisins(r) { return this.pcVoisinage().get(r.id) || []; },
  pcBonus(r) { return GAIN * Math.min(MAXL, this.pcVoisins(r).length); },
  pcTrajet(p, r, d) { const c = this.S.pc.c; if (p.v) c.ma += d; if (!p.v || !p.lr) return; const k = p.lr + '>' + r.t, a = c.tr[k] ||= [0, 0]; a[0]++; a[1] += d; p.lr = null; },
  pcTrajets() { // les trajets qui coûtent le plus de temps, tous patients confondus
    return Object.entries(this.pcStat().tr).map(([k, [n, s]]) => { const [a, b] = k.split('>'); return { a, b, n, s, moy: s / n }; }).filter(x => x.n > 2 && x.a !== 'accueil' && PIECES[x.a] && PIECES[x.b]).sort((x, y) => y.s - x.s);
  },
  pcNote() { const l = this.S.pieces.filter(r => LIENS[r.t] && this.pcPossibles(r)); return l.length ? l.reduce((t, r) => t + this.pcVoisins(r).length / this.pcPossibles(r), 0) / l.length * 100 : null; }, // part des voisinages utiles réalisés
  pcPossibles(r) { return Math.min(MAXL, LIENS[r.t].filter(t => this.nbPieces(t)).length); },
});
R.PARC = { REGLES, ETATS, VOC, LIENS, PRES, GAIN, MAXL, EXAMS };
})(typeof window !== 'undefined' ? window : globalThis);
