// Service pré-hospitalier en 3D : garage, hélistation, véhicules. Complète modeles.js et vue.js.
(function (R) {
'use strict';
const T = THREE, { M, Forme, lin, faire } = MODELES, { VEHICULES, LIEUX, HOP, POSE } = SMUR;
const NO = 0x2b3238, GR = 0xc3ccd0, VI = 0x35454f, BC = 0x2f6fc4, GY = 0x3f7fff, BL = 0xf7f8f6;

// --- Modèles. L'avant regarde vers +z.
const croix = (f, x, y, z, c = BC) => { f.b(x, y - .06, z, .02, .12, .36, c); f.b(x, y - .18, z, .02, .36, .12, c); };
const roue = (f, l, r, zs) => { for (const i of [1, -1]) for (const z of zs) f.h(i * l, r, z, r, .14, NO, 'x'); };
M.ambulance2 = f => {
  f.b(0, .18, -.26, 1.16, 1.14, 2.02, BL); f.b(0, .18, 1.0, 1.1, .56, .66, 0xf2d13c); f.b(0, .68, .85, 1, .46, .52, VI, 0, -.25); f.b(0, .44, -.26, 1.18, .24, 2, 0xf2d13c);
  for (const i of [1, -1]) { for (let j = 0; j < 5; j++) f.b(i * .598, .44 + (j % 2) * .12, -1.06 + j * .4, .015, .12, .38, 0x2456a8); croix(f, i * .59, 1.02, -.3); f.b(i * .59, .84, .5, .02, .3, .3, VI); }
  roue(f, .53, .22, [.92, -.85]); f.b(0, 1.32, -.5, .66, .1, .8, GR); f.b(0, 1.32, .5, .96, .12, .16, GY); f.b(0, .3, 1.34, .6, .12, .02, 0xfff3c4);
};
M.ambulance3 = f => {
  f.b(0, .2, -.3, 1.24, 1.26, 2.2, 0xfaf8f2); f.b(0, .2, 1.05, 1.16, .6, .7, 0xe8622c); f.b(0, .74, .9, 1.06, .5, .54, 0x26343d, 0, -.25); f.b(0, .2, -.3, 1.26, .3, 2.18, 0xe8622c); f.b(0, .55, -.3, 1.26, .06, 2.18, 0xf2c14e);
  for (const i of [1, -1]) { croix(f, i * .63, 1.12, -.55); f.b(i * .63, .9, .4, .02, .36, .5, 0x26343d); f.b(i * .5, 1.46, -.3, .1, .08, 2, GY); f.b(i * .34, .36, 1.4, .24, .12, .02, 0xfff3c4); }
  roue(f, .57, .24, [.98, -.95]); f.b(0, 1.46, -.7, .6, .12, .7, GR); f.y(.2, 1.46, .1, .03, .34, NO);
};
// Fourgon paramétré : l longueur, w largeur, h hauteur de caisse, b garde au sol, corps, cab, bande, vit
const fourgon = (f, o) => {
  const { l, w, h, b = .18, corps = BL, cab = BL, bande, bande2, vit = VI, r = .2 } = o, av = l / 2, lc = l - .62;
  f.b(0, b, -.31, w, h, lc, corps); f.b(0, b, av - .31, w - .05, .54, .64, cab); f.b(0, b + .46, av - .47, w - .12, h * .46, .5, vit, 0, -.25); f.b(0, b + .24, -.31, w + .02, .2, lc - .02, bande); if (bande2) f.b(0, b + .46, -.31, w + .02, .06, lc - .02, bande2);
  for (const i of [1, -1]) { croix(f, i * (w / 2 + .012), b + h - .16, -.45); f.b(i * (w / 2 + .008), b + h * .62, av - .92, .02, h * .24, .3, vit); f.b(i * .3, b + .16, av + .005, .22, .1, .02, 0xfff3c4); } roue(f, w / 2 - .05, r, [av - .36, -av + .42]);
};
M.ambT = f => { fourgon(f, { l: 1.95, w: 1.02, h: .86, bande: 0x4f9ad0 }); };
M.ambR = f => { fourgon(f, { l: 2.1, w: 1.04, h: .8, b: .15, corps: 0xf2c53a, cab: 0xe0402f, bande: 0xe0402f, vit: 0x26343d }); f.b(0, .95, -1.12, .9, .05, .22, 0xe0402f); };
M.ambTT = f => { fourgon(f, { l: 2.2, w: 1.12, h: .96, b: .34, corps: 0xf4f1e6, cab: 0x4f8a4a, bande: 0x4f8a4a, bande2: 0xf2c14e, r: .29 }); f.b(0, .3, 1.16, 1.04, .14, .1, NO); f.b(0, 1.3, -.55, .8, .05, 1.1, NO); f.h(0, .62, -1.17, .24, .12, NO, 'z'); for (const i of [.3, -.3]) f.b(i, 1.36, -.55, .06, .06, 1, GR); };
M.ambP = f => { fourgon(f, { l: 2.2, w: 1.12, h: 1.04, corps: 0xfdf6f8, cab: 0xe59ab6, bande: 0x7cc4e4, bande2: 0xe59ab6 }); for (const i of [1, -1]) for (const [y, z, c] of [[.95, -1.05, 0xf2c14e], [.74, -.86, 0x7cc4e4], [1, .05, 0xe59ab6]]) f.s(i * .56, y, z, .075, c, 1, .3, 1); };
M.ambG = f => { fourgon(f, { l: 2.75, w: 1.22, h: 1.2, corps: 0xfaf8f2, cab: 0xc8302f, bande: 0xc8302f, bande2: 0xf2c14e, r: .24 }); f.b(0, 1.38, -.75, .8, .1, .9, GR); for (const i of [1, -1]) f.b(i * .62, .98, .1, .02, .28, .7, 0x26343d); f.h(.52, .24, -.55, .24, .14, NO, 'x'); f.h(-.52, .24, -.55, .24, .14, NO, 'x'); };
const helico = (f, a, b, o = {}) => {
  const n = o.nez || 1.55; f.s(0, .78, .3, .54, a, .95, 1, n); f.s(0, .84, .74 + (n - 1.55) * .5, .44, VI, .84, .96, 1.12); f.b(0, .98, -.35, .62, .3, 1, a); f.h(0, .98, -1.25, .17, 1.75, a, 'z', .08); f.b(0, .92, -2.08, .07, .66, .34, b); f.b(0, 1.02, -1.75, .92, .04, .22, b);
  for (const i of [1, -1]) {
    f.b(i * .5, .62, .02, .04, .16, 1.1, b); croix(f, i * .535, .98, -.08);
    if (o.roues) { f.b(i * .5, .3, -.15, .2, .26, .7, b); f.h(i * .5, .14, -.2, .14, .1, NO, 'x'); f.h(i * .12, .11, .85, .11, .07, NO, 'x'); f.b(i * .12, .16, .85, .04, .24, .04, NO); f.h(i * .22, 1.3, -.25, .1, .7, GR, 'z'); }
    else { f.h(i * .44, .06, .25, .035, 1.9, NO, 'z'); for (const z of [.75, -.25]) f.b(i * .41, .08, z, .04, .36, .04, NO); }
  }
  if (o.roues) f.b(0, 1.18, -.1, .5, .16, .9, b); if (o.anneau) f.t(0, 1.12, -2.1, .27, .07, b, 0, Math.PI / 2); else f.h(.06, 1.12, -2.1, .22, .02, GR, 'x'); f.y(0, 1.24, .1, .07, .2, NO);
};
M.helico = f => helico(f, 0xf7f8f6, 0xe0574c); M.helicov = f => helico(f, 0xd9402f, 0xf2c14e); M.heM = f => helico(f, 0x2a3f66, 0xf2c14e, { nez: 1.8, anneau: 1 }); M.heE = f => helico(f, 0xf2f6f8, 0x2f9fb0, { anneau: 1 });
M.heC = f => helico(f, 0xf2efe6, 0x2f6a4a, { roues: 1 }); M.heF = f => helico(f, 0xc8302f, 0xffffff, { roues: 1, nez: 1.85, anneau: 1 }); M.helico2 = f => helico(f, 0xf2c53a, 0x2456a8, { roues: 1, nez: 1.75 });
// Modèle 3D de chaque véhicule : [forme, hauteur du gyrophare ou du rotor, échelle, avance du gyrophare]
const FORMES = { transport: ['ambT', 1.05, 1, .1], secours: ['ambulance', 1.17, 1, .53], rapide: ['ambR', .96, 1, .2], rea: ['ambulance2', 1.33, 1, .53], tt: ['ambTT', 1.31, 1, .25], ped: ['ambP', 1.23, 1, .2], grande: ['ambG', 1.39, 1, .5], avancee: ['ambulance3', 1.47, 1, .53],
  hirondelle: ['helico', 1.44, .92], martinet: ['heM', 1.44, .94], mesange: ['heE', 1.44, .96], cormoran: ['heC', 1.44, 1.05], faucon: ['heF', 1.44, 1.04], albatros: ['helico2', 1.44, 1.12] };
SMUR.FORMES = FORMES;
M.rotor = f => { f.y(0, 0, 0, .09, .09, NO); for (const a of [0, Math.PI / 2]) f.b(0, .04, 0, 3.9, .025, .13, 0x3a444a, a); };
M.box = f => { // une place de garage, ouverte vers la route
  f.b(0, -.05, .1, 2.96, .07, 3.5, 0xc4cacc); f.b(0, 0, -1.7, 3, 1.55, .12, 0xf3ede2); f.b(0, 0, -1.63, 2.9, .3, .02, 0x0b6e69); for (const i of [1, -1]) { f.b(i * 1.46, 0, -.75, .08, .95, 1.8, 0xe6dfd0); f.b(i * 1.02, .02, .3, .07, .01, 2.6, 0xf2c14e); }
  f.b(0, 1.55, -1.28, 3.06, .1, .98, 0x0b6e69); f.b(-.95, 0, -1.45, .5, .8, .3, GR); f.b(-.95, .8, -1.45, .3, .2, .2, 0xe0574c); f.b(.9, .5, -1.56, .7, .5, .06, VI); f.y(1.15, 0, -1.35, .1, .62, 0x3f9a5a);
};
M.piste = f => {
  f.y(0, -.05, 0, 2.15, .07, 0x59646a, 2.15, 40); f.t(0, .02, 0, 1.85, .05, 0xffffff, Math.PI / 2); f.b(-.45, .015, 0, .17, .02, 1.4, 0xffffff); f.b(.45, .015, 0, .17, .02, 1.4, 0xffffff); f.b(0, .015, 0, .9, .02, .17, 0xffffff);
  for (let i = 0; i < 8; i++) f.y(Math.cos(i * .785) * 2.06, .02, Math.sin(i * .785) * 2.06, .05, .07, 0xffc145);
};
M.manche = f => { f.y(0, 0, 0, .04, 1.9, 0xffffff); f.h(.42, 1.78, 0, .09, .8, 0xe8622c, 'x', .16); };
M.gyro = f => { f.b(0, 0, 0, .9, .15, .19, 0xffffff); };

// --- Trajets à l'écran
const PHS = [[-2.2, 38.9], [-7.6, 38.9]], PV = [3.2, 38.9], bx = v => 8.5 + v.pl * 3, qx = v => 36 + v.pl * 3, borne = MOTEUR.borne;
function suivre(l, u) { // point et cap à la fraction u du chemin l
  let t = 0; const d = []; for (let i = 1; i < l.length; i++) { d.push(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); t += d[i - 1]; }
  let r = borne(u, 0, 1) * t, i = 0; while (i < d.length - 1 && r > d[i]) r -= d[i++]; const a = l[i], b = l[i + 1], k = r / (d[i] || 1); return { x: a[0] + (b[0] - a[0]) * k, y: 0, z: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}
function placeAmb(v, t) {
  const b = bx(v), q = qx(v), n = Math.max(0, t - v.t0), r = v.t0 + v.d - t, so = v.c && v.c.k === 'sort';
  if (v.e === 'quai') { const u = Math.min(1, n / 4); return suivre([[b, 39.2], [b, 42], [b + 1.6, 44.6], [q - 6, 45], [q - 2.6, 40.4], [q, 39.5], [q + .02, 39.5]], 1 - (1 - u) ** 1.6); }
  if (v.e === 'aller' && so) return n < 3.5 ? suivre([[q, 39.5], [q + 2.4, 40], [q + 5, 45], [96, 45.5]], (n / 3.5) ** 2) : null;
  if (v.e === 'aller') { const D = Math.min(3.5, v.d); return n < D ? suivre([[b, 39.2], [b, 41.8], [b - 1.6, 42.5], [-48, 42.4]], (n / D) ** 2) : null; }
  if (v.e === 'place' || v.e === 'pma') return null;
  if (v.vide && v.e === 'retour') return r < 4 ? suivre([[88, 42.4], [b + 2.6, 42.4], [b, 43]], 1 - (Math.max(0, r) / 4) ** 2) : null;
  if (v.vide && v.e === 'remise') return { ...suivre([[b, 43], [b, 39.2]], Math.min(1, n / 2)), a: 0 };
  if (v.e === 'retour') { const D = Math.min(4, v.d); return r < D ? suivre([[88, 42.4], [q + 5, 42.4], [q + 2, 39.5], [q, 39.5]], 1 - (Math.max(0, r) / D) ** 2) : null; }
  if (v.e === 'depot') return { x: q, y: 0, z: 39.5, a: -Math.PI / 2 };
  if (v.e === 'remise') { const u = n / v.d; if (u < .74) return suivre([[q, 39.5], [q - 1.3, 40.1], [q - 3.6, 42.4], [b + 2.6, 42.4], [b, 43]], u / .74); return { ...suivre([[b, 43], [b, 39.2]], (u - .74) / .26), a: 0 }; }
  return { x: b, y: 0, z: 39.2, a: 0 };
}
function vol(p, dx, dz, u, retour) { // u : 0 posé, 1 au loin
  const m = Math.min(1, u / .3), l = Math.max(0, (u - .18) / .82) ** 2 * 78; return { x: p[0] + dx * l, y: m * m * (3 - 2 * m) * 3.4 + l * .1, z: p[1] + dz * l, a: u < .12 ? 0 : Math.atan2(dx, dz) + (retour ? Math.PI : 0), pique: l > .5 ? (retour ? -.05 : .13) : 0, tourne: 1 };
}
function placeHel(v, t) {
  const PH = PHS[v.pl], L = v.c && LIEUX[v.c.l], n = Math.max(0, t - v.t0), r = v.t0 + v.d - t, D = 5; let dx = -.6, dz = -.8; if (L) { const q = L.vol; dx = (L.x - HOP[0]) / q; dz = (L.y - HOP[1]) / q; }
  if (v.e === 'aller') return n < D ? vol(PH, dx, dz, n / D) : null; if (v.e === 'place' || v.e === 'pma') return null; if (v.e === 'retour') return r < D ? vol(PH, dx, dz, Math.max(0, r) / D, true) : null;
  return { x: PH[0], y: 0, z: PH[1], a: 0, tourne: v.e === 'depot' || v.e === 'quai' ? .8 : v.e === 'remise' ? Math.max(0, .7 - (t - v.t0) / v.d) : 0 };
}

Object.assign(R.Vue.prototype, {
  base() { // reconstruit garage et véhicules, appelée avec le paysage
    const q = this.G.S.smur, g = this.dehors, l = [], p = []; for (let i = 0; i < q.places; i++) l.push([8.5 + i * 3, 0, 39.1]); this.inst(g, 'box', l); if (q.heli) { for (const h of PHS.slice(0, q.heli)) p.push([h[0], 0, h[1]]); p.push([PV[0], 0, PV[1]]); this.inst(g, 'piste', p); this.inst(g, 'manche', [[.5, -.05, 40.9]]); }
    this.matG ||= new T.MeshBasicMaterial({ color: 0x5b9bff }); this.engins = new Map();
    const engin = (k, vole, h, e = 1, av = .53) => { const o = new T.Group(), c = new T.Mesh(this.modele(k), this.mat); c.castShadow = true; c.receiveShadow = true; o.add(c); if (vole) { o.rot = new T.Mesh(this.modele('rotor'), this.mat); o.rot.position.set(0, h, .1); o.rot.castShadow = true; o.add(o.rot); } else { o.gyr = new T.Mesh(this.modele('gyro'), this.matG); o.gyr.position.set(0, h, av); o.add(o.gyr); } o.scale.setScalar(e); o.rotation.order = 'YXZ'; g.add(o); return o; };
    for (const v of q.veh) { const [k, h, e, av] = FORMES[v.k]; this.engins.set(v.id, engin(k, v.t === 'hel', h, e, av)); }
    if (q.heli) { this.visit = engin('helicov', true, 1.44); this.visit.visible = false; } else this.visit = null;
  },
  flotte(dt, vit) {
    const S = this.G.S, q = S.smur; this.hor = (this.hor ?? S.t) + dt * vit; if (Math.abs(S.t - this.hor) > .2) this.hor = S.t; const t = this.hor;
    const met = (o, p, alerte) => {
      const avant = o.visible; o.visible = !!p; if (!p) return; o.position.set(p.x, p.y, p.z); let e = p.a - o.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); o.rotation.y = avant && o.vu ? o.rotation.y + e * Math.min(1, dt * 7 * Math.max(1, vit)) : p.a; o.vu = 1; o.rotation.x = p.pique || 0;
      if (o.rot) o.rot.rotation.y += (p.tourne || 0) * 19 * dt * (vit ? 1 : .3); if (o.gyr) o.gyr.visible = alerte && Math.sin(this.tps * 11 + p.x * .01) > 0;
    };
    for (const v of q.veh) { const o = this.engins.get(v.id); if (o) met(o, v.t === 'hel' ? placeHel(v, t) : placeAmb(v, t), (v.e === 'aller' && t >= v.t0) || (v.e === 'retour' && !v.vide) || v.e === 'depot'); }
    if (this.visit) { const w = q.vis; let p = null; if (w) { const n = t - w.t0, dx = .7, dz = -.72; p = n < POSE ? vol(PV, dx, dz, 1 - Math.max(0, n) / POSE, true) : n < POSE * 2 ? { x: PV[0], y: 0, z: PV[1], a: 0, tourne: .8 } : vol(PV, dx, dz, (n - POSE * 2) / POSE); } met(this.visit, p); }
    const f = this.s.fog, k = Math.min(1, dt * .8), b = S.t < q.brume; f.near += ((b ? Math.max(8, this.dist * .55) : 70) - f.near) * k; f.far += ((b ? 40 + this.dist * 1.5 : 150) - f.far) * k;
  },
});
})(window);
