// Issue des cas critiques : node essais/critique.js partie.json [mois] [equipe|joueur] [flotte]
require('../donnees.js'); require('../plans.js'); require('../moteur.js'); require('../flux.js'); require('../parcours.js'); require('../labo.js'); require('../smur.js'); require('../critique.js');
const t = require('fs').readFileSync(process.argv[2], 'utf8'), mois = +process.argv[3] || 12, joueur = process.argv[4] === 'joueur', fl = process.argv[5];
const G = new MOTEUR.Jeu(JSON.parse(t)), S = G.S, r = {}, cs = {}, rep = {}; let nl = 0, d = 0, n = 0; S.att = S.plan = null; S.cash = 1e7; S.crit.proch = S.t + 60;
if (fl) { S.niv = 6; S.smur = null; if (!G.fait('heliporte')) S.rech.faits.push('heliporte'); G.acheterBase(); for (const k of fl.split('+')) { const h = SMUR.VEHICULES.hel[k]; if (h) G.acheterHeli(); if (!G.acheterVehicule(h ? 'hel' : 'amb', k)) throw Error(k); } S.smur.auto = true; }
G.on('critfin', (p, f, v) => { r[f] = (r[f] || 0) + 1; (rep[f] ||= []).push(v); if (p.crit) { n++; nl += p.crit.l.length; d += S.t - p.crit.t0; const k = p.crit.c + ' ' + f; cs[k] = (cs[k] || 0) + 1; if (n < 3) console.log(p.nom, p.m, p.crit.c, p.crit.l.map(a => `${a.t} ${a.a}>${a.b}`).join(', '), f); } });
const m0 = S.st.morts, fin = S.t + mois * D.MOIS;
while (S.t < fin) {
  if (S.att) { if (S.att.type === 'crit') G.repondre(joueur ? 0 : 1); else S.att = null; }
  const p = joueur && S.crit.id && G.id.get(S.crit.id);
  if (p && p.e === 'crit' && S.t > p.crit.dec + 3) { // un joueur attentif lit les signes, confirme par un examen puis choisit le service le plus adapté
    const C = CRIT.CAUSES[p.crit.c], o = G.critOptions(p).filter(a => a.pret), ex = o.filter(a => a.k === 'ex' && C.ex.includes(a.t)).sort((a, b) => a.att - b.att)[0], val = a => (C.soin[a.t] || 4) * .6 ** a.f - a.att * .9, so = o.filter(a => a.k === 'soin').sort((a, b) => val(b) - val(a))[0]; const T = G.critChances(p); if ((p.crit.s < 45 && !(so && val(so) > 14) && T.ch > .4) || !(ex || so)) G.critTransferer(p); else G.critTenter(p, ex && p.crit.s > 30 ? ex.t : (so || ex).t); }
  G.pas(.1);
}
console.log(joueur ? 'joueur' : 'équipe', process.argv[2].split('/').pop(), fl || '', JSON.stringify(r), 'par mois', (Object.values(r).reduce((a, b) => a + b, 0) / mois).toFixed(1), 'tentatives', (nl / n).toFixed(1), 'durée', (d / n).toFixed(0) + ' s', 'rép', Object.entries(rep).map(([k, l]) => k + ' ' + (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1)).join(' '), 'décès', ((S.st.morts - m0) / mois).toFixed(1), 'bloqués', S.pat.filter(p => p.crit && !p.crit.fin && S.t - p.crit.t0 > 200).length); console.log(' ', JSON.stringify(cs));
