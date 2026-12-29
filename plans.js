// Aménagement automatique des pièces. Repère local : x vers l'est, z vers le sud, porte au sud.
// Rotation r en quarts de tour : 0 regarde +z, 1 regarde +x, 2 regarde -z, 3 regarde -x. Un lit r=0 a la tête au nord.
(function (R) {
'use strict';
function plan(t, w, d) {
  const L = { items: [], postes: [], staff: [[], []], porte: w - 1, n: 0 };
  const it = (k, x, z, r = 0, s) => L.items.push({ k, x, z, r, s });               // s : cases pleines [x, z, l, p]
  const po = (ax, az, x, z, r, pose, y = 0) => L.postes.push({ ax, az, x, z, r, pose, y });
  const st = (q, x, z, r, pose = 'debout', px, pz) => L.staff[q].push({ ax: x, az: z, x: px ?? x + .5, z: pz ?? z + .5, r, pose });
  const plante = (x, z) => it('plantep', x + .5, z + .5, 0, [x, z, 1, 1]);
  // rangées de lits : une contre le mur nord, une seconde au sud si la pièce est assez profonde
  const rangs = (lit, chevet, pose, y, mix) => {
    const f = (i, sud) => {
      const k = mix ? mix[(i + (sud ? 1 : 0)) % mix.length] : [lit, pose, y], x = 2 * i;
      if (!sud) { it(k[0], x + .5, 1, 0, [x, 0, 1, 2]); if (chevet) it(chevet, x + 1.5, .5, 0, [x + 1, 0, 1, 1]); po(x + 1, 1, x + .5, 1, 0, k[1], k[2]); st(0, x + 1, 1, 3); st(1, x, 2, 2); }
      else { it(k[0], x + .5, d - 1, 2, [x, d - 2, 1, 2]); if (chevet) it(chevet, x + 1.5, d - .5, 2, [x + 1, d - 1, 1, 1]); po(x + 1, d - 2, x + .5, d - 1, 2, k[1], k[2]); st(0, x + 1, d - 2, 3); }
    };
    for (let i = 0; i < Math.floor(w / 2); i++) f(i, false);
    if (d >= 5) for (let i = 0; i < Math.floor((w - 1) / 2); i++) f(i, true);
    if (d === 4 && w >= 4) it('bureaus', 1, 3.5, 2, [0, 3, 2, 1]);
  };
  const console_ = p => { it('pupitre', .5, .5, 0, [0, 0, 1, 1]); st(0, 0, 1, 2); it('vitre', 1, 1, 1); if (p) it('vitre', 1, 2, 1); };
  switch (t) {
    case 'accueil': { // en ligne (2 de profondeur), dos à dos (3) ou en îlot (4) ; l'agent est derrière, le patient devant
      const tr = d > w, A = Math.max(w, d), B = Math.min(w, d); // plus profond que large : même dessin, tourné
      const guichet = (X, Z, q) => {
        if (tr) { [X, Z] = [Z, X]; q = [1, 0, 3, 2][q]; }
        const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][q], h = q % 2 === 0, c = v => [Math.floor(X + v * f[0] - (h ? .5 : 0)), Math.floor(Z + v * f[1] - (h ? 0 : .5))], a = c(-.95), b = c(.95);
        it('comptoir', X, Z, q, h ? [X - 1, Z - .5, 2, 1] : [X - .5, Z - 1, 1, 2]); st(0, a[0], a[1], q, 'assis', X - .95 * f[0], Z - .95 * f[1]); po(b[0], b[1], X + .95 * f[0], Z + .95 * f[1], (q + 2) % 4, 'debout');
      };
      if (B === 2) { for (let i = 0; i < Math.floor((A - 1) / 2); i++) guichet(2 * i + 1, 1.5, 0); if (A % 2 === 0) it('plantep', A - 1.5, 1.5, 0, [A - 2, 1, 1, 1]); }
      else if (B === 3) { for (let i = 0; i < Math.floor((A - 1) / 2); i++) guichet(2 * i + 2, 2.5, 0); for (let i = 0; i < Math.floor(A / 2); i++) guichet(2 * i + 1, .5, 2); }
      else if (A === 4) { guichet(3, 3.5, 0); guichet(1, .5, 2); guichet(3.5, 1, 1); guichet(.5, 3, 3); }
      else { const o = A % 2; for (let i = 0; i < Math.floor(A / 2); i++) { guichet(2 * i + 1 + o, 3.5, 0); guichet(2 * i + 1 + o, .5, 2); } if (o) guichet(.5, 2, 3); }
      break;
    }
    case 'consult':
      L.porte = 0; it('bureau', 2, 1.5, 0, [1, 1, 2, 1]); st(0, 1, 0, 0, 'assis', 2, .6); it('chaise', 2, 2.5, 2); po(1, 2, 2, 2.5, 2, 'assis');
      if (w >= 4) { it('divan', w - .5, 1, 0, [w - 1, 0, 1, 2]); plante(w - 1, d - 1); } else it('etagere', 2.62, .3, 0);
      if (w >= 5) it('lavabo', 3.5, .5, 0, [3, 0, 1, 1]);
      if (d >= 4) it('armoire', 2.5, d - .5, 2, [2, d - 1, 1, 1]);
      it('diplome', 1.4, .06, 0);
      break;
    case 'pharma':
      L.porte = 0; for (let x = 1; x < w; x++) it(x === 1 ? 'caisse' : 'comptoirp', x + .5, 1.5, 0, [x, 1, 1, 1]);
      for (let x = 0; x < w; x++) it('rayon', x + .5, .16, 0);
      st(0, 1, 0, 0); po(1, 2, 1.5, 2.42, 2, 'debout'); if (w >= 4) plante(w - 1, d - 1); if (d >= 4) it('chaise', 2.5, 3.5, 2);
      break;
    case 'soins': rangs('brancard', 'chariot', 'lit', .62); break;
    case 'platre': rangs('brancard', 'platrier', 'lit', .62); break;
    case 'sau': rangs('brancard', 'scope', 'lit', .62); for (let i = 1; i < Math.floor(w / 2); i++) it('rideau', 2 * i, 1, 1); break;
    case 'medint': rangs('lit', 'chevet', 'lit', .6); break;
    case 'hospi': rangs('lit', 'chevet', 'lit', .6); break;
    case 'rea': rangs('litrea', 'respirateur', 'lit', .66); break;
    case 'mater': rangs('lit', 'berceau', 'lit', .6); break;
    case 'dialyse': rangs('relax', 'dialyseur', 'relax', .5); break;
    case 'onco': rangs('relax', 'perfusion', 'relax', .5); break;
    case 'kine': rangs(0, 0, 0, 0, [['barres', 'marche', 0], ['velo', 'velo', .22], ['tapis', 'marche', .14]]); it('espalier', w - .5, .1, 0); break;
    case 'wc':
      L.porte = 0; for (let x = 0; x < w; x++) { it('toilette', x + .5, .32, 0); if (x) it('cloison', x, .5, 1); po(x, 0, x + .5, .42, 0, 'assis'); }
      it('lavabo2', w - .2, d - .5, 3); if (w > 2) it('lavabo2', w - 1.4, d - .2, 2);
      break;
    case 'repos': {
      const n = Math.floor((w - 1) / 2);
      for (let i = 0; i < n; i++) { it('canape', 2 * i + 1, .45, 0); po(2 * i, 0, 2 * i + .55, .5, 0, 'assis'); po(2 * i + 1, 0, 2 * i + 1.45, .5, 0, 'assis'); }
      it('cafetiere', 2 * n + .5, .45, 0, [2 * n, 0, 1, 1]); if (w % 2 === 0) it('frigo', w - .5, .45, 0, [w - 1, 0, 1, 1]);
      if (d >= 4) for (let i = 0; i < n; i++) { it('canape', 2 * i + 1, d - .45, 2); po(2 * i, d - 1, 2 * i + .55, d - .5, 2, 'assis'); po(2 * i + 1, d - 1, 2 * i + 1.45, d - .5, 2, 'assis'); }
      if (d >= 5) it('tablebasse', 1.5, 2.5, 0, [1, 2, 1, 1]);
      break; }
    case 'labo':
      for (let x = 0; x < w; x++) it(['paillasse', 'automate', 'frigol'][x % 3], x + .5, .5, 0, [x, 0, 1, 1]);
      it('fauteuil', .5, 1.5, 1); po(0, 1, .5, 1.5, 1, 'assis'); st(0, 1, 1, 3);
      if (d >= 4) it('armoire', .5, d - .5, 1, [0, d - 1, 1, 1]); if (d >= 5 && w >= 4) plante(1, d - 1);
      break;
    case 'radio':
      console_(); it('radiotable', 2, .5, 1, [1, 0, 2, 1]); po(1, 1, 2, .5, 1, 'lit', .66); it('negatos', 3.5, .06, 0);
      if (w >= 5) it('armoire', 4.5, .5, 0, [4, 0, 1, 1]); if (d >= 4) plante(0, d - 1);
      break;
    case 'echo': it('divan', .5, 1, 0, [0, 0, 1, 2]); it('echographe', 1.5, .5, 0, [1, 0, 1, 1]); st(0, 1, 1, 3); po(0, 2, .5, 1, 0, 'lit', .52); it('etagere', 2.5, .3, 0); if (w >= 4) plante(3, 0); if (d >= 4) it('bureaus', 1, d - .5, 2, [0, d - 1, 2, 1]); break;
    case 'cardio': it('divan', .5, 1, 0, [0, 0, 1, 2]); it('ecg', 1.5, .5, 0, [1, 0, 1, 1]); st(0, 1, 1, 3); po(0, 2, .5, 1, 0, 'lit', .52); it('velo', 2.5, .6, 0, [2, 0, 1, 1]); if (w >= 4) it('armoire', 3.5, .5, 0, [3, 0, 1, 1]); if (d >= 4) it('bureaus', 1, d - .5, 2, [0, d - 1, 2, 1]); break;
    case 'scan': case 'irm': console_(1); it(t === 'irm' ? 'irm' : 'scanner', 3, 1.5, 0, [2, 0, 2, 3]); po(1, 2, 3, 1.75, 0, 'lit', .68); if (w >= 6) it('armoire', 5.5, .5, 0, [5, 0, 1, 1]); break;
    case 'bloc': case 'cathe':
      it('tableop', 2.5, 2, 0, [2, 1, 1, 2]); po(2, 3, 2.5, 2, 0, 'lit', .74); st(0, 3, 2, 3); st(1, 1, 2, 1);
      it('anesth', 1.5, .5, 0, [1, 0, 1, 1]); it(t === 'bloc' ? 'scialytique' : 'arceau', 2.5, 1.7, 0); it('ecrans', 3.5, .5, 0, [3, 0, 1, 1]);
      it('chariotop', .5, 2.5, 1, [0, 2, 1, 1]); it('lavabo', .5, d - .5, 2, [0, d - 1, 1, 1]); it('armoire', w - .5, .5, 0, [w - 1, 0, 1, 1]);
      if (w >= 6) it('chariot', w - .5, 1.5, 3, [w - 1, 1, 1, 1]);
      break;
    case 'psy': it('divanpsy', .5, 1.5, 1); po(0, 1, .55, 1.5, 1, 'assis'); it('fauteuil', 2.5, 1.5, 3); st(0, 2, 1, 3, 'assis'); it('tablebasse', 1.5, 1.5, 0, [1, 1, 1, 1]); it('biblio', 1.5, .2, 0); it('biblio', .5, .2, 0); if (w >= 4) plante(3, 0); if (d >= 4) plante(0, d - 1); break;
    case 'rech': {
      const n = Math.floor(w / 2);
      for (let i = 0; i < n; i++) { it(i % 2 ? 'paillasser' : 'micro', 2 * i + 1, .5, 0, [2 * i, 0, 2, 1]); st(0, 2 * i, 1, 2, 'debout', 2 * i + 1, 1.4); }
      it('serveur', .5, d - .5, 2, [0, d - 1, 1, 1]); it('tableaub', 1.6, d - .08, 2); if (d >= 5) it('hologene', 1.5, 2.9, 0, [1, 2, 1, 1]); if (w >= 6) it('culture', 3, d - .5, 2, [2, d - 1, 2, 1]);
      L.n = n; break; }
    case 'form':
      it('tableaub', w / 2, .07, 0); it('estrade', .6, .55, 0, [0, 0, 1, 1]);
      for (let z = 2; z < d; z++) for (let x = 0; x < w - 1; x++) { it('ecolier', x + .5, z + .5, 2); po(x, z, x + .5, z + .62, 2, 'assis'); }
      break;
    case 'cafe':
      for (let x = 0; x < w; x++) it(x % 3 === 1 ? 'vitrine' : 'buffet', x + .5, .5, 0, [x, 0, 1, 1]);
      for (const z of d >= 5 ? [2, 4] : [2]) for (let i = 0; i < Math.floor(w / 3); i++) { // quatre chaises par table, moins celles qui gêneraient la porte ou la table voisine
        const X = 3 * i, ch = (a, b, x, y, r) => { if (b >= d || (a === w - 1 && b === d - 1)) return; it('chaise', x, y, r); po(a, b, x, y, r, 'assis'); };
        it('tabler', X + 1.5, z + .5, 0, [X + 1, z, 1, 1]); ch(X, z, X + .6, z + .5, 1); ch(X + 2, z, X + 2.4, z + .5, 3); if (z === 2) ch(X + 1, 1, X + 1.5, 1.6, 0); ch(X + 1, z + 1, X + 1.5, z + 1.4, 2);
      }
      break;
  }
  if (!L.n) L.n = L.postes.length;
  return L;
}
// Portes possibles, en repère local et en faisant le tour : côté × 100 + rang (0 sud, 1 est, 2 nord, 3 ouest).
// On ne garde que les cases libres reliées au reste de la pièce, sans meuble juste derrière la porte.
const cotes = { 0: (k, w, d) => [[k, d - 1], [k, d]], 1: (k, w) => [[w - 1, k], [w, k]], 2: k => [[k, 0], [k, -1]], 3: k => [[0, k], [-1, k]] };
const seuil = (pt, w, d) => cotes[Math.floor(pt / 100)](pt % 100, w, d);
function ouvertures(L, w, d) {
  const n = (x, z) => z * w + x, mur = new Set(), gene = new Set(), l = [];
  for (const i of L.items) if (i.s) { for (let x = 0; x < i.s[2]; x++) for (let z = 0; z < i.s[3]; z++) mur.add(n(i.s[0] + x, i.s[1] + z)); } else if (i.k !== 'vitre' && i.k !== 'cloison') gene.add(n(Math.floor(i.x), Math.floor(i.z)));
  const vu = new Set([n(L.porte, d - 1)]), q = [[L.porte, d - 1]];
  while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) if (a >= 0 && b >= 0 && a < w && b < d && !mur.has(n(a, b)) && !vu.has(n(a, b))) { vu.add(n(a, b)); q.push([a, b]); } }
  const aj = pt => { const [[x, z]] = seuil(pt, w, d); if (pt === L.porte || (vu.has(n(x, z)) && !gene.has(n(x, z)))) l.push(pt); };
  for (let k = 0; k < w; k++) aj(k); for (let k = d - 1; k >= 0; k--) aj(100 + k); for (let k = w - 1; k >= 0; k--) aj(200 + k); for (let k = 0; k < d; k++) aj(300 + k);
  return l;
}
// Passage en repère monde pour une pièce posée en (X, Z), taille monde w × d, rotation r. pt : porte choisie (sinon l'habituelle).
const monde = (X, Z, r, lw, ld) => (x, z) => r === 0 ? [X + x, Z + z] : r === 1 ? [X + z, Z + lw - x] : r === 2 ? [X + lw - x, Z + ld - z] : [X + ld - z, Z + x];
function portes(t, X, Z, w, d, r) { // toutes les portes possibles d'une pièce posée
  const lw = r % 2 ? d : w, ld = r % 2 ? w : d, f = monde(X, Z, r, lw, ld), c = q => f(q[0] + .5, q[1] + .5).map(Math.floor);
  return ouvertures(plan(t, lw, ld), lw, ld).map(pt => { const [a, b] = seuil(pt, lw, ld).map(c); return { pt, dedans: a, dehors: b, x: (a[0] + b[0] + 1) / 2, z: (a[1] + b[1] + 1) / 2 }; });
}
function poser(t, X, Z, w, d, r, pt) {
  const lw = r % 2 ? d : w, ld = r % 2 ? w : d, L = plan(t, lw, ld);
  const f = monde(X, Z, r, lw, ld), po = pt >= 0 && pt !== L.porte && ouvertures(L, lw, ld).includes(pt) ? pt : L.porte, [de, ho] = seuil(po, lw, ld);
  const c = (x, z) => f(x + .5, z + .5).map(Math.floor);
  const a = q => (q + r) * Math.PI / 2;
  const items = L.items.map(i => { const p = f(i.x, i.z); return { k: i.k, x: p[0], z: p[1], a: a(i.r) }; });
  const plein = []; for (const i of L.items) if (i.s) for (let x = 0; x < i.s[2]; x++) for (let z = 0; z < i.s[3]; z++) plein.push(c(i.s[0] + x, i.s[1] + z));
  const conv = q => { const p = f(q.x, q.z); return { c: c(q.ax, q.az), x: p[0], z: p[1], y: q.y || 0, a: a(q.r), pose: q.pose }; };
  return { items, plein, postes: L.postes.map(conv), staff: L.staff.map(s => s.map(conv)), n: L.n, dedans: c(...de), dehors: c(...ho), pt: po };
}
R.PLANS = { plan, poser, portes };
})(typeof window !== 'undefined' ? window : globalThis);
