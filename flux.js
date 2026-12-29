// Flux et mérite : affluence qui varie, salles que l'on ouvre et ferme, personnel libre, étoiles des services, grands projets, objectifs de l'année.
(function (R) {
'use strict';
const { JOUR, MOIS, PIECES, NOMS } = D, { Jeu } = MOTEUR, borne = MOTEUR.borne;
const alea = (a, b) => a + Math.random() * (b - a), pris = a => a[Math.floor(Math.random() * a.length)];

// --- Affluence : un rythme dans la semaine, et des vagues annoncées quelques jours avant. x : multiplie les arrivées ; m : maladies qui augmentent ; sais : saisons possibles
const SEMAINE = [1.2, 1.12, 1.04, 1.02, 1, .82, .74], JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const VAGUES = {
  grippe: { nom: 'Épidémie de grippe', x: 1.45, sais: [2, 3], m: { grippe: 4, rhino: 2.5, pneumo: 2 }, p: ['consult', 'labo', 'pharma'], coul: 1 },
  gastro: { nom: 'Épidémie de gastro', x: 1.4, sais: [2, 3], m: { gastro: 5 }, p: ['consult', 'labo', 'pharma'], coul: 1 },
  verglas: { nom: 'Verglas sur les trottoirs', x: 1.35, sais: [3], m: { poignet: 5, tibia: 5, entorse: 4 }, p: ['radio', 'platre', 'soins'], coul: 1 },
  pollens: { nom: 'Pic de pollens', x: 1.35, sais: [0], m: { allergie: 4, asthme: 4 }, p: ['consult', 'labo', 'pharma', 'soins'], coul: 1 },
  chaleur: { nom: 'Vague de chaleur', x: 1.3, sais: [1], m: { brulure: 4, asthme: 2.5, lithrenale: 3 }, p: ['consult', 'soins', 'echo'], coul: 1 },
  sport: { nom: 'Grand tournoi sportif', x: 1.35, sais: [0, 1], m: { entorse: 4, poignet: 3, coupure: 3, ligament: 3 }, p: ['radio', 'soins', 'platre'], coul: 1 },
  rentree: { nom: 'Visites de rentrée', x: 1.4, sais: [2], m: { otite: 3, angine: 3, anxiete: 2.5 }, p: ['accueil', 'consult', 'pharma'], coul: 1 },
  depistage: { nom: 'Semaine de dépistage', x: 1.3, sais: [0, 2], niv: 3, m: { thyroide: 4, arythmie: 4, anemie: 3, sein: 2.5 }, p: ['labo', 'echo', 'cardio'], coul: 1 },
  vacances: { nom: 'Creux des vacances', x: .5, sais: [0, 1], m: {}, p: [], coul: 0 },
  pont: { nom: 'Pont férié', x: .45, sais: [0, 1, 2, 3], m: {}, p: [], coul: 0 },
  accalmie: { nom: 'Accalmie', x: .32, sais: [0, 1, 2, 3], m: {}, p: [], coul: 0 },
  // Crises : rares, très fortes, annoncées par une boîte qui propose de s'y préparer
  majeure: { nom: 'Épidémie majeure', x: 3.2, ex: 1, sais: [2, 3], m: { grippe: 5, pneumo: 4, rhino: 2 }, p: ['consult', 'labo', 'pharma', 'hospi'], coul: 1, d: 'Un virus se propage très vite dans toute la région.' },
  canicule: { nom: 'Canicule exceptionnelle', x: 3, ex: 1, sais: [1], m: { brulure: 4, asthme: 4, lithrenale: 4 }, p: ['consult', 'soins', 'echo', 'hospi'], coul: 1, d: 'Des températures jamais vues, de jour comme de nuit.' },
  inondation: { nom: 'Grandes inondations', x: 3.1, ex: 1, sais: [0, 2], m: { gastro: 4, coupure: 4, poignet: 3, tibia: 3 }, p: ['consult', 'soins', 'radio', 'platre'], coul: 1, d: 'Le fleuve déborde. Les blessés et les malades affluent.' },
  voisin: { nom: 'Hôpital voisin fermé', x: 3.1, ex: 1, sais: [0, 1, 2, 3], m: {}, p: ['accueil', 'consult', 'radio'], coul: 1, d: 'Une panne électrique le met à l’arrêt. Tous ses patients viennent chez vous.' },
};
const NIVA = [{ nom: 'Calme', a: 0 }, { nom: 'Normale', a: .88 }, { nom: 'Forte', a: 1.25 }]; // seuils de l'affluence du jour
const CRISE = { niv: 3, suite: 5, renfort: n => 3000 * n, tente: n => 5000 * n, prime: n => 6000 * n, tenu: 55, haut: 74 }; // suite : jours d'après, comptés dans le bilan ; tenu, haut : % de patients vus rapidement
const ANNONCE = 3; // jours entre l'annonce d'une vague et son arrivée

// --- Personnel libre : ce qu'il fait quand aucune salle ne l'attend. r : métiers concernés
const LIBRE = {
  dispo: { nom: 'Rester disponible', d: 'Prêt à partir dès qu’un patient attend.' },
  auto: { nom: 'Automatique', d: 'Repos si l’énergie baisse, sinon recherche, renfort ou formation.' },
  repos: { nom: 'Se reposer', d: 'En salle de repos, rappelé si un patient attend.' },
  renfort: { nom: 'Renforcer une équipe', d: 'Rejoint une salle chargée où une place de travail est libre.' },
  forme: { nom: 'Se former', d: 'Gagne un niveau de compétence, dans la limite du budget du mois.' },
  rech: { nom: 'Aider la recherche', d: 'Occupe une paillasse libre, à mi-vitesse.', r: ['med'] },
};
const BUDGETS = [0, 3000, 8000, 20000], CADRE = { niv: 3, prime: 6000, sal: n => 3000 + 500 * n };

// --- Étoiles : chaque service progresse en soignant vite et bien. n : points de la cinquième étoile
const SERVICES = {
  consult: { nom: 'Accueil et consultations', ic: 'consult', coul: 0x3f8fc4, t: ['accueil', 'consult'], n: 6500 }, soins: { nom: 'Soins courants', ic: 'soins', coul: 0x3aa76d, t: ['pharma', 'soins', 'psy', 'kine'], n: 4800 },
  exam: { nom: 'Examens et imagerie', ic: 'radio', coul: 0x7560ac, t: ['labo', 'radio', 'echo', 'scan', 'irm'], n: 2900 }, hospi: { nom: 'Hospitalisation', ic: 'hospi', coul: 0x2f8f8a, t: ['hospi', 'dialyse', 'medint'], n: 1700 },
  chir: { nom: 'Chirurgie et plâtres', ic: 'bloc', coul: 0x2c7a6b, t: ['bloc', 'platre'], n: 1100 }, urg: { nom: 'Urgences et réanimation', ic: 'sau', coul: 0xc93a2b, t: ['sau', 'rea'], n: 1000 },
  coeur: { nom: 'Cardiologie', ic: 'cardio', coul: 0xc4506a, t: ['cardio', 'cathe'], n: 480 }, mere: { nom: 'Maternité', ic: 'mater', coul: 0xd98aa5, t: ['mater'], n: 280 }, onco: { nom: 'Cancérologie', ic: 'onco', coul: 0x9a6bb0, t: ['onco'], n: 260 },
};
const PALIERS = [.025, .08, .22, .5, 1], SV = {}; for (const k in SERVICES) for (const t of SERVICES[k].t) SV[t] = k;
const MODELE = [0, 0, 2, 4], NIV3 = 3; // étoiles demandées par les équipements de niveau 2 et 3, et par une pièce de niveau 3
const VITE = 1.5 * JOUR, LENT = 6 * JOUR; // attente qui rapporte tous les points, attente qui n'en rapporte presque plus

// --- Grands projets : trois étapes payées une à une. Le chantier n'avance que tant que les conditions sont tenues
const TENIR = {
  sat: [n => `Satisfaction d’au moins ${n} %`, G => G.satisf(), 1, v => Math.round(v) + ' %'], hyg: [n => `Hygiène d’au moins ${n} %`, G => G.hygiene(), 1, v => Math.round(v) + ' %'],
  mor: [n => `Moral du personnel d’au moins ${n} %`, G => G.moralMoyen(), 1, v => Math.round(v) + ' %'], att: [n => `Moins de ${n} jours d’attente par patient`, G => G.fxAttente(), -1, v => v.toFixed(1).replace('.', ',') + ' j'],
  vit: [n => `${n} % des patients vus rapidement`, G => G.fxRapide(), 1, v => Math.round(v) + ' %'],
};
const PROJETS = {
  durable: { nom: 'Hôpital durable', ic: 'plante', coul: 0x3f8f6a, niv: 3, et: { consult: 2 }, prix: [25000, 90000, 45000], mois: [1, 2, 2], c: [{ hyg: 78 }, { hyg: 84 }, { hyg: 88, mor: 60 }], ef: { ent: .3 }, d: 'Isolation, chaleur récupérée et panneaux solaires.', gain: 'Entretien et énergie : −30 %' },
  mere: { nom: 'Pôle mère-enfant', ic: 'mater', coul: 0xd98aa5, niv: 4, p: 'mater', et: { mere: 2, consult: 3 }, prix: [35000, 130000, 60000], mois: [1, 3, 2], c: [{ sat: 72 }, { hyg: 82 }, { sat: 80, vit: 65 }], ef: { s: ['mere', 'consult'], tf: .08, q: .04, m: ['naissance', 'otite'] }, d: 'Naissances, pédiatrie et suivi des familles sous un même toit.', gain: 'Maternité et consultations : tarifs +8 %, soins plus efficaces' },
  coeur: { nom: 'Centre du cœur', ic: 'coeur', coul: 0xc4506a, niv: 4, p: 'cathe', et: { coeur: 2, exam: 3 }, prix: [60000, 240000, 120000], mois: [1, 3, 2], c: [{ sat: 76 }, { hyg: 86 }, { sat: 84, hyg: 86 }], ef: { s: ['coeur'], tf: .2, q: .06, m: ['angor', 'arythmie', 'inscard'] }, d: 'Toute la cardiologie, du dépistage au traitement des infarctus.', gain: 'Cardiologie : tarifs +20 %, soins plus efficaces, plus de patients adressés' },
  urgences: { nom: 'Centre de grandes urgences', ic: 'sau', coul: 0xc93a2b, niv: 4, p: 'rea', et: { urg: 3 }, prix: [80000, 340000, 180000], mois: [1, 3, 3], c: [{ mor: 62 }, { hyg: 86 }, { mor: 66, vit: 72 }], ef: { s: ['urg', 'hospi'], tf: .1, q: .05 }, d: 'Un service prêt pour les cas les plus graves de la région.', gain: 'Urgences et hospitalisation : tarifs +10 %, soins plus efficaces' },
  cancer: { nom: 'Institut du cancer', ic: 'onco', coul: 0x9a6bb0, niv: 5, p: 'onco', et: { onco: 2, exam: 4 }, prix: [140000, 560000, 300000], mois: [2, 3, 3], c: [{ sat: 80 }, { hyg: 90 }, { sat: 86, hyg: 90 }], ef: { s: ['onco', 'exam'], tf: .12, q: .06, m: ['sein', 'lymphome', 'leucemie'] }, d: 'Dépistage, traitements et suivi réunis.', gain: 'Cancérologie et examens : tarifs +12 %, soins plus efficaces' },
  robot: { nom: 'Pôle de chirurgie de pointe', ic: 'bloc', coul: 0x2c7a6b, niv: 5, p: 'bloc', et: { chir: 4 }, prix: [180000, 800000, 420000], mois: [2, 4, 3], c: [{ mor: 66 }, { hyg: 91 }, { hyg: 91, vit: 76 }], ef: { s: ['chir'], tf: .15, q: .06, m: ['hernie', 'hanche', 'ligament'] }, d: 'Des opérations moins lourdes et des séjours plus courts.', gain: 'Chirurgie : tarifs +15 %, soins plus efficaces, plus de patients adressés' },
  campus: { nom: 'Campus universitaire', ic: 'rech', coul: 0x5b55b5, niv: 5, p: 'rech', et: { consult: 4, exam: 4, urg: 3 }, prix: [250000, 1100000, 550000], mois: [2, 4, 3], c: [{ mor: 68 }, { sat: 88 }, { mor: 70, vit: 78 }], ef: { rech: .4, form: .5 }, d: 'Étudiants, professeurs et laboratoires rejoignent l’hôpital.', gain: 'Recherche +40 %, formations 50 % plus rapides' },
  mission: { nom: 'Mission humanitaire', ic: 'soins', coul: 0x2f6f8f, niv: 6, et: { consult: 4, soins: 4, urg: 3 }, prix: [120000, 480000, 200000], mois: [1, 3, 1], c: [{ mor: 66 }, { sat: 86, mor: 68 }, { vit: 78 }], ef: {}, x: 1, d: 'Vos équipes ouvrent un hôpital là où il n’y en a pas. Chaque mission est plus ambitieuse que la précédente.', gain: 'Réputation et moral en forte hausse. Peut être relancée' },
};
const ETAPES = ['Étude', 'Travaux', 'Ouverture'];

// --- Objectifs de l'année : trois, à la mesure de l'hôpital. v : compteur ; fin : jugé en fin d'année
const an12 = (G, f, min) => { const h = G.S.fin.hist.slice(-3); return Math.min(1.5e6, Math.max(min, h.length ? h.reduce((t, m) => t + f(m), 0) / h.length * 12 : 0)); };
const rond = (v, p) => Math.max(p, Math.round(v / p) * p), courant = m => m.r - (m.det.r.primes || 0) - (m.d - (m.det.d.travaux || 0));
const ANNUELS = {
  gueris: { t: n => `Guérir ${n} patients`, n: G => rond(G.anRythme('gueris') * 1.08, 10), v: S => S.st.gueris }, urg: { t: n => `Sauver ${n} urgences`, n: G => rond(G.anRythme('urgOk') * 1.05, 5), v: S => S.st.urgOk, si: G => G.nbPieces('sau') },
  etoiles: { t: n => `Gagner ${n} étoiles de service`, n: () => 3, v: (S, G) => G.svTotal(), si: G => G.svTotal() + 3 <= G.svPossibles() }, excedent: { t: n => `Dégager ${n.toLocaleString('fr-FR')} € d’excédent, hors travaux`, n: G => rond(an12(G, courant, 60000) * 1.05, 10000), v: S => S.an ? S.an.ex : 0 },
  rech: { t: n => `Terminer ${n} recherches`, n: () => 3, v: S => S.rech.faits.length, si: G => G.nbPieces('rech') && Object.keys(D.RECHERCHES).length - G.S.rech.faits.length >= 4 }, etudes: { t: n => `Terminer ${n} études cliniques`, n: () => 3, v: S => S.lab.fin, si: G => G.lbOuvert() && G.lbTravail() }, projet: { t: n => `Terminer ${n} étapes de grand projet`, n: () => 2, v: S => S.pj.et, si: G => G.pjListe().some(p => p.ok) || G.S.pj.k },
  plans: { t: n => `Réussir ${n} plans blancs`, n: () => 3, v: S => S.st.plansOk, si: G => G.nbPieces('sau') && G.S.niv > 2 }, satis: { t: n => `Finir l’année avec ${n} % de satisfaction`, n: G => Math.round(borne(G.satisf() + 5, 60, 90)), fin: 1, si: G => G.satisf() < 86, a: G => Math.round(G.satisf()) },
  rapide: { t: n => `Voir rapidement ${n} % des patients sur l’année`, n: G => Math.round(borne(G.fxRapide() + 6, 35, 90)), fin: 1, si: G => G.fxRapide() < 86, a: G => G.S.an && G.S.an.vu[0] ? Math.round(G.S.an.vu[1] / G.S.an.vu[0] * 100) : 0 },
};

Object.assign(Jeu.prototype, {
  initFlux() { // aussi pour les parties d'avant : les soins déjà donnés comptent pour les étoiles
    const S = this.S, F = S.flux ||= { v: [], libre: { med: 'dispo', inf: 'dispo', acc: 'dispo' }, bud: 3000, dep: 0, cadre: 0, s: {}, ch: {}, vu: [0, 0], vup: null, eco: 0 };
    if (!S.serv) { S.serv = {}; for (const k in SERVICES) S.serv[k] = SERVICES[k].t.reduce((t, x) => t + (S.st.actes[x] || 0), 0) * (k === 'consult' ? .45 : .9); if (S.scen) this.svSemer(S.niv); }
    S.pj ||= { fini: [], k: null, i: 0, av: 0, et: 0 }; if (S.an === undefined) S.an = null; S.anh ||= []; for (const t in PIECES) if (PIECES[t].staff.length && t !== 'rech') F.s[t] ||= PIECES[t].t < 5 ? [7, 2] : PIECES[t].t < 10 ? [5, 1] : [3, 0];
  },

  // --- Affluence ----------------------------------------------------------------------
  fxVague(t = this.S.t) { return this.S.flux.v.find(v => t >= v.deb && t < v.fin) || null; },
  fxJour(j) { if (this.S.niv < 2) return 1; const v = this.fxVague((j + .5) * JOUR); return SEMAINE[j % 7] * (v ? VAGUES[v.k].x : 1); },
  affluence() { return this.fxJour(Math.floor(this.S.t / JOUR)) * (this.fxAide() === 2 ? .75 : 1) * ((this.fxVague() || {}).lab ? .7 : 1); },
  fxNiveau(x = this.affluence()) { return x >= NIVA[2].a ? 2 : x >= NIVA[1].a ? 1 : 0; },
  fxPrevision(n = 10) { const j = Math.floor(this.S.t / JOUR), l = []; for (let i = 0; i < n; i++) { const v = this.fxVague((j + i + .5) * JOUR), su = v && (i <= ANNONCE || v.dit); l.push({ j: j + i, x: su || !v ? this.fxJour(j + i) : this.fxJour(j + i) / VAGUES[v.k].x, v: su ? v.k : null }); } return l; }, // une vague n'apparaît qu'une fois annoncée
  fxAnnoncee() { return this.S.flux.v.find(v => v.dit && v.deb > this.S.t) || null; },
  fxPoids(k) { const v = this.fxVague(); return v && VAGUES[v.k].m[k] || 1; },
  fxVagues() {
    const S = this.S, F = S.flux; if (S.niv < 2) return; const z = F.v[0]; if (z && z.fin + (VAGUES[z.k].ex ? CRISE.suite * JOUR : 0) < S.t) { if (VAGUES[z.k].ex) this.fxBilan(z); F.v.shift(); }
    if (S.niv >= CRISE.niv) F.crise ||= S.t + alea(3, 6) * MOIS;
    while (F.v.length < 2) { const a = F.v[F.v.length - 1], deb = Math.max(a ? a.fin : S.t, S.t) + alea(a ? 3 : 5, 9) * JOUR, sais = Math.floor(((deb / MOIS + 1) % 12) / 3) % 4, ap = a && VAGUES[a.k].ex, cr = !ap && F.crise > 0 && deb >= F.crise, l = Object.keys(VAGUES).filter(k => k !== (a && a.k) && k !== F.der && VAGUES[k].sais.includes(sais) && (VAGUES[k].niv || 1) <= S.niv && !VAGUES[k].ex === !cr), j = Math.round(deb / JOUR) + (ap ? CRISE.suite - 2 : 0), k = ap || !l.length ? 'accalmie' : pris(l); F.der = k; if (cr) F.crise = deb + alea(9, 15) * MOIS; F.v.push({ k, deb: j * JOUR, fin: (j + Math.round(cr ? alea(7, 9) : k === 'accalmie' || k === 'pont' ? alea(3, 5) : alea(4, 8))) * JOUR }); } // après une crise, toujours une accalmie
    for (const v of F.v) { if (!v.dit && v.deb - S.t < ANNONCE * JOUR) { if (VAGUES[v.k].ex) { if (S.att) continue; v.dit = 1; S.att = { type: 'crise', k: v.k }; this.emet('attente', S.att); continue; } v.dit = 1; this.emet('vague', v, VAGUES[v.k], 0); } if (v.dit === 1 && S.t >= v.deb) { v.dit = 2; v.g = S.st.gueris; v.vu = [0, 0]; this.emet('vague', v, VAGUES[v.k], 1); } }
  },

  fxCrise() { const v = this.S.flux.v[0]; return v && VAGUES[v.k].ex && this.S.t >= v.deb && this.S.t < v.fin + CRISE.suite * JOUR ? v : null; }, // la crise et ses suites
  fxAide() { const v = this.fxCrise(); return v ? v.cr || 0 : 0; }, // 1 : renforts, 2 : poste avancé
  fxPreparer(i) { const S = this.S, v = S.flux.v.find(v => VAGUES[v.k].ex && v.deb > S.t - JOUR), c = i === 0 ? CRISE.renfort(S.niv) : i === 1 ? CRISE.tente(S.niv) : 0; if (!v || !c || S.cash < c) return ''; this.gain(-c, 'divers', null, 'crise'); v.cr = i + 1; return ''; },
  fxTenue(v = this.fxCrise()) { return v && v.vu && v.vu[0] ? v.vu[1] / v.vu[0] * 100 : 100; },
  fxBilan(v) { // une crise bien tenue rapporte, une crise mal tenue ne coûte rien de plus
    const S = this.S, q = this.fxTenue(v), n = q >= CRISE.haut ? 2 : q >= CRISE.tenu ? 1 : 0, prime = CRISE.prime(S.niv) * n; if (n) { this.gain(prime, 'primes', null, 'crise'); this.rep(10 * n); this.moral(6 * n); } this.emet('fincrise', VAGUES[v.k], { q: Math.round(q), n, prime, vus: v.vu ? v.vu[0] : 0, gueris: Math.round(S.st.gueris - (v.g || 0)) });
  },

  // --- Salles ouvertes, fermées ou automatiques. p.mo : 0 ouverte, 1 fermée, 2 automatique ; p.cl : n'accueille plus personne -------
  fxGeree(p) { return PIECES[p.t].staff.length > 0 && p.t !== 'rech'; },
  fxFermee(p) { return !!p.cl && !p.q.length && !p.po.some(a => a); }, // les patients déjà là sont soignés avant la fermeture
  fxDe(t) { return this.S.pieces.filter(p => p.t === t); },
  fxTypes() { const c = {}; for (const p of this.S.pieces) if (this.fxGeree(p)) c[p.t] = (c[p.t] || 0) + 1; return Object.keys(PIECES).filter(t => c[t] > 1); }, // types que l'on peut gérer : au moins deux salles
  fxSeules() { const c = {}; for (const p of this.S.pieces) if (this.fxGeree(p)) c[p.t] = (c[p.t] || 0) + 1; return Object.keys(c).filter(t => c[t] === 1); },
  fxRegler(p, m) { // vrai si le réglage est accepté
    if (m === 2 && !this.S.flux.cadre) return false; const l = this.fxDe(p.t); if (m === 1 && l.length < 2) return false; p.mo = m; if (m === 0) p.cl = 0; if (m === 1) { p.cl = 1; if (!l.some(q => !q.cl && q.us > 0)) { const o = this.fxMeilleures(l.filter(q => q !== p))[0]; o.cl = 0; if (o.mo === 1) o.mo = 0; } } this._tf = 0; this.tAff = 0; this.emet('plan'); return true;
  },
  fxToutAuto(m = 2) { for (const t of this.fxTypes()) for (const p of this.fxDe(t)) this.fxRegler(p, m); },
  fxSeuil(t, i, d) { const s = this.S.flux.s[t]; if (i) s[1] = borne(s[1] + d, 0, s[0] - 1); else s[0] = borne(s[0] + d, s[1] + 1, 20); },
  fxMeilleures(l) { return [...l].sort((a, b) => (b.us > 0) - (a.us > 0) || b.niv - a.niv || Object.keys(b.equ || {}).length - Object.keys(a.equ || {}).length || this.lay.get(b.id).n - this.lay.get(a.id).n || a.id - b.id); },
  fxSalles() {
    const S = this.S, F = S.flux, vagueDemain = F.cadre && this.fxNiveau(this.fxJour(Math.floor(S.t / JOUR) + 1)) === 2; const c = new Map(); for (const p of S.pieces) if (this.fxGeree(p)) { if (!c.has(p.t)) c.set(p.t, []); c.get(p.t).push(p); }
    for (const [t, l] of c) {
      if (l.length < 2) { l[0].cl = 0; continue; } const au = l.filter(p => p.mo === 2 && F.cadre); for (const p of l) { if (p.mo === undefined) p.mo = l.length > 2 && l.every(q => q === p || q.mo === 2) ? 2 : 0; if (p.mo === 0 || (p.mo === 2 && !F.cadre)) p.cl = 0; }
      const ouv = () => l.filter(p => !p.cl), ok = () => ouv().filter(p => p.us > 0 || !PIECES[t].mach); if (!ok().length) { const p = this.fxMeilleures(l.filter(p => p.cl))[0]; if (p) { p.cl = 0; F.ch[t] = S.t; if (p.mo === 1) { p.mo = 0; this.log('bon', PIECES[t].nom + ' : une salle rouvre, l’autre est arrêtée', p); } } continue; }
      if (!au.length || S.t - (F.ch[t] || 0) < JOUR * .75) continue; const o = ok(), att = o.reduce((n, p) => n + p.q.length, 0), [so, sf] = F.s[t], haut = Math.max(sf + 1, vagueDemain ? Math.ceil(so * .6) : so);
      if (att >= haut * o.length) { const p = this.fxMeilleures(au.filter(p => p.cl))[0]; if (p) { p.cl = 0; F.ch[t] = S.t; this.emet('salle', p, 1); } }
      else if (o.length > 1 && att <= sf * o.length && !vagueDemain) { const x = this.fxMeilleures(au.filter(p => !p.cl)).pop(); if (!x) continue; const reste = o.filter(p => p !== x), occ = l.reduce((n, p) => n + p.po.filter(a => a).length, 0); if (reste.length && occ + att <= reste.reduce((n, p) => n + this.lay.get(p.id).n, 0) + sf * reste.length) { x.cl = 1; F.ch[t] = S.t; this.emet('salle', x, 0); } }
    }
  },
  recruterCadre() { const S = this.S; if (S.flux.cadre || S.niv < CADRE.niv || S.cash < CADRE.prime) return false; this.gain(-CADRE.prime, 'salaires', null, 'embauche'); S.flux.cadre = { nom: pris(D.PRENOMS) + ' ' + pris(NOMS) }; return true; },
  renvoyerCadre() { const S = this.S; if (!S.flux.cadre) return false; S.flux.cadre = 0; for (const p of S.pieces) if (p.mo === 2) { p.mo = 0; p.cl = 0; } return true; },
  salCadre() { return this.S.flux.cadre ? CADRE.sal(this.S.niv) : 0; },
  fxEntretien(p) { return Math.min(1, (p.fs || 0) / MOIS) * .5; }, // une salle fermée consomme moitié moins

  // --- Personnel libre ------------------------------------------------------------------
  fxLibres() {
    const S = this.S, F = S.flux; for (const s of S.staff) if (s.vac && s.pi) { const p = this.id.get(s.pi); if (!p || (s.vac === 3 ? !S.rech.cours || S.staff.some(a => a.spec === 'rch' && a.e === 'libre' && !a.form) : !p.q.length && !p.po.some(a => a))) this.liberer(s); }
    const dort = s => { if (!s.pi || s.vac || s.e !== 'poste' || s.spec === 'rch') return false; const p = this.id.get(s.pi); return p && p.t !== 'rech' && !p.q.length && !p.po.some(a => a); }; for (const s of S.staff) if (dort(s) && this.id.get(s.pi).cl) this.liberer(s); // une salle fermée rend son équipe
    const li = S.staff.filter(s => s.role !== 'tec' && !s.form && !s.pp && ((s.e === 'libre' && !s.pi) || (F.libre[s.role] !== 'dispo' && dort(s)))); for (const s of S.staff) if (!li.includes(s)) s.li = 0; const reste = {}; for (const s of li) reste[s.role] = (reste[s.role] || 0) + 1;
    const calme = this.fxNiveau() < 2 && this.fxNiveau(this.fxJour(Math.floor(S.t / JOUR) + 1)) < 2 && this.fxNiveau(this.fxJour(Math.floor(S.t / JOUR) + 2)) < 2;
    for (const s of li) {
      if (!s.li) { s.li = S.t; continue; } if (S.t - s.li < (s.pi ? 9 : 4)) continue; const m = F.libre[s.role]; if (!m || m === 'dispo') continue; const seul = reste[s.role] < 2; let ok = false;
      if (m === 'repos' || (m === 'auto' && s.en < 72)) ok = s.en < 90 && this.fxRepos(s);
      if (!ok && (m === 'rech' || m === 'auto') && s.role === 'med') ok = this.fxAider(s);
      if (!ok && (m === 'renfort' || m === 'auto')) ok = this.fxRenfort(s);
      if (!ok && (m === 'forme' || (m === 'auto' && calme)) && !seul && !(s.spec && S.staff.filter(a => a.spec === s.spec && !a.form).length < 2)) ok = this.fxFormer(s);
      if (ok) { reste[s.role]--; s.li = 0; }
    }
  },
  fxRepos(s) { if (!this.nbPieces('repos')) return false; const m = this.posteLibre('repos', s); if (!m) return false; this.liberer(s); s.e = 'repos'; s.vac = 1; this.prendre(s, m[0], m[1]); return true; },
  fxAider(s) { const S = this.S; if (!S.rech.cours) return false; for (const p of S.pieces) if (p.t === 'rech' && S.staff.filter(a => a.pi === p.id).length < this.lay.get(p.id).n) { this.fxPoste(s, p, 0, 3); return true; } return false; },
  fxRenfort(s) { // une place de travail libre dans une salle chargée : le soin va plus vite
    let b = null, bs = 1.5; for (const p of this.S.pieces) { if (!this.fxGeree(p) || p.t === 'accueil' || p.cl || (s.fixe && s.fixe !== p.t) || !p.po.some(a => a) || (PIECES[p.t].mach && p.us <= 0)) continue; const L = this.lay.get(p.id), be = this.besoin(p); PIECES[p.t].staff.forEach((q, i) => { if (q.r !== s.role || (q.spec && q.spec !== s.spec)) return; const h = this.S.staff.filter(a => a.pi === p.id && a.ri === i).length; if (h < be[i] || h >= Math.min(L.staff[i].length, be[i] * 2)) return; const x = p.q.length / L.n + 1; if (x > bs) { bs = x; b = [p, i]; } }); }
    if (!b) return false; this.fxPoste(s, b[0], b[1], 2); return true;
  },
  fxPoste(s, p, i, v) { this.liberer(s); s.pi = p.id; s.ri = i; s.e = 'poste'; s.la = false; s.sp = -1; s.vac = v; this.placer(s, p); },
  fxFormer(s) {
    const S = this.S, F = S.flux, c = this.coutForm(s); if (s.comp >= 5 || F.dep + c > F.bud || S.cash < c + 5000) return false; const pl = this.fxDe('form').reduce((n, p) => n + this.lay.get(p.id).postes.length, 0); if (S.staff.filter(a => a.form).length >= pl) return false;
    if (!this.former(s, null)) return false; F.dep += c; return true;
  },
  fxVitForm() { return this.pjEffet('form'); },

  // --- Attente : part des patients vus rapidement, attente moyenne ------------------------------
  fxVoir(d) { const S = this.S, v = d <= 2 * JOUR ? 1 : 0; S.flux.vu[0]++; S.flux.vu[1] += v; if (S.an) { S.an.vu[0]++; S.an.vu[1] += v; } const c = this.fxCrise(); if (c && c.vu) { c.vu[0]++; c.vu[1] += v; } },
  fxRapide() { const F = this.S.flux, a = F.vu[0] + (F.vup ? F.vup[0] : 0); return a ? (F.vu[1] + (F.vup ? F.vup[1] : 0)) / a * 100 : 100; },
  fxAttente() { const w = this.S.st.w, m = w && (w.c.total && w.c.total[0] > 4 || !(w.p && w.p.total) ? w.c.total : w.p.total); return m ? m[1] / m[0] / JOUR : 0; },

  // --- Étoiles des services ----------------------------------------------------------------
  svPts(k) { return this.S.serv[k] || 0; },
  svEt(k) { const v = this.svPts(k) / SERVICES[k].n; return PALIERS.filter(p => v >= p).length; },
  svDe(t) { return SV[t] ? this.svEt(SV[t]) : 5; }, // étoiles du service auquel appartient une pièce
  svActifs() { return Object.keys(SERVICES).filter(k => SERVICES[k].t.some(t => this.nbPieces(t))); },
  svTotal() { return Object.keys(SERVICES).reduce((n, k) => n + this.svEt(k), 0); },
  svPossibles() { return this.svActifs().length * 5; },
  svGagner(t, v) { const k = SV[t]; if (!k || !(v > 0)) return; const a = this.svEt(k); this.S.serv[k] = this.svPts(k) + v; const b = this.svEt(k); if (b > a) { this.rep(4 + b); this.emet('etoileserv', k, SERVICES[k], b); } },
  svActe(p, r) { if (!SV[r.t] || r.t === 'accueil') return; const w = p.w && p.w[p.w.length - 1], d = w && w[0] === r.t ? w[1] : 0; this.fxVoir(d); this.svGagner(r.t, borne(1 - .9 * (d - VITE) / (LENT - VITE), .1, 1)); },
  svGueri(p) { const v = new Set(); for (const [t] of p.w || []) if (SV[t] && t !== 'accueil') v.add(SV[t]); for (const k of v) this.svGagner(SERVICES[k].t[SERVICES[k].t.length - 1], .5); },
  svSemer(niv) { for (const k of this.svActifs()) { const e = borne(niv - 3, 0, 3); if (e) this.S.serv[k] = Math.max(this.svPts(k), SERVICES[k].n * PALIERS[e - 1]); } }, // hôpitaux de la carrière : des services déjà reconnus
  svBonus(t, x) { const k = SV[t]; if (!k) return 0; const e = this.svEt(k); let b = x === 'q' ? .006 * e : e > 4 ? .06 : 0; b += this.lbBonus(t, x); for (const f of this.S.pj.fini) { const q = PROJETS[f] && PROJETS[f].ef; if (q && q.s && q.s.includes(k)) b += q[x] || 0; } return b; },

  // --- Grands projets ----------------------------------------------------------------------
  pjEffet(x) { return this.S.pj.fini.reduce((n, k) => n + (PROJETS[k] && PROJETS[k].ef[x] || 0), 0); },
  pjPoids(k) { return this.S.pj.fini.some(f => PROJETS[f] && (PROJETS[f].ef.m || []).includes(k)) ? 1.35 : 1; },
  pjManque(k) { const P = PROJETS[k], S = this.S, l = []; if (S.niv < P.niv) l.push(D.NIVEAUX[P.niv - 1].nom); if (P.p && !this.nbPieces(P.p)) l.push(PIECES[P.p].nom); for (const s in P.et) if (this.svEt(s) < P.et[s]) l.push(`${SERVICES[s].nom} : ${P.et[s]} étoiles`); return l; },
  pjListe() { return Object.keys(PROJETS).filter(k => !this.S.pj.fini.includes(k)).map(k => ({ k, P: PROJETS[k], manque: this.pjManque(k), ok: !this.pjManque(k).length })); },
  pjPayer(k) { // lance un projet, ou son étape suivante
    const S = this.S, q = S.pj; if (q.k ? k !== q.k || !q.att : S.pj.fini.includes(k) || this.pjManque(k).length) return false; const i = q.k ? q.i : 0, c = this.pjPrix(k, i); if (S.cash < c) return false; this.gain(-c, 'travaux', null, 'projet'); Object.assign(q, { k, i, av: 0, att: 0 }); this.emet('plan'); return true;
  },
  pjConds() { const q = this.S.pj; if (!q.k) return []; const c = PROJETS[q.k].c[q.i]; return Object.keys(c).map(x => { const [t, f, s, m] = TENIR[x], v = f(this); return { t: t(c[x]), v: m(v), ok: s > 0 ? v >= c[x] : v <= c[x] }; }); },
  pjPrix(k, i) { return Math.round(PROJETS[k].prix[i] * (1 + .6 * (this.S.pj.nx || 0) * (PROJETS[k].x || 0)) / 1000) * 1000; },
  pjCout(k) { return PROJETS[k].prix.reduce((a, _, i) => a + this.pjPrix(k, i), 0); },
  pasProjet(dt) {
    const S = this.S, q = S.pj; if (!q.k || q.att) return; const P = PROJETS[q.k]; q.ok = this.pjConds().every(c => c.ok) ? 1 : 0; if (!q.ok) return; if ((q.av += dt) < P.mois[q.i] * MOIS) return;
    q.et++; q.i++; this.rep(6 + 3 * q.i); if (q.i < 3) { q.av = 0; q.att = 1; this.emet('etape', P, q.i); return; } const k = q.k; if (P.x) q.nx = (q.nx || 0) + 1; else q.fini.push(k); Object.assign(q, { k: null, i: 0, av: 0, att: 0 }); this.rep(30); this.moral(12); this.emet('projet', P, k);
  },

  // --- Objectifs de l'année -------------------------------------------------------------------
  anRythme(c) { const S = this.S, d = S.flux.mem || []; if (d.length > 1) { const a = d[0], b = d[d.length - 1]; return Math.max(c === 'gueris' ? 100 : 10, (b[c] - a[c]) / Math.max(1, d.length - 1) * 12); } return Math.max(c === 'gueris' ? 100 : 10, S.st[c] / Math.max(3, S.t / MOIS) * 14); },
  anNouvelle() { const S = this.S, l = [], dispo = Object.keys(ANNUELS).filter(k => !ANNUELS[k].si || ANNUELS[k].si(this)), av = (S.anh[S.anh.length - 1] || {}).k || []; while (l.length < 3 && dispo.length) { const fin = l.some(o => ANNUELS[o.k].fin), c = dispo.filter(k => (!fin || !ANNUELS[k].fin)), nv = c.filter(k => !av.includes(k)), k = pris(nv.length ? nv : c); if (!k) break; dispo.splice(dispo.indexOf(k), 1); l.push({ k }); } S.an = { n: S.anh.length + 1, deb: S.t, fin: S.t + 12 * MOIS, ex: 0, vu: [0, 0], prime: 8000 + 8000 * S.niv, o: l }; for (const o of l) { const A = ANNUELS[o.k]; o.n = A.n(this); o.b = A.fin ? 0 : A.v(S, this); } this.emet('annee', S.an); },
  anAvance(o) { const A = ANNUELS[o.k]; return A.fin ? A.a(this) : Math.max(0, A.v(this.S, this) - o.b); },
  anTexte(o) { return ANNUELS[o.k].t(o.n); },
  anGagner(o) { const S = this.S; o.ok = 1; this.gain(S.an.prime, 'primes', null, 'annuel'); this.rep(10); this.emet('objan', o, S.an.prime); },
  pasAnnee() { const S = this.S, a = S.an; if (!a) return; for (const o of a.o) if (!o.ok && !ANNUELS[o.k].fin && this.anAvance(o) >= o.n) this.anGagner(o); },
  anMois() { // en fin de mois
    const S = this.S, h = S.fin.hist[S.fin.hist.length - 1], a = S.an, M = S.flux.mem ||= []; M.push({ gueris: S.st.gueris, urgOk: S.st.urgOk }); if (M.length > 7) M.shift(); if (a) { a.ex += courant(h); if (S.t > a.fin - MOIS * .5) { for (const o of a.o) if (!o.ok && this.anAvance(o) >= o.n) this.anGagner(o); const n = a.o.filter(o => o.ok).length; if (n === a.o.length) { this.gain(a.prime, 'primes', null, 'annuel'); this.moral(10); } S.anh.push({ n: a.n, ok: n, sur: a.o.length, k: a.o.map(o => o.k) }); S.an = null; this.emet('finannee', a, n); } }
    if (!S.an && S.niv > 2) this.anNouvelle();
  },

  // --- Horloge ---------------------------------------------------------------------------------
  pasFlux(dt) {
    const S = this.S; for (const p of S.pieces) if (p.cl && this.fxFermee(p)) p.fs = (p.fs || 0) + dt; const v = this.fxAide() === 2 && this.fxCrise(); if (v && v.vu && S.t < v.fin) { const n = this.debit() * this.fxJour(Math.floor(S.t / JOUR)) * .25 * dt / JOUR; v.vu[0] += n; v.vu[1] += n; v.g -= n; } /* soignés au poste avancé */ this.pasProjet(dt); if ((this._tf = (this._tf || 0) - dt) > 0) return; this._tf = 1; this.fxVagues(); this.fxSalles(); this.fxLibres(); this.pasAnnee();
  },
  moisFlux() { const S = this.S, F = S.flux; F.eco = 0; for (const p of S.pieces) { F.eco += this.entretienPlein(p) * this.fxEntretien(p); p.fs = 0; } F.dep = 0; F.vup = F.vu; F.vu = [0, 0]; this.anMois(); },
});
R.FLUX = { CRISE, SEMAINE, JOURS, VAGUES, NIVA, LIBRE, BUDGETS, CADRE, SERVICES, PALIERS, SV, MODELE, NIV3, PROJETS, ETAPES, ANNUELS, TENIR };
})(typeof window !== 'undefined' ? window : globalThis);
