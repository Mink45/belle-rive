// Un joueur automatique, pour régler l'équilibre : node essais/robot.js [mode] [mois] [parties]. SCEN=cabinet joue un poste de la carrière, PARTIE=p.json reprend une partie, DUREE=50 s'arrête au bout de 50 secondes, SAUVE=p.json garde la partie.
require('../donnees.js'); require('../plans.js'); require('../moteur.js'); require('../flux.js'); require('../parcours.js'); require('../labo.js'); require('../smur.js'); require('../critique.js'); require('../carriere.js');
const { PIECES, RECHERCHES, AILES, OBJETS, MOIS } = D;
const mode = process.argv[2] || 'normal', mois = +process.argv[3] || 36, parties = +process.argv[4] || 1, bavard = parties === 1;
function placer(G, t, gw, gd) {
  const P = PIECES[t], w0 = Math.min(P.max[0], gw || P.min[0]), d0 = Math.min(P.max[1], gd || P.min[1]);
  if (G.S.cash < G.cout(t, w0, d0) * 1.1) return null; const l = [];
  for (const n of G.S.ailes) { const a = AILES[n - 1]; for (let r = 0; r < 4; r++) { const w = r % 2 ? d0 : w0, d = r % 2 ? w0 : d0; for (let z = a.z; z <= a.z + a.d - d; z++) for (let x = a.x; x <= a.x + a.w - w; x++) {
    // colle les pièces aux murs et entre elles, garde des couloirs de 2
    let s = 0; for (let i = -1; i <= w; i++) for (const zz of [z - 1, z + d]) { const c = MOTEUR.id(x + i, zz); if (zz < 0 || !G.own[c] || G.piece[c]) s++; } for (let i = 0; i < d; i++) for (const xx of [x - 1, x + w]) { const c = MOTEUR.id(xx, z + i); if (!G.own[c] || G.piece[c]) s++; }
    l.push([s / (w + d) + Math.random() * .2, x, z, w, d, r]); } } }
  l.sort((a, b) => b[0] - a[0]); let e = 0;
  for (const [, x, z, w, d, r] of l) { const q = G.testPiece(t, x, z, w, d, r); if (q.ok) return G.construire(t, x, z, w, d, r); if (q.err === 'Couperait un passage' && ++e > 25) break; }
  return null;
}
function objet(G, t, pres) { for (let i = 0; i < 60; i++) { const L = G.lay.get(pres.id), o = L.dehors, x = o[0] + Math.floor(Math.random() * 7) - 3, z = o[1] + Math.floor(Math.random() * 7) - 3, r = Math.floor(Math.random() * 4); if (G.testObjet(t, x, z, r).ok) return G.poserObjet(t, x, z, r); } }
function embaucher(G, role, spec) { let c = G.S.cand.filter(s => s.role === role && (spec ? s.spec === spec : true)).sort((a, b) => (spec ? 0 : (a.spec ? 1 : 0) - (b.spec ? 1 : 0)) || b.comp - a.comp)[0]; if (!c) return null; return G.recruter(c.id); }
function jouer() {
  const SC = process.env.SCEN, PA = process.env.PARTIE && JSON.parse(require('fs').readFileSync(process.env.PARTIE, 'utf8')), G = SC ? CARRIERE.ouvrir(SC, mode) : new MOTEUR.Jeu(PA || MOTEUR.creer(mode)), T00 = G.S.t, S = G.S, J = { niv: [], pire: 1e9, n: 0 }; let plein = 0;
  G.on('niveau', () => J.niv.push((S.t / MOIS).toFixed(1))); G.on('attente', () => J.n++);
  const nb = (r, k) => S.staff.filter(s => s.role === r && (!k || s.spec === k)).length;
  J.but = {}; G.on('objectif', i => { J.but[i] = +((S.t - T00) / MOIS).toFixed(1); });
  if (SC) { if (S.niv === 1) { placer(G, 'pharma'); placer(G, 'soins'); embaucher(G, 'inf'); embaucher(G, 'inf'); } } else if (!PA) for (const t of ['accueil', 'consult', 'pharma', 'soins']) placer(G, t); if (!SC && !PA) for (const r of ['acc', 'med', 'inf', 'inf']) embaucher(G, r); for (let i = 0; i < 3; i++) objet(G, 'banc', S.pieces[1]);
  const T0 = Date.now(); let tb = 0;
  while (S.t < T00 + mois * MOIS && !(S.scen && S.scen.fini) && Date.now() - T0 < (+process.env.DUREE || 1e6) * 1000) {
    if (S.att) { if (S.att.type === 'faillite') { J.faillite = (S.t / MOIS).toFixed(1); break; } G.repondre(S.att.type === 'crit' ? 1 : S.att.type === 'plan' ? 0 : Math.random() < .5 ? 0 : 1); }
    G.pas(.1); J.pire = Math.min(J.pire, S.cash); J.max = Math.max(J.max || 0, S.pat.length); if ((tb -= .1) > 0) continue; tb = 5;
    const marge = G.masse() * .9 + G.entretien() + G.admin(), benef = SC && S.fin.hist.length ? S.fin.hist.at(-1).r - S.fin.hist.at(-1).d + (S.fin.hist.at(-1).det.d.travaux || 0) : 1, du = S.niv < (SC ? 5 : 3) ? 0 : Object.values(G.prevision()).reduce((t, o) => t + Object.values(o).reduce((a, b) => a + b, 0), 0), ok = v => S.cash - v > du * 1.05 && S.cash - v > marge * (S.niv > 1 ? 1 : .3) * (!SC || S.niv < 3 ? 1 : benef < 0 ? 2.2 : 1.5);
    if (G.lbOuvert()) S.lab.auto = 1; if (!S.rech.cours) { const l = Object.keys(RECHERCHES).filter(k => G.rechOk(k)).sort((a, b) => RECHERCHES[a].cout * (SC === 'institut' && /onco|prec/.test(a) ? .1 : 1) - RECHERCHES[b].cout * (SC === 'institut' && /onco|prec/.test(b) ? .1 : 1)); if (l.length && G.nbPieces('rech')) G.lancer(l[0]); }
    // bâtir ce qui manque
    const veut = ['wc', 'repos', 'labo', 'radio', 'platre', 'rech', 'sau', 'hospi', 'cardio', 'psy', 'echo', 'bloc', 'kine', 'scan', 'mater', 'dialyse', 'cafe', 'form', 'cathe', 'rea', 'irm', 'onco', 'medint'].sort((a, b) => SC === 'institut' ? (b === 'onco') - (a === 'onco') : 0).filter(t => G.debloque(t) && !G.nbPieces(t));
    if (S.st.gueris > 5 && nb('tec') < 1 + Math.floor(S.pieces.length / 9) && ok(2000)) embaucher(G, 'tec');
    let fait = false;
    const qc = S.pieces.filter(p => p.t === 'consult'), qn = qc.reduce((n, p) => n + p.q.length, 0); if (qn > 9 * qc.length && nb('med') > qc.length - 1 && S.cash > 9000 + G.masse() && qc.length < 1 + S.st.gueris / 60 && qc.length < 8) { if (placer(G, 'consult')) { embaucher(G, 'med'); fait = true; } else plein++; }
    if (!fait) for (const t of veut) { if (S.t < T00 + 1.2 * MOIS * !SC && !['wc', 'repos'].includes(t)) continue; if (!ok(PIECES[t].prix * 1.2 + 3000)) break; const P = PIECES[t]; if (placer(G, t, P.min[0] + (['hospi', 'sau', 'rea', 'dialyse', 'onco', 'mater', 'rech', 'medint'].includes(t) ? 2 : 0), P.min[1])) { fait = true; break; } plein++; }
    const sat = S.pieces.map(r => [r.q.length / G.lay.get(r.id).n, r]).filter(a => a[0] > 7 && a[1].t !== 'rech' && a[1].t !== 'consult' && !(SC && a[1].t === 'accueil' && G.nbPieces('accueil') > 1)).sort((a, b) => b[0] - a[0])[0];
    if (!fait && sat && ok(PIECES[sat[1].t].prix * 1.3 + 4000)) { const tx = sat[1].tx, P = PIECES[sat[1].t]; if (tx > .4) { if (!placer(G, sat[1].t, P.min[0] + 1)) plein++; } }
    if (plein > 3) { const a = AILES.filter(a => G.aileOk(a) && a.niv <= S.niv).sort((a, b) => a.prix - b.prix)[0]; if (a && ok(a.prix)) { G.acheterAile(a.id); plein = 0; } }
    if (S.niv === 3 && S.ailes.length < 2 && ok(32000)) G.acheterAile(2); if (S.niv >= 5 && S.ailes.length < 6) { const a = AILES.filter(a => G.aileOk(a) && a.niv <= S.niv).sort((a, b) => a.prix - b.prix)[0]; if (a && ok(a.prix)) G.acheterAile(a.id); }
    // recruter selon les conseils
    const c = G.conseils().find(c => c.go.staff); if (c && ok(6000) && !(SC && S.niv > 3 && /débordée/.test(c.t) && G.masse() > .5 * (S.fin.hist.at(-1)?.r || 0))) { const m = /un·e (\S+)/.exec(c.t), k = m && Object.keys(D.SPECS).find(k => D.SPECS[k].nom.toLowerCase().startsWith(m[1])); embaucher(G, c.go.staff, k); }
    for (const [r, f] of [['med', 1.15], ['inf', 1.2]]) { const post = S.pieces.reduce((n, p) => n + G.besoin(p).reduce((a, b, i) => a + (PIECES[p.t].staff[i].r === r && p.t !== 'rech' && (p.q.length || p.po.some(x => x)) ? b : 0), 0), 0); if (nb(r) < post * f && ok(9000) && G.masse() < (SC ? .5 : 1.05) * (S.fin.hist.length ? S.fin.hist.at(-1).r : SC ? 0 : 1e9)) embaucher(G, r); }
    if (S.objets.length < S.pieces.length * 2 && ok(1500)) { const p = S.pieces[Math.floor(Math.random() * S.pieces.length)]; if (!PIECES[p.t].ouvert) objet(G, ['banc', 'banc', 'plante', 'distrib', 'poubelle'][Math.floor(Math.random() * 5)], p); }
    // équipements : EQ=0 pour jouer sans
    if (process.env.EQ !== '0' && S.niv > 1 && (J.te = (J.te || 0) + 1) % 3 === 0 && ok(SC && S.niv > 3 ? 40000 : 20000)) { const l = []; for (const p of S.pieces) if (p.n || !G.aNiveaux(p.t)) for (const k in D.EQUIP[p.t]) D.EQUIP[p.t][k][3].forEach((m, i) => { if (i > G.installe(p, k) && G.equipOuvert(p, k, i) && ok(G.coutEquip(p, k, i) + (SC && S.niv > 3 ? 30000 : 16000))) l.push([p, k, i]); }); if (l.length) G.equiper(...l[Math.floor(Math.random() * l.length)]); }
    // flux et projets : FLUX=0 pour jouer sans (FX=0 dans l'environnement)
    if (process.env.FX !== '0') { const F = S.flux; if (!F.cadre && S.niv >= 3 && ok(25000)) { G.recruterCadre(); for (const r of ['med', 'inf', 'acc']) F.libre[r] = 'auto'; } if (F.cadre) for (const t of G.fxTypes()) for (const p of G.fxDe(t)) if (p.mo !== 2) G.fxRegler(p, 2); F.bud = ok(60000) ? 8000 : 0;
      const q = S.pj, k = q.k ? (q.att ? q.k : null) : G.pjListe().filter(p => p.ok).sort((a, b) => a.P.prix[0] - b.P.prix[0])[0]?.k; if (k && ok(D && G.pjPrix(k, q.k ? q.i : 0) + 30000)) G.pjPayer(k); }
    // service d'ambulances : SMUR=0 pour jouer sans
    if (process.env.SMUR !== '0' && G.nbPieces('sau')) { const q = S.smur, V = SMUR.VEHICULES, choix = t => Object.keys(V[t]).filter(k => V[t][k].niv <= S.niv && ok(V[t][k].prix * 1.6)); if (!q) { if (ok(60000) && (!SC || SC === 'col' || S.fin.hist.length > 2)) G.acheterBase(); } else { q.auto = true; if (q.ry.k === 0 && !q.app.length && ok(40000)) G.exercer(q.veh); for (const v of q.veh) if (G.aChoisir(v)) G.specialiser(v, Object.keys(SMUR.SPEQ).filter(k => !G.sait(v, k))[Math.floor(Math.random() * 4)]);
      const a = choix('amb'), h = choix('hel'); if (a.length && G.peutVehicule('amb')) G.acheterVehicule('amb', a[Math.floor(Math.random() * a.length)]); else if (ok(90000) && q.places < Math.min(4, S.niv - 1)) G.acheterPlace(); else if (ok(130000) && !q.heli) G.acheterHeli(); else if (h.length && G.peutVehicule('hel')) G.acheterVehicule('hel', h[Math.floor(Math.random() * h.length)]);
      if (ok(90000)) for (const v of q.veh) { const l = G.materielsDe(v).filter(k => !v.eq.includes(k)); if (l.length && G.materiel(v, l[Math.floor(Math.random() * l.length)])) break; const k = choix(v.t).find(k => V[v.t][k].prix > G.modele(v).prix * 1.4); if (k && Math.random() < .1 && G.echanger(v, k)) break; } } }
    if (ok(SC && S.niv > 3 ? 50000 : 15000)) for (const p of S.pieces) if (G.peutNiveau(p)) { G.moderniser(p); break; }
    if (SC && S.cash < -5000 && G.plafondPret() - S.pret > 20000) G.emprunter(40000); if (S.pret && S.cash > S.pret + marge * (SC ? 1.6 : 1)) G.rembourser(S.pret); if (SC && G.moralMoyen() < 45 && ok(4000) && Math.random() < .05) for (const s of S.staff) if (s.mo < 30) G.augmenter(s);
    if (ok(30000) && S.pret === 0 && Math.random() < .02) for (const s of S.staff) if (s.mo < 40) G.augmenter(s);
  }
  J.ms = Date.now() - T0; const f = S.fin.hist;
  if (bavard) { for (const h of f) console.log(String(Math.round(h.t / MOIS)).padStart(3), 'recettes', String(h.r).padStart(7), 'dépenses', String(h.d).padStart(7), 'caisse', String(h.cash).padStart(8), 'rép', h.rep, process.env.DET ? JSON.stringify(h.det.d) : '');
    console.log('actes', JSON.stringify(S.st.actes)); console.log('manque', JSON.stringify(S.manque), 'transf', JSON.stringify(S.transf)); console.log('pièces', S.pieces.map(p => p.t + (p.us < 40 ? '!' : '') + ':' + p.q.length).join(' ')); console.log('staff', S.staff.length, 'moral', G.moralMoyen() | 0, 'hyg', G.hygiene(), 'énergie', S.staff.map(s => s.en | 0).join(',')); console.log(G.conseils().slice(0, 6).map(c => c.t)); console.log('état patients', S.pat.reduce((o, p) => (o[p.e] = (o[p.e] || 0) + 1, o), {})); }
  if (SC) return console.log(SC, S.scen.fini ? 'RÉUSSI en ' + G.scenMois().toFixed(1) + ' mois, ' + S.scen.et + ' étoiles' : 'non fini', J.faillite ? 'FAILLITE ' + J.faillite : '', 'caisse', S.cash | 0, 'pire', J.pire | 0, 'rép', S.rep | 0, 'niv', S.niv, 'crit', JSON.stringify(S.st.crit), G.scenButs().map((b, i) => `${b.b.t.slice(0, 34)}: ${b.a}/${b.t}${J.but[i] !== undefined ? ' @' + J.but[i] : ''}`).join(' | ')), J;
  console.log(JSON.stringify({ mode, mois: +(S.t / MOIS).toFixed(1), niv: S.niv, fini: S.fini, passages: J.niv, cash: S.cash | 0, pire: J.pire | 0, rep: S.rep | 0, gueris: S.st.gueris, morts: S.st.morts, partis: S.st.partis, echecs: S.st.echecs, transf: S.st.transf, urg: S.st.urgOk, smur: S.smur ? [S.smur.veh.map(v => v.k).join('+'), S.smur.st.prim, S.smur.st.sec, S.smur.st.sort, S.smur.st.grosok + '/' + S.smur.st.gros] : 0, plans: S.st.plansOk + '/' + (S.st.plansOk + S.st.plansKo), rech: S.rech.faits.length, et: G.svTotal(), proj: S.pj.fini.join('+') + (S.pj.k ? '(' + S.pj.k + S.pj.i + ')' : ''), sat: Math.round(G.satisf()), mor: Math.round(G.moralMoyen()), hyg: Math.round(G.hygiene()), vit: Math.round(G.fxRapide()), pjok: S.pj.ok, an: S.anh.map(a => a.ok + '/' + a.sur).join(' '), equ: S.pieces.reduce((n, p) => n + Object.keys(p.equ || {}).length, 0), ailes: S.ailes.length, pieces: S.pieces.length, staff: S.staff.length, attente: S.st.attente | 0, maxpat: J.max, faillite: J.faillite, ms: J.ms }));
  if (process.env.SAUVE) require('fs').writeFileSync(process.env.SAUVE, G.sauver());
  const t = G.sauver(), G2 = new MOTEUR.Jeu(JSON.parse(t)); for (let i = 0; i < 200; i++) { if (G2.S.att) G2.repondre(1); G2.pas(.1); } return J;
}
for (let i = 0; i < parties; i++) jouer();
