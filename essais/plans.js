// Vérifie que chaque poste de chaque pièce, à toutes les tailles et rotations, est accessible depuis la porte.
require('../donnees.js'); require('../plans.js');
let n = 0, bad = 0;
for (const [t, P] of Object.entries(D.PIECES)) for (let lw = P.min[0]; lw <= P.max[0]; lw++) for (let ld = P.min[1]; ld <= P.max[1]; ld++) for (let r = 0; r < 4; r++) {
  const w = r % 2 ? ld : lw, d = r % 2 ? lw : ld, L = PLANS.poser(t, 0, 0, w, d, r), k = c => c[0] + ',' + c[1], S = new Set(L.plein.map(k)); n++;
  const dans = c => P.ouvert ? c[0] >= -1 && c[1] >= -1 && c[0] <= w && c[1] <= d : c[0] >= 0 && c[1] >= 0 && c[0] < w && c[1] < d;
  const vu = new Set(), q = [P.ouvert ? L.postes[0].c : L.dedans]; if (S.has(k(q[0]))) { console.log('porte bouchée', t, lw, ld, r); bad++; continue; }
  vu.add(k(q[0])); while (q.length) { const c = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = [c[0] + a, c[1] + b]; if (dans(e) && !S.has(k(e)) && !vu.has(k(e))) { vu.add(k(e)); q.push(e); } } }
  for (const c of L.plein) if (c[0] < 0 || c[1] < 0 || c[0] >= w || c[1] >= d) { console.log('meuble dehors', t, lw, ld, r, c); bad++; }
  if (new Set(L.plein.map(k)).size !== L.plein.length) { console.log('meubles superposés', t, lw, ld, r); bad++; }
  for (const s of [...L.postes, ...L.staff.flat()]) if (!vu.has(k(s.c))) { console.log('inaccessible', t, lw, ld, r, s.c); bad++; }
  P.staff.forEach((q, i) => { if (!L.staff[i].length) { console.log('pas de place pour le personnel', t, i); bad++; } });
}
console.log(n + ' aménagements, ' + bad + ' problème(s)'); process.exit(bad ? 1 : 0);
