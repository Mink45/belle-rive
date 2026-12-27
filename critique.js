// Cas critiques : un patient grave que l'on n'arrive pas à stabiliser. Plusieurs services se relaient pour le sauver. Aucun affichage ici.
(function (R) {
'use strict';
const { MALADIES, PIECES, MODES, MOIS } = D, Jeu = MOTEUR.Jeu, borne = MOTEUR.borne;
const alea = (a, b) => a + Math.random() * (b - a), pris = a => a[Math.floor(Math.random() * a.length)];
// ex : examens qui révèlent la cause. soin : ce qu'apporte chaque service. mal : maladies qui y mènent volontiers.
const CAUSES = {
  resp: { nom: 'Détresse respiratoire', signe: 'Respiration rapide et difficile, lèvres bleutées.', ex: ['radio', 'scan', 'labo'], soin: { rea: 44, sau: 27, hospi: 21 }, mal: ['pneumo', 'asthmeg', 'monox', 'embolie', 'anaph', 'tubercu', 'muco'] },
  hemo: { nom: 'Hémorragie interne', signe: 'Tension effondrée, teint très pâle, ventre dur.', ex: ['scan', 'echo', 'labo'], soin: { bloc: 46, cathe: 24, rea: 22, sau: 21, hospi: 7 }, mal: ['plaie', 'trauma', 'polytrau', 'appendi', 'hanche', 'naisurg', 'naissance'] },
  sepsis: { nom: 'Choc septique', signe: 'Forte fièvre, confusion, marbrures sur les jambes.', ex: ['labo', 'scan', 'echo'], soin: { rea: 44, hospi: 27, sau: 23, bloc: 17, dialyse: 14 }, mal: ['pyelo', 'peritonite', 'septi', 'mening', 'palu', 'diverti', 'lithrenale', 'leucemie', 'lymphome'] },
  coeur: { nom: 'Défaillance cardiaque', signe: 'Pouls irrégulier, douleur qui serre la poitrine.', ex: ['cardio', 'labo', 'echo'], soin: { cathe: 47, rea: 28, sau: 27, hospi: 19 }, mal: ['infarctus', 'inscard', 'angor', 'arythmie', 'anaph'] },
  rein: { nom: 'Défaillance rénale', signe: 'Jambes gonflées, grande fatigue, presque plus d’urines.', ex: ['labo', 'echo'], soin: { dialyse: 47, rea: 27, hospi: 24, sau: 20 }, mal: ['deshy', 'renale', 'lithrenale', 'septi'] },
  cerveau: { nom: 'Œdème cérébral', signe: 'Somnolence, une pupille plus large que l’autre.', ex: ['scan', 'irm'], soin: { bloc: 40, rea: 37, sau: 15, hospi: 13 }, mal: ['avc', 'mening', 'polytrau', 'monox'] },
};
const GESTES = { sau: 'Oxygène, remplissage, surveillance rapprochée', rea: 'Soutien des organes vitaux', bloc: 'Opérer en urgence', cathe: 'Rouvrir ou fermer une artère', hospi: 'Traitement renforcé par perfusion', dialyse: 'Épurer le sang', labo: 'Analyses en urgence', radio: 'Cliché du thorax', echo: 'Regarder le cœur et l’abdomen', scan: 'Imagerie complète', irm: 'Imagerie fine du cerveau', cardio: 'Enregistrer le cœur' };
const SOINS = ['sau', 'rea', 'bloc', 'cathe', 'hospi', 'dialyse'], EXAMS = ['labo', 'radio', 'echo', 'cardio', 'scan', 'irm'];
const K = .82, CHUTE = .57, REFLEXION = 24, REDITE = .58, ESSAIS = 2, STABLE = 92; // efficacité, stabilité perdue par seconde, délai avant que l'équipe tranche, effet d'une répétition, tentatives par service, seuil gagné
const moyen = t => Object.values(CAUSES).reduce((s, c) => s + (c.soin[t] || 4), 0) / Object.keys(CAUSES).length;

Object.assign(Jeu.prototype, {
  initCrit() { const S = this.S; S.crit ||= { id: 0, proch: S.t + alea(.4, .9) * MOIS, auto: false, hist: [] }; S.st.crit ||= { n: 0, ok: 0, tr: 0, mo: 0 }; },
  actif(p) { return !!p.crit && !p.crit.fin; },
  critSalles() { return SOINS.filter(t => this.nbPieces(t)); },
  declencher(p, force) { // vrai si le patient devient un cas critique
    const S = this.S, M = MALADIES[p.m]; if (S.crit.id || p.critok || p.crit || p.plan || p.gros || S.plan || S.niv < 2 || !this.connue(p.m)) return false; if (!force && (S.t < S.crit.proch || M.grav < .34)) return false;
    const la = this.critSalles(), l = Object.entries(CAUSES).map(([k, c]) => { const v = la.map(t => c.soin[t] || 0).sort((a, b) => b - a); return [k, v.length > 1 && v[0] >= 20 && v[1] >= 13 ? (c.mal.includes(p.m) ? 18 : 1) : 0]; }).filter(a => a[1]); if (!l.length) return false;
    this.quitterFile(p); S.crit.id = p.id; S.st.crit.n++; p.urg = true; p.vip = 1; p.stab = 1; p.cert = 100; p.crit = { c: this.tirer(l), s: alea(38, 52), t0: S.t, dec: S.t, l: [], n: 0, connu: false, auto: !!S.crit.auto || !!S.att, eq: [], fin: null }; this.critAttente(p);
    if (!p.crit.auto) { S.att = { type: 'crit', id: p.id }; this.emet('attente', S.att); } else this.log('mal', p.nom + ' : cas critique, l’équipe se mobilise', p); this.emet('crit', p); return true;
  },
  critRepondre(A, i) { const p = this.id.get(A.id); if (!p || !p.crit) return ''; if (i > 0) p.crit.auto = true; if (i > 1) this.S.crit.auto = true; p.crit.dec = this.S.t; return ''; },
  critAttente(p) { const r = this.meilleure('sau', p) || this.S.pieces[0], q = p.derniere && this.id.get(p.derniere); if (q || r) this.attendre(p, q || r); p.pi = 0; p.e = 'crit'; p.crit.cible = null; p.crit.dec = this.S.t; },
  critPret(t) { // une salle de ce type peut-elle recevoir maintenant ?
    const P = PIECES[t], S = this.S; return S.pieces.some(r => r.t === t && !(P.mach && r.us <= 0)) && P.staff.every(q => S.staff.some(s => s.role === q.r && (!q.spec || s.spec === q.spec) && !s.form));
  },
  critAttenteDe(t) { // secondes avant qu'une place se libère, au mieux
    let m = 99; const P = PIECES[t]; for (const r of this.S.pieces) if (r.t === t && !(P.mach && r.us <= 0)) { const L = this.lay.get(r.id), lib = r.po.slice(0, L.postes.length).some(a => !a), eq = this.S.staff.some(s => s.pi === r.id), d = lib ? 0 : Math.min(...r.po.map(i => { const a = this.id.get(i); return a ? (1 - (a.av || 0)) * P.t / Math.max(.5, r.tx || 1) : 0; })); m = Math.min(m, d + (eq ? 0 : 5)); } return m;
  },
  critFois(p, t) { return p.crit.l.filter(a => a.t === t).length; },
  critOptions(p) { // tout ce que l'hôpital peut encore essayer
    const c = p.crit, C = CAUSES[c.c], o = []; for (const t of SOINS) if (this.nbPieces(t)) { const f = this.critFois(p, t), v = (C.soin[t] || 4) * REDITE ** f; if (f < ESSAIS) o.push({ t, k: 'soin', f, pret: this.critPret(t), att: this.critAttenteDe(t), avis: c.connu ? (v >= 32 ? 3 : v >= 15 ? 2 : 1) : 0 }); }
    if (!c.connu) for (const t of EXAMS) if (this.nbPieces(t) && !this.critFois(p, t)) o.push({ t, k: 'ex', f: 0, pret: this.critPret(t), att: this.critAttenteDe(t), avis: 0 }); return o;
  },
  critTenter(p, t) { // diriger le patient vers un service
    if (!this.actif(p) || !['crit', 'file'].includes(p.e) || !this.critOptions(p).some(o => o.t === t) || (p.e === 'file' && p.crit.cible === t)) return false;
    p.crit.cible = t; this.orienter(p, t); return true;
  },
  critEquipe(p, sauf) { // choix de l'équipe : bon sens et expérience, sans tout savoir
    const c = p.crit, C = CAUSES[c.c], l = this.critOptions(p).filter(o => o.pret && o.t !== sauf), ex = l.filter(o => o.k === 'ex');
    if (!c.connu && ex.length && c.s > 34 && c.l.filter(a => a.k === 'ex').length < 2 && Math.random() < .6) { const b = ex.filter(o => C.ex.includes(o.t)); return (b.length && Math.random() < .4 ? pris(b) : pris(ex)).t; }
    let m = null, mv = -1; for (const o of l) if (o.k === 'soin') { const vrai = C.soin[o.t] || 4, v = (c.connu ? vrai : .2 * vrai + .8 * moyen(o.t)) * REDITE ** o.f * alea(.85, 1.15) - Math.min(24, o.att); if (v > mv) { mv = v; m = o.t; } } return m;
  },
  critReste(p) { const c = p.crit, C = CAUSES[c.c]; return this.critOptions(p).filter(o => o.k === 'soin' && o.pret).reduce((s, o) => { let v = 0; for (let f = o.f; f < ESSAIS; f++) v += (c.connu ? 1.3 * (C.soin[o.t] || 4) : .5 * (C.soin[o.t] || 4) + .5 * moyen(o.t)) * REDITE ** f * K * .95; return s + v - 5; }, 0); }, // ce que l'hôpital peut encore apporter, à peu près
  pasCrit(p, dt) { // vrai si le patient n'a rien d'autre à faire pour l'instant
    const S = this.S, c = p.crit, md = MODES[S.mode].grav; if (p.e !== 'soin') c.s -= CHUTE * md * (p.e === 'crit' ? .5 : 1) * (1 + .08 * c.n) * dt; p.sante = borne(c.s, 1, 100); if (c.s <= 0) { this.critMort(p); return true; }
    if (p.e === 'crit') {
      if (S.t > c.dec + (c.auto ? 2.5 : REFLEXION)) { if (c.auto && c.n > 1 && this.critReste(p) < STABLE - c.s + 6 && this.critChances(p).ch > .22) this.critTransferer(p); else { const t = this.critEquipe(p); if (t) this.critTenter(p, t); else this.critTransferer(p); } } return true;
    }
    if (p.e === 'file' && S.t - p.debut > 15 && (c.auto || !this.critPret(c.cible))) { const t = this.critEquipe(p, c.cible); if (t) this.critTenter(p, t); else p.debut = S.t; } return false;
  },
  critActe(p, r, eq, comp) { // un service vient d'essayer
    const S = this.S, c = p.crit, C = CAUSES[c.c], av = c.s, k = PIECES[r.t].cat === 'diag' ? 'ex' : 'soin'; let b = 0; c.n++; p.derniere = r.id; for (const s of eq) if (!c.eq.includes(s.id)) c.eq.push(s.id);
    if (k === 'ex') { if (C.ex.includes(r.t)) { c.connu = true; b = 1; } if (!p.ex.includes(r.t)) p.ex.push(r.t); }
    else { const f = this.critFois(p, r.t), v = C.soin[r.t] || 4; b = v < 18 && r.t === 'bloc' && !c.connu ? -8 : v * K * (.74 + .07 * comp) * (c.connu ? 1.3 : 1) * REDITE ** f * (1 + .06 * (r.niv - 1)) * (1 + this.bon(r, 'q') + this.bon(r, 'cr')) * alea(.8, 1.2); c.s = Math.min(100, c.s + b); }
    c.l.push({ t: r.t, k, a: Math.round(av), b: Math.round(c.s), r: k === 'ex' ? b : 0, q: (eq.find(s => s.role === 'med') || eq[0] || {}).nom || '' }); if (c.s >= STABLE) return this.critSauve(p); if (c.s <= 0) return this.critMort(p); this.critAttente(p); this.emet('crit', p);
  },
  critClore(p, fin) { const S = this.S, c = p.crit; c.fin = fin; if (S.crit.id === p.id) { S.crit.id = 0; S.crit.proch = S.t + alea(.3, .65) * MOIS * (S.scen ? this.scen().critx || 1 : 1); } S.crit.hist.unshift({ id: p.id, nom: p.nom, age: p.age, m: p.m, c: c.c, l: c.l, fin, j: S.t, auto: c.auto ? 1 : 0 }); S.crit.hist.length = Math.min(S.crit.hist.length, 8); },
  critEqui(p, f) { for (const i of p.crit.eq) { const s = this.id.get(i); if (s && s.role) f(s); } },
  critSauve(p) {
    const S = this.S, M = MALADIES[p.m], c = p.crit; this.critClore(p, 'sauve'); S.st.crit.ok++; const r0 = S.rep; this.rep(26 + 6 * S.niv); this.critEqui(p, s => { this.xp(s, 26); s.mo = Math.min(100, s.mo + 8); });
    p.critok = 1; p.sante = 88; p.cert = 100; while (p.et < M.soin.length && (c.l.some(a => a.t === M.soin[p.et]) || !this.nbPieces(M.soin[p.et]))) p.et++; this.emet('critfin', p, 'sauve', S.rep - r0); if (p.et >= M.soin.length) this.partir(p, 'gueri'); else this.suite(p);
  },
  critEffort(p) { return Math.min(1, new Set(p.crit.l.map(a => a.t)).size / Math.min(4, Math.max(2, this.critSalles().length))); }, // a-t-on tout tenté ?
  critMort(p) { const S = this.S, r0 = S.rep; p.crit.eff = this.critEffort(p); this.critClore(p, 'mort'); S.st.crit.mo++; this.critEqui(p, s => { this.xp(s, 10); s.mo = Math.max(0, s.mo - 5); }); this.mourir(p); this.emet('critfin', p, 'mort', S.rep - r0); },

  // Transfert : par votre meilleur véhicule libre, sinon par le SAMU régional, plus long à venir.
  critVehicule() { const q = this.S.smur; return q ? q.veh.filter(v => this.libre(v) && this.modele(v).soin >= .45).sort((a, b) => this.modele(b).soin + (b.t === 'hel' ? .2 : 0) - this.modele(a).soin - (a.t === 'hel' ? .2 : 0))[0] : null; },
  critChances(p) { const v = this.critVehicule(), s = p.crit.s / 100; return { v, ch: v ? borne(.12 + .62 * s + .28 * this.modele(v).soin + (v.t === 'hel' ? .07 : 0), .1, .93) : borne(.12 + .68 * s, .08, .75) }; },
  critTransferer(p) {
    if (!this.actif(p) || !['crit', 'file'].includes(p.e)) return false; const S = this.S, { v, ch } = this.critChances(p); this.quitterFile(p); this.critClore(p, 'transf'); p.crit.ch = ch;
    if (v) {
      const q = S.smur, c = SMUR.CIBLES.reduce((a, b) => this.trajet(v, a.l) < this.trajet(v, b.l) ? a : b); p.e = 'quai'; p.couche = 1; p.pose = null; p.raison = 'Cas critique'; this.aller(p, MOTEUR.id(38, 37));
      const a = this.mission('sort', p.m, c.l, { nom: c.nom, p: p.id, s: p.sante, age: p.age, f: p.f, raison: 'Cas critique', crit: { id: p.id, nom: p.nom, ch } }); if (this.envoyer(v, a)) return true; q.app = q.app.filter(b => b !== a);
    }
    p.raison = 'Cas critique'; S.st.transf++; this.partir(p, 'transf'); p.couche = 1; this.critArrivee({ id: p.id, nom: p.nom, ch }); return true;
  },
  critArrivee(x) { // le CHU prend le relais
    const S = this.S, ok = Math.random() < x.ch, h = S.crit.hist.find(a => a.id === x.id), r0 = S.rep; if (h) h.fin = ok ? 'transfok' : 'transfko'; if (ok) { S.st.crit.tr++; this.rep(14); } else { S.st.crit.mo++; this.rep(-4); }
    this.log(ok ? 'bon' : 'mal', ok ? x.nom + ' est hors de danger au CHU' : x.nom + ' n’a pas survécu à son transfert'); this.emet('critfin', h || x, ok ? 'transfok' : 'transfko', S.rep - r0);
  },
});
R.CRIT = { CAUSES, GESTES, SOINS, EXAMS, REFLEXION, ESSAIS, STABLE };
})(typeof window !== 'undefined' ? window : globalThis);
