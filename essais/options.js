// Effet de chaque option sur un même hôpital : node essais/options.js partie.json [mois] [répétitions] [options] ; TEC=1 : un seul agent technique
require('../donnees.js'); require('../plans.js'); require('../moteur.js'); require('../smur.js');
const t = require('fs').readFileSync(process.argv[2], 'utf8'), mois = +process.argv[3] || 4, rep = +process.argv[4] || 3, seules = process.argv[5]?.split(',');
const joue = k => {
  const G = new MOTEUR.Jeu(JSON.parse(t)), S = G.S; S.att = null; S.plan = null; S.proch.ev = S.proch.plan = 1e12; S.st.sat = []; S.cash = 1e7; let prix = 0; if (process.env.TEC) { const l = S.staff.filter(s => s.role === 'tec').slice(+process.env.TEC); for (const s of l) G.licencier(s); }
  if (k) for (const p of S.pieces) if (G.optionsDe(p.t).includes(k)) { prix += G.prixOption(p, k); p.opt = [k]; }
  const h0 = S.fin.hist.length, g0 = S.st.gueris, e0 = S.st.echecs + S.st.morts, p0 = S.st.partis; let pannes = 0, n = 0, satis = 0, q = 0, rep0 = S.rep; const fin = S.t + mois * D.MOIS, r = [], vus = new Set(); G.on('mois', m => r.push(m.r - m.d));
  while (S.t < fin) { if (S.att) S.att = null; G.pas(.1); if (++n % 50 === 0) { satis += G.satisf(); q += S.pieces.reduce((s, p) => s + p.q.length, 0); } for (const p of S.pieces) if (D.PIECES[p.t].mach) { if (p.us <= 0) { if (!vus.has(p.id)) pannes++; vus.add(p.id); } else vus.delete(p.id); } }
  return { resultat: r.reduce((a, b) => a + b, 0) / r.length, gueris: (S.st.gueris - g0) / mois, echecs: (S.st.echecs + S.st.morts - e0) / mois, partis: (S.st.partis - p0) / mois, satisf: satis / (n / 50 | 0), rep: S.rep - rep0, file: q / (n / 50 | 0), pannes: pannes / mois, prix };
};
for (const k of seules || ['', ...Object.keys(D.OPTIONS)]) { const l = Array.from({ length: rep }, () => joue(k)), m = c => l.reduce((a, b) => a + b[c], 0) / rep; console.log((k || 'aucune').padEnd(9), ['resultat', 'gueris', 'echecs', 'partis', 'satisf', 'rep', 'file', 'pannes', 'prix'].map(c => `${c} ${m(c).toFixed(c === 'resultat' || c === 'prix' ? 0 : 1)}`).join('  ')); }
