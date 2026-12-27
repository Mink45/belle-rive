// Modèles 3D : tout est dessiné par le code, en couleurs par sommet. Une unité = une case.
(function (R) {
'use strict';
const T = THREE, lin = h => { const c = new T.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
const BL = 0xf4f7f6, GR = 0xc3ccd0, GF = 0x5d6a72, NO = 0x2b3238, ME = 0xaeb9be, BO = 0xc79a66, BF = 0x8f6640, VE = 0x3f9a5a, EC = 0x1c3f55, LU = 0x7fe0e8, RO = 0xe0574c, BU = 0x4f9ad0, TU = 0x49b3a8, CR = 0xf1e7d3, JA = 0xf2c14e;
class Forme {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, k) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(e => e / l); for (const q of [a, b, c]) { this.p.push(...q); this.n.push(...n); this.c.push(...k); } }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  geo(g, col, m) { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const p = g.attributes.position.array, n = g.attributes.normal.array, k = lin(col); for (let i = 0; i < p.length; i++) { this.p.push(p[i]); this.n.push(n[i]); } for (let i = 0; i < p.length / 3; i++) this.c.push(...k); return this; }
  // boîte chanfreinée : centre x,z, base y
  b(x, y, z, w, h, d, col, ry = 0, rx = 0) {
    const e = Math.min(.035, w * .22, h * .22, d * .22), k = lin(col), X = w / 2, Y = h / 2, Z = d / 2, P = [];
    const m = new T.Matrix4().makeTranslation(x, y + Y, z).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, 0, 'YXZ'))), v = new T.Vector3(), q = (a, b, c) => { v.set(a, b, c).applyMatrix4(m); return [v.x, v.y, v.z]; };
    for (const s of [1, -1]) {
      const f = (a, b, c, e2) => { const l = [q(...a), q(...b), q(...c), q(...e2)]; s > 0 ? this.quad(...l, k) : this.quad(...l.reverse(), k); };
      f([s * X, -Y + e, Z - e], [s * X, -Y + e, -Z + e], [s * X, Y - e, -Z + e], [s * X, Y - e, Z - e]);
      f([-X + e, s * Y, Z - e], [X - e, s * Y, Z - e], [X - e, s * Y, -Z + e], [-X + e, s * Y, -Z + e]);
      f([-X + e, -Y + e, s * Z], [X - e, -Y + e, s * Z], [X - e, Y - e, s * Z], [-X + e, Y - e, s * Z]);
    }
    const o = (l, dir) => { const a = l.map(r => q(...r)), u = [a[1][0] - a[0][0], a[1][1] - a[0][1], a[1][2] - a[0][2]], w2 = [a[2][0] - a[0][0], a[2][1] - a[0][1], a[2][2] - a[0][2]], n = new T.Vector3(u[1] * w2[2] - u[2] * w2[1], u[2] * w2[0] - u[0] * w2[2], u[0] * w2[1] - u[1] * w2[0]), dd = new T.Vector3(...dir).transformDirection(m); if (n.dot(dd) < 0) a.reverse(); a.length === 4 ? this.quad(...a, k) : this.tri(...a, k); };
    for (const i of [1, -1]) for (const j of [1, -1]) {
      o([[i * X, j * (Y - e), -Z + e], [i * X, j * (Y - e), Z - e], [i * (X - e), j * Y, Z - e], [i * (X - e), j * Y, -Z + e]], [i, j, 0]);
      o([[i * X, -Y + e, j * (Z - e)], [i * X, Y - e, j * (Z - e)], [i * (X - e), Y - e, j * Z], [i * (X - e), -Y + e, j * Z]], [i, 0, j]);
      o([[-X + e, i * Y, j * (Z - e)], [X - e, i * Y, j * (Z - e)], [X - e, i * (Y - e), j * Z], [-X + e, i * (Y - e), j * Z]], [0, i, j]);
      for (const l of [1, -1]) o([[i * X, j * (Y - e), l * (Z - e)], [i * (X - e), j * Y, l * (Z - e)], [i * (X - e), j * (Y - e), l * Z]], [i, j, l]);
    }
    return this;
  }
  y(x, y, z, r, h, col, r2 = r, seg = 12) { return this.geo(new T.CylinderGeometry(r2, r, h, r < .06 ? 7 : seg), col, new T.Matrix4().makeTranslation(x, y + h / 2, z)); }
  s(x, y, z, r, col, sy = 1, sx = 1, sz = 1) { return this.geo(new T.SphereGeometry(r, r < .1 ? 8 : 12, r < .1 ? 6 : 8), col, new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeScale(sx, sy, sz))); }
  t(x, y, z, R2, r, col, rx = 0, ry = 0, arc = Math.PI * 2, rz = 0) { return this.geo(new T.TorusGeometry(R2, r, 8, 22, arc), col, new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)))); }
  h(x, y, z, r, l, col, axe = 'z', r2 = r, seg = 16) { return this.geo(new T.CylinderGeometry(r2, r, l, seg), col, new T.Matrix4().makeTranslation(x, y, z).multiply(axe === 'z' ? new T.Matrix4().makeRotationX(Math.PI / 2) : new T.Matrix4().makeRotationZ(Math.PI / 2))); }
  fin() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return g; }
}
const pieds = (f, w, d, h, c = ME, e = .05) => { for (const i of [1, -1]) for (const j of [1, -1]) f.b(i * (w / 2 - e), 0, j * (d / 2 - e), .05, h, .05, c); };
const roues = (f, w, d) => { for (const i of [1, -1]) for (const j of [1, -1]) f.s(i * w / 2, .05, j * d / 2, .05, NO); };
const ecran = (f, x, y, z, w, h, ry = 0, rx = 0) => { f.b(x, y, z, w, h, .05, NO, ry, rx); const o = .03; f.b(x + Math.sin(ry) * o, y + .025, z + Math.cos(ry) * o, w - .05, h - .05, .02, EC, ry, rx); f.b(x + Math.sin(ry) * (o + .012), y + h * .45, z + Math.cos(ry) * (o + .012), w * .7, .025, .015, LU, ry, rx); };
const feuilles = (f, y, r, n, c = VE) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * (.35 + .5 * ((i * 7) % 5) / 5); f.s(Math.cos(a) * d, y + (i % 3) * r * .5, Math.sin(a) * d, r * .55, i % 2 ? c : 0x57b36c, 1.1); } };
const matelas = (f, y, c, w = .8) => { f.b(0, y, 0, w, .13, 1.75, BL); f.b(0, y + .1, -.62, w * .7, .1, .32, 0xffffff); f.b(0, y + .1, .32, w + .03, .06, 1.0, c); };
const M = {
  bureau: f => { f.b(0, .5, 0, 1.75, .06, .72, BO); f.b(-.72, 0, 0, .28, .5, .62, BL); f.b(.8, 0, 0, .06, .5, .62, BL); f.b(0, .12, .3, 1.4, .36, .04, CR); ecran(f, .3, .62, .02, .42, .28, Math.PI + .2); f.y(.3, .55, .02, .08, .08, GF); f.b(.25, .56, -.2, .34, .02, .12, GR); f.b(-.35, .56, -.08, .24, .03, .32, 0xffffff, .2); f.y(-.72, .56, .15, .05, .1, RO); },
  bureaus: f => { f.b(0, .5, 0, 1.6, .06, .6, BO); f.b(-.65, 0, 0, .25, .5, .5, BL); f.b(.72, 0, 0, .06, .5, .5, BL); ecran(f, .1, .6, -.12, .4, .27, 0); f.b(.12, .56, .12, .32, .02, .12, GR); f.b(-.5, .56, .05, .22, .09, .3, BU); },
  comptoir: f => { f.b(0, 0, .1, 1.94, .62, .4, BL); f.b(0, .12, .31, 1.9, .3, .03, 0x2f6f8f); f.b(0, .62, .14, 2, .07, .52, BO); f.b(0, .42, -.22, 1.9, .05, .4, BO); ecran(f, .45, .5, -.18, .4, .27, Math.PI); f.b(-.4, .69, .15, .22, .02, .3, 0xffffff); f.y(-.75, .69, .16, .07, .1, GR); f.s(-.75, .87, .16, .12, VE); },
  comptoirp: f => { f.b(0, 0, 0, 1, .6, .5, BL); f.b(0, .1, .26, .9, .32, .02, VE); f.b(0, .6, 0, 1, .06, .58, BO); f.b(.2, .66, .05, .16, .1, .12, RO); f.b(0, .66, .05, .14, .13, .1, BU); f.b(-.22, .66, .05, .2, .08, .14, JA); },
  caisse: f => { f.b(0, 0, 0, 1, .6, .5, BL); f.b(0, .1, .26, .9, .32, .02, VE); f.b(0, .6, 0, 1, .06, .58, BO); ecran(f, .1, .7, -.05, .36, .25, Math.PI); f.b(-.3, .66, .08, .2, .02, .26, 0xffffff); },
  rayon: f => { f.b(0, 0, 0, .96, 1.12, .26, BL); const c = [RO, BU, JA, TU, 0xffffff, 0xb98bd0]; for (let r = 0; r < 4; r++) { f.b(0, .06 + r * .26, .1, .9, .02, .16, GR); for (let i = 0; i < 6; i++) f.b(-.37 + i * .148, .08 + r * .26, .11, .1, .1 + ((i * 3 + r * 5) % 4) * .022, .1, c[(i * 2 + r) % 6]); } },
  chaise: f => { f.b(0, .28, 0, .42, .07, .42, BU); f.b(0, .32, -.2, .42, .4, .06, BU); pieds(f, .42, .42, .28); },
  etagere: f => { f.b(0, 0, 0, .66, 1.05, .3, BO); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) f.b(-.24 + i * .12, .1 + r * .33, .1, .09, .23, .16, [BU, RO, CR, TU, JA][(i + r) % 5]); },
  armoire: f => { f.b(0, 0, -.08, .82, 1.1, .56, BL); f.b(-.2, .08, .21, .36, .94, .02, 0xdfe9ea); f.b(.2, .08, .21, .36, .94, .02, 0xdfe9ea); f.b(-.05, .5, .23, .03, .16, .03, GF); f.b(.05, .5, .23, .03, .16, .03, GF); },
  lavabo: f => { f.b(0, 0, -.12, .7, .52, .5, BL); f.b(0, .52, -.12, .74, .06, .56, GR); f.b(0, .56, -.1, .42, .03, .3, 0xbfe3ea); f.y(0, .58, -.3, .025, .2, ME); f.b(0, .76, -.24, .04, .04, .16, ME); f.b(0, .9, -.38, .5, .3, .04, 0xc9e4ea); },
  lavabo2: f => { f.b(0, .42, 0, .4, .12, .3, BL); f.b(0, .52, .02, .28, .03, .18, 0xbfe3ea); f.b(0, .75, -.13, .36, .34, .03, 0xc9e4ea); },
  diplome: f => { f.b(0, .75, 0, .34, .26, .04, BF); f.b(0, .775, .02, .28, .21, .03, 0xffffff); },
  divan: f => { pieds(f, .66, 1.6, .36); f.b(0, .34, 0, .74, .13, 1.7, TU); f.b(0, .47, .1, .5, .015, 1.4, 0xffffff); f.b(0, .46, -.66, .56, .09, .28, BL); },
  brancard: f => { roues(f, .56, 1.4); for (const j of [-.6, .6]) { f.b(0, .1, j, .5, .04, .04, ME); f.b(0, .1, j * .8, .06, .36, .06, ME); } f.b(0, .42, 0, .76, .06, 1.75, ME); f.b(0, .47, 0, .7, .12, 1.7, TU); f.b(0, .57, -.62, .52, .08, .28, 0xffffff); for (const i of [1, -1]) { f.b(i * .4, .66, .1, .03, .03, .9, GR); f.b(i * .4, .48, -.3, .03, .2, .03, GR); f.b(i * .4, .48, .5, .03, .2, .03, GR); } },
  lit: f => { roues(f, .6, 1.5); f.b(0, .18, 0, .7, .14, 1.6, GR); f.b(0, .3, 0, .84, .08, 1.82, ME); matelas(f, .36, 0x8cc4d8); f.b(0, .3, -.93, .86, .5, .05, BO); f.b(0, .3, .93, .86, .36, .05, BO); },
  litrea: f => { roues(f, .62, 1.5); f.b(0, .14, 0, .72, .24, 1.5, BL); f.b(0, .36, 0, .86, .08, 1.82, GR); matelas(f, .42, 0xb9a6d6); for (const i of [1, -1]) { f.b(i * .44, .5, -.3, .03, .26, .6, BL); f.b(i * .44, .5, .45, .03, .22, .5, BL); } f.b(0, .4, -.93, .86, .4, .05, BL); },
  relax: f => { f.b(0, .06, .1, .5, .22, .9, GF); f.b(0, .3, .08, .66, .14, .7, 0x5b7fb8); f.b(0, .34, -.5, .66, .15, .85, 0x5b7fb8, 0, -.95); f.b(0, .2, .72, .6, .12, .55, 0x5b7fb8, 0, .35); for (const i of [1, -1]) f.b(i * .37, .4, 0, .1, .1, .6, BL); },
  chevet: f => { f.b(0, 0, -.12, .5, .46, .44, BL); f.b(0, .26, .11, .4, .13, .02, GR); f.y(-.1, .46, -.12, .05, .12, BU); f.s(.12, .54, -.14, .08, RO); f.s(.17, .6, -.1, .06, JA); },
  chariot: f => { roues(f, .4, .34); f.b(0, .1, 0, .5, .04, .42, ME); f.b(0, .34, 0, .5, .2, .42, RO); f.b(0, .56, 0, .54, .04, .46, BL); f.b(-.1, .6, 0, .18, .07, .16, 0xffffff); f.y(.13, .6, .05, .04, .12, BU); f.y(.13, .6, -.1, .04, .09, JA); for (const i of [1, -1]) f.b(i * .22, .1, 0, .03, .3, .03, ME); },
  platrier: f => { roues(f, .4, .34); f.b(0, .12, 0, .5, .44, .42, BL); f.b(0, .56, 0, .56, .04, .46, GR); f.y(-.1, .6, 0, .13, .12, 0xffffff, .15); f.h(.16, .65, 0, .06, .3, CR); f.h(.16, .76, 0, .05, .3, CR); },
  scope: f => { f.y(0, 0, 0, .2, .04, GF); f.y(0, .04, 0, .03, 1, ME); ecran(f, 0, .8, .03, .44, .32); f.b(0, .84, .065, .3, .02, .01, 0x7df08a); f.b(0, .92, .065, .3, .02, .01, RO); f.b(0, .4, 0, .24, .16, .2, BL); },
  respirateur: f => { roues(f, .34, .3); f.b(0, .1, 0, .46, .56, .4, BL); f.b(0, .3, .21, .32, .2, .02, BU); ecran(f, 0, .7, 0, .46, .34); f.b(0, .84, .035, .32, .02, .015, 0x7df08a); f.t(.2, .5, .22, .14, .02, 0xd5e9ee, 0, 1); f.y(-.2, .1, -.22, .07, .8, 0xffffff); },
  rideau: f => { f.h(0, 1.02, 0, .015, 1.8, ME, 'x'); for (let i = 0; i < 7; i++) f.b(-.8 + i * .13, .12, 0, .13, .9, i % 2 ? .05 : .09, i % 2 ? 0x9fd3d8 : 0xb4e0e2); },
  berceau: f => { roues(f, .34, .34); f.b(0, .1, 0, .3, .3, .3, ME); f.b(0, .4, 0, .46, .2, .42, 0xd9f1f5); f.b(0, .46, 0, .36, .1, .34, 0xffffff); f.s(0, .58, -.07, .08, 0xf0c6a6); f.b(0, .53, .08, .26, .08, .18, 0xf3a9be); },
  dialyseur: f => { roues(f, .4, .36); f.b(0, .08, 0, .5, .8, .44, BL); ecran(f, 0, .86, .02, .42, .28); f.y(-.12, .45, .25, .06, .3, RO); f.y(.1, .5, .25, .05, .2, BU); f.t(.12, .45, .24, .1, .018, RO); },
  perfusion: f => { f.y(0, 0, 0, .18, .04, GF); f.y(0, 0, 0, .02, 1.15, ME); f.b(0, 1.13, 0, .3, .03, .03, ME); f.b(.12, .86, 0, .13, .22, .06, 0xf6d98a); f.b(-.12, .86, 0, .13, .22, .06, 0xcfeaf5); f.b(0, .55, .04, .16, .2, .1, BU); },
  barres: f => { f.b(0, 0, 0, .8, .03, 1.8, 0x7fa650); for (const i of [1, -1]) { f.h(i * .34, .56, 0, .03, 1.7, BO); for (const j of [-.7, .7]) f.y(i * .34, 0, j, .025, .56, ME); } },
  velo: f => { f.b(0, 0, .05, .44, .06, .8, NO); f.b(0, .06, .1, .12, .34, .5, BL); f.h(0, .26, .32, .19, .1, GF, 'x'); f.b(0, .4, -.16, .06, .14, .06, ME); f.b(0, .5, -.16, .22, .06, .26, NO); f.b(0, .36, .34, .06, .36, .06, ME); f.b(0, .72, .32, .42, .04, .04, NO); ecran(f, 0, .74, .38, .2, .15, Math.PI); },
  tapis: f => { f.b(0, 0, .05, .7, .13, 1.6, NO); f.b(0, .11, .1, .54, .03, 1.4, GF); for (const i of [1, -1]) f.b(i * .32, .1, -.62, .05, .65, .05, ME); f.b(0, .72, -.62, .7, .05, .08, NO); ecran(f, 0, .76, -.64, .36, .24); },
  espalier: f => { for (const i of [1, -1]) f.b(i * .38, 0, 0, .05, 1.12, .08, BO); for (let i = 0; i < 8; i++) f.h(0, .12 + i * .135, .02, .018, .76, BF, 'x'); },
  toilette: f => { f.b(0, .3, -.2, .4, .36, .16, 0xffffff); f.y(0, 0, .06, .12, .24, 0xffffff, .16); f.y(0, .24, .06, .2, .06, 0xffffff); f.y(0, .3, .06, .19, .02, 0x9fb7c6); f.y(.28, .4, -.18, .06, .1, 0xffffff); },
  cloison: f => f.b(0, .08, 0, .96, .95, .05, 0x93b9c9),
  canape: f => { f.b(0, .08, 0, 1.8, .24, .66, 0xd98b4e); f.b(0, .3, -.27, 1.8, .4, .16, 0xc97a3f); f.b(-.45, .3, .04, .82, .1, .5, 0xe59d62); f.b(.45, .3, .04, .82, .1, .5, 0xe59d62); for (const i of [1, -1]) f.b(i * .92, .08, 0, .12, .4, .66, 0xc97a3f); },
  divanpsy: f => { f.b(0, .08, 0, .84, .24, .64, 0x9b7bb0); f.b(0, .3, -.26, .84, .42, .16, 0x8a6aa0); f.b(0, .3, .05, .76, .1, .46, 0xb094c4); for (const i of [1, -1]) f.b(i * .42, .08, 0, .1, .4, .62, 0x8a6aa0); },
  fauteuil: f => { f.b(0, .06, 0, .66, .24, .62, GF); f.b(0, .28, .03, .52, .1, .5, 0x5b86a8); f.b(0, .32, -.24, .56, .46, .13, 0x5b86a8); for (const i of [1, -1]) f.b(i * .3, .28, .02, .1, .2, .5, 0x47708f); },
  cafetiere: f => { f.b(0, 0, -.12, .9, .56, .54, CR); f.b(0, .56, -.12, .94, .05, .6, BO); f.b(-.2, .61, -.18, .3, .32, .3, NO); f.b(-.2, .68, -.02, .16, .1, .04, RO); f.y(.12, .61, -.1, .05, .09, 0xffffff); f.y(.26, .61, -.16, .05, .09, 0xffffff); f.s(.3, .68, .02, .07, RO); },
  frigo: f => { f.b(0, 0, -.1, .72, 1.15, .6, BL); f.b(0, .74, .21, .64, .36, .02, GR); f.b(0, .06, .21, .64, .64, .02, GR); f.b(-.24, .8, .24, .03, .2, .03, GF); f.b(.12, .86, .23, .12, .1, .01, JA); },
  frigol: f => { f.b(0, 0, -.1, .8, 1.12, .6, BL); f.b(0, .1, .21, .66, .92, .02, 0xaee0ea); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) f.y(-.22 + i * .15, .2 + r * .28, .2, .035, .13, [RO, BU, JA, TU][(i + r) % 4]); },
  tablebasse: f => { f.y(0, 0, 0, .06, .26, ME); f.y(0, .26, 0, .36, .05, BO); f.b(.04, .31, .02, .2, .02, .26, RO, .4); f.b(-.12, .31, -.08, .18, .02, .24, BU, -.3); },
  paillasse: f => { f.b(0, 0, -.1, 1, .56, .62, BL); f.b(0, .56, -.1, 1, .05, .68, 0x47555c); f.b(0, .8, -.36, .9, .04, .16, BL); f.b(-.18, .61, -.1, .16, .06, .2, NO); f.b(-.18, .64, -.2, .06, .3, .06, BL); f.h(-.18, .88, -.08, .04, .24, NO, 'z'); for (let i = 0; i < 4; i++) f.y(.12 + i * .09, .61, -.05, .025, .14, [RO, JA, BU, 0xb98bd0][i]); },
  automate: f => { f.b(0, 0, -.1, 1, .56, .62, BL); f.b(0, .56, -.1, 1, .05, .68, 0x47555c); f.b(0, .61, -.12, .74, .4, .5, GR); f.b(0, .66, .13, .6, .16, .02, 0x9fe0ea); ecran(f, .1, .85, .13, .3, .14); },
  micro: f => { f.b(0, 0, -.1, 1.96, .56, .62, BL); f.b(0, .56, -.1, 1.98, .05, .68, 0x47555c); ecran(f, -.55, .66, -.2, .5, .34); f.b(.1, .61, -.1, .2, .06, .26, NO); f.b(.1, .64, -.2, .07, .36, .07, BL); f.h(.1, .92, -.06, .05, .3, NO, 'z'); f.y(.5, .61, -.12, .1, .14, 0xa9e6d2, .05); f.y(.72, .61, -.18, .07, .2, 0xf3b1c0); f.b(.6, .85, -.36, .6, .04, .16, BL); },
  paillasser: f => { f.b(0, 0, -.1, 1.96, .56, .62, BL); f.b(0, .56, -.1, 1.98, .05, .68, 0x47555c); f.b(-.5, .61, -.14, .6, .4, .44, GR); f.b(-.5, .68, .09, .46, .2, .02, 0x9fe0ea); for (let i = 0; i < 6; i++) f.y(.15 + i * .1, .61, -.08, .03, .16, [RO, JA, BU, TU, 0xb98bd0, VE][i]); ecran(f, .55, .84, -.3, .5, .24); },
  serveur: f => { f.b(0, 0, -.1, .72, 1.15, .62, NO); for (let i = 0; i < 6; i++) { f.b(0, .1 + i * .17, .22, .62, .12, .02, GF); f.b(.2, .14 + i * .17, .24, .04, .03, .01, i % 2 ? 0x7df08a : LU); f.b(.26, .14 + i * .17, .24, .03, .03, .01, JA); } },
  culture: f => { f.b(0, 0, -.1, 1.8, .5, .6, BL); f.b(0, .5, -.1, 1.7, .5, .5, 0xcdeff0); for (let i = 0; i < 6; i++) f.y(-.68 + i * .27, .52, -.05, .09, .06, [0xf6b6a8, 0xf5dd8c, 0xb6e3b0][i % 3]); f.b(0, 1, -.1, 1.8, .06, .6, GR); },
  hologene: f => { f.y(0, 0, 0, .34, .16, GF); f.y(0, .16, 0, .3, .04, LU); for (let i = 0; i < 9; i++) { const a = i * .7; f.s(Math.cos(a) * .16, .28 + i * .085, Math.sin(a) * .16, .045, BU); f.s(-Math.cos(a) * .16, .28 + i * .085, -Math.sin(a) * .16, .045, RO); } },
  tableaub: f => { f.b(0, .42, 0, 1.5, .7, .05, GR); f.b(0, .45, .03, 1.42, .64, .02, 0xffffff); f.b(-.35, .9, .05, .5, .03, .01, BU); f.b(-.4, .78, .05, .4, .03, .01, RO); f.b(.35, .6, .05, .3, .3, .01, 0xbfe3ea); },
  estrade: f => { f.b(0, 0, 0, .5, .6, .4, BO); f.b(0, .6, 0, .56, .04, .46, BF, 0, .15); },
  ecolier: f => { f.b(0, .44, .22, .78, .05, .32, BO); pieds(f, .7, .2, .44); f.b(0, .26, -.18, .36, .06, .34, BU); f.b(0, .3, -.36, .36, .32, .05, BU); f.b(.1, .49, .24, .2, .015, .22, 0xffffff); f.y(0, 0, -.18, .03, .26, ME); },
  pupitre: f => { f.b(0, 0, -.1, .9, .52, .5, BL); f.b(0, .52, -.06, .94, .05, .62, GF); ecran(f, -.2, .6, -.24, .42, .3); ecran(f, .24, .6, -.22, .38, .28, -.35); f.b(-.05, .57, .06, .4, .02, .14, GR); f.b(.32, .57, .08, .06, .04, .06, RO); },
  vitre: f => { f.b(0, 0, 0, 1, .42, .07, BL); f.b(0, .42, 0, 1, .55, .03, 0xb5dfe6); f.b(0, .96, 0, 1, .04, .07, GF); },
  radiotable: f => { f.b(0, 0, 0, .5, .4, .9, BL); f.b(0, .4, 0, .72, .1, 1.8, GR); f.b(0, .5, 0, .62, .05, 1.7, 0x3f5e8f); f.b(-.4, 0, -.3, .12, 1.22, .16, ME); f.b(-.18, 1.1, -.3, .5, .1, .14, ME); f.b(0, .92, -.3, .3, .22, .3, BL); f.b(0, .87, -.3, .2, .06, .2, NO); },
  negatos: f => { f.b(0, .55, 0, .8, .48, .06, GF); for (const i of [-.19, .19]) { f.b(i, .59, .03, .34, .4, .02, 0xdff4fa); f.b(i, .64, .045, .16, .3, .01, 0x6c8fa8); } },
  echographe: f => { roues(f, .36, .36); f.b(0, .08, 0, .46, .4, .42, BL); f.b(0, .48, .08, .5, .06, .4, GR); f.b(0, .54, -.12, .06, .22, .06, ME); ecran(f, 0, .72, -.1, .48, .36); f.s(0, .9, -.05, .1, 0x8fb7c9, 1, 1, .2); f.t(.26, .4, .1, .09, .015, NO, 0, 1.5); },
  ecg: f => { roues(f, .36, .36); f.b(0, .08, 0, .46, .5, .4, BL); f.b(0, .58, .02, .5, .05, .46, GR); ecran(f, 0, .64, -.08, .46, .32); for (let i = 0; i < 5; i++) f.b(-.14 + i * .07, .76 + (i === 2 ? .06 : i === 3 ? -.03 : 0), -.04, .06, .02, .01, 0x7df08a); f.b(0, .34, .21, .3, .1, .02, RO); },
  scanner: f => { f.b(0, 0, -.55, 1.8, .3, .7, GR); f.t(0, .74, -.55, .55, .24, BL); f.t(0, .74, -.33, .5, .05, LU); f.t(0, .74, -.77, .5, .05, GR); f.b(0, 0, .55, .5, .52, 1.5, BL); f.b(0, .52, .3, .6, .1, 2.1, GR); f.b(0, .6, .3, .5, .05, 1.9, 0x3f5e8f); f.b(.72, .5, -.2, .16, .26, .04, EC); },
  irm: f => { f.b(0, 0, -.55, 1.7, .22, 1.3, GR); f.h(0, .78, -.55, .72, 1.2, BL, 'z', .72, 24); f.t(0, .78, .06, .54, .16, 0xe4eef0); f.t(0, .78, .12, .4, .035, BU); f.geo(new T.CircleGeometry(.4, 22), 0x27333a, new T.Matrix4().makeTranslation(0, .78, .07)); f.b(0, 0, .75, .5, .52, 1.1, BL); f.b(0, .52, .62, .58, .1, 1.5, GR); f.b(0, .6, .62, .48, .05, 1.4, 0x3f5e8f); },
  tableop: f => { f.b(0, 0, .1, .4, .1, .7, GF); f.b(0, .1, .1, .24, .44, .34, ME); f.b(0, .54, 0, .66, .08, 1.75, GF); f.b(0, .62, 0, .6, .09, 1.7, 0x2f9e8f); },
  scialytique: f => { f.y(0, 1.5, 0, .02, .3, ME); f.y(-.28, 1.4, 0, .3, .07, BL, .22); f.y(-.28, 1.38, 0, .24, .03, 0xfff6cf); f.y(.35, 1.42, .3, .22, .07, BL, .16); f.y(.35, 1.4, .3, .17, .03, 0xfff6cf); f.b(0, 1.5, .1, .8, .04, .04, ME); },
  arceau: f => { f.t(.1, .78, 0, .62, .07, BL, 0, 0, Math.PI, Math.PI * .5 + Math.PI); f.b(.72, 0, 0, .34, .72, .4, BL); f.b(.1, 1.34, 0, .34, .18, .34, GF); f.b(.1, .1, 0, .3, .16, .3, GF); },
  anesth: f => { roues(f, .44, .4); f.b(0, .08, 0, .6, .6, .5, 0x5b84a0); f.b(0, .68, 0, .64, .05, .54, BL); ecran(f, 0, .78, -.1, .44, .3); f.y(-.22, .2, .28, .05, .3, 0xffffff); f.y(.22, .73, .1, .07, .18, 0xd5e9ee); },
  ecrans: f => { f.y(0, 0, 0, .22, .05, GF); f.y(0, .05, 0, .035, .6, ME); ecran(f, -.22, .62, .02, .42, .3, .15); ecran(f, .22, .62, .02, .42, .3, -.15); ecran(f, 0, .95, 0, .5, .26); },
  chariotop: f => { roues(f, .4, .5); f.b(0, .1, 0, .5, .04, .6, ME); f.b(0, .5, 0, .54, .04, .7, ME); f.b(0, .54, 0, .48, .015, .62, 0x5fc0b2); for (let i = 0; i < 6; i++) f.b(0, .555, -.24 + i * .095, .3, .015, .025, 0xffffff); for (const i of [1, -1]) f.b(i * .22, .1, 0, .03, .4, .03, ME); },
  biblio: f => { f.b(0, 0, 0, .94, 1.1, .3, BF); for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) f.b(-.36 + i * .12, .08 + r * .34, .1, .09, .2 + (i * r % 3) * .03, .16, [0x7b4f9a, RO, CR, TU, JA, BU][(i * 2 + r) % 6]); },
  buffet: f => { f.b(0, 0, -.1, 1, .56, .66, 0xb5694a); f.b(0, .56, -.1, 1, .05, .72, CR); f.y(-.22, .61, -.1, .15, .05, 0xffffff); f.s(-.22, .68, -.1, .1, JA, .6); f.y(.2, .61, -.1, .15, .05, 0xffffff); f.s(.2, .68, -.1, .1, VE, .6); },
  vitrine: f => { f.b(0, 0, -.1, 1, .5, .66, 0xb5694a); f.b(0, .5, -.1, .94, .42, .56, 0xcdeaf0); f.b(0, .92, -.1, 1, .05, .66, CR); for (let i = 0; i < 4; i++) f.s(-.3 + i * .2, .6, .16, .07, [RO, JA, 0xf3b1c0, BO][i], .8); },
  tabler: f => { f.y(0, 0, 0, .2, .04, GF); f.y(0, .04, 0, .04, .46, ME); f.y(0, .5, 0, .42, .05, CR, .42, 18); f.y(.1, .55, .08, .04, .08, RO); f.y(-.12, .55, -.05, .12, .02, 0xffffff); },
  plantep: f => { f.y(0, 0, 0, .15, .3, CR, .2); feuilles(f, .45, .24, 9); },
  // mobilier de couloir (origine au centre de l'emprise)
  banc: f => { f.b(0, .28, 0, 1.86, .07, .5, 0x3f8fb0); f.b(0, .34, -.24, 1.86, .34, .06, 0x3f8fb0); f.b(0, .29, 0, .03, .08, .5, ME); for (const i of [-.75, .75]) f.b(i, 0, 0, .06, .28, .44, GF); for (const i of [-.93, 0, .93]) f.b(i, .34, .02, .04, .16, .4, ME); },
  plante: f => { f.y(0, 0, 0, .2, .4, 0xd9835f, .27); f.y(0, .37, 0, .24, .04, 0x5a4334); f.y(0, .4, 0, .035, .3, BF); feuilles(f, .75, .34, 12); },
  distrib: f => { f.b(0, 0, -.05, .82, 1.2, .66, 0xd0483e); f.b(-.1, .4, .29, .5, .68, .02, 0xbfe6ee); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) f.y(-.27 + i * .115, .45 + r * .21, .29, .035, .12, [JA, BU, VE, 0xffffff][(i + r) % 4]); f.b(.27, .62, .29, .14, .2, .02, NO); f.b(-.08, .12, .29, .5, .14, .02, NO); },
  poubelle: f => { f.y(0, 0, 0, .2, .52, GF, .24); f.y(0, .52, 0, .25, .05, TU); f.y(0, .55, 0, .13, .03, NO); },
  gel: f => { f.y(0, 0, 0, .2, .04, GF); f.y(0, .04, 0, .03, .7, ME); f.b(0, .72, .02, .24, .32, .16, BL); f.b(0, .9, .11, .16, .08, .02, TU); f.b(0, .66, .08, .1, .06, .1, BU); },
  ecran: f => { for (const i of [-.6, .6]) f.b(i, 0, 0, .06, .55, .3, GF); f.b(0, .5, 0, 1.7, .78, .1, NO); f.b(0, .55, .05, 1.6, .68, .02, 0x2f7f9f); f.b(-.4, .8, .07, .6, .06, .01, 0xffffff); f.b(-.45, .68, .07, .5, .04, .01, 0xbfe3ea); f.s(.45, .9, .06, .2, JA, 1, 1, .1); },
  aqua: f => { f.b(0, 0, 0, 1.8, .46, .62, BF); f.b(0, .46, 0, 1.74, .6, .56, 0x6fc6dd); f.b(0, .47, .285, 1.6, .08, .01, 0xe8d9a8); f.b(0, 1.06, 0, 1.8, .07, .62, NO); for (let i = 0; i < 6; i++) f.s(-.65 + i * .26, .64 + (i * 5 % 4) * .09, .285, .055, [RO, JA, 0xffffff][i % 3], .7, 1.3, .3); for (let i = 0; i < 4; i++) f.b(-.6 + i * .42, .52, .29, .05, .26, .015, VE); },
  sculpt: f => { f.b(0, 0, 0, .6, .3, .6, BL); f.t(0, .72, 0, .3, .07, 0xd9a441, 0, .4); f.t(0, .95, 0, .2, .055, 0xd9a441, 0, 1.6); f.s(0, 1.2, 0, .09, 0xd9a441); },
  // extérieur
  arbre: f => { f.y(0, 0, 0, .1, .8, BF, .07); },
  feuillage: f => { f.s(0, 1.25, 0, .62, 0xffffff, .95); f.s(.34, 1.0, .18, .42, 0xf0f0f0); f.s(-.32, 1.05, -.14, .44, 0xe6e6e6); f.s(.05, 1.68, -.05, .4, 0xffffff); },
  buisson: f => { f.s(0, .2, 0, .32, 0xffffff, .8); f.s(.26, .16, .08, .24, 0xeeeeee, .8); f.s(-.25, .17, -.05, .25, 0xeeeeee, .8); },
  voiture: f => { f.b(0, .16, 0, .86, .3, 1.86, 0xffffff); f.b(0, .44, -.08, .74, .28, 1.0, 0x35454f); f.b(0, .68, -.08, .7, .05, .86, 0xffffff); for (const i of [1, -1]) for (const j of [.58, -.58]) f.h(i * .4, .17, j, .17, .12, 0x22282c, 'x'); f.b(.28, .28, .93, .18, .08, .02, 0xfff3c4); f.b(-.28, .28, .93, .18, .08, .02, 0xfff3c4); },
  ambulance: f => { f.b(0, .18, -.2, 1.1, .98, 1.9, 0xffffff); f.b(0, .18, .98, 1.06, .5, .6, 0xffffff); f.b(0, .62, .86, .98, .42, .5, 0x35454f, 0, -.25); f.b(0, .5, -.2, 1.12, .16, 1.88, RO); f.b(0, .32, -.2, 1.12, .07, 1.88, JA); for (const i of [1, -1]) { f.b(i * .56, .78, -.4, .02, .3, .1, 0x2f6fc4); f.b(i * .56, .88, -.4, .02, .1, .3, 0x2f6fc4); for (const j of [.8, -.75]) f.h(i * .5, .2, j, .2, .14, 0x22282c, 'x'); } f.b(-.3, 1.16, .55, .28, .12, .14, 0x3f7fff); f.b(.3, 1.16, .55, .28, .12, .14, 0x3f7fff); },
  lampadaire: f => { f.y(0, 0, 0, .06, 2.1, GF, .035); f.b(0, 2.08, .22, .08, .05, .55, GF); f.b(0, 2.04, .42, .12, .04, .24, 0xfff1c0); },
  maison: f => { f.b(0, 0, 0, 3, 1.9, 2.4, 0xffffff); f.geo(new T.ConeGeometry(2.35, 1.2, 4), 0x9a5747, new T.Matrix4().makeTranslation(0, 2.5, 0).multiply(new T.Matrix4().makeRotationY(Math.PI / 4)).multiply(new T.Matrix4().makeScale(1, 1, .84))); for (const i of [-.9, 0, .9]) { f.b(i, .95, 1.21, .5, .6, .02, 0x6f93a8); f.b(i, .95, -1.21, .5, .6, .02, 0x6f93a8); } f.b(1.51, .95, 0, .02, .6, .6, 0x6f93a8); f.b(-1.51, .95, 0, .02, .6, .6, 0x6f93a8); f.b(0, 0, 1.22, .5, .8, .02, 0x7a5a42); },
  immeuble: f => { f.b(0, 0, 0, 3.4, 5.4, 3, 0xffffff); f.b(0, 5.4, 0, 3.5, .2, 3.1, 0xcfcfcf); for (let y = 0; y < 5; y++) for (const i of [-1.15, -.4, .4, 1.15]) { f.b(i, .5 + y, 1.51, .46, .56, .02, 0x7f9fb2); f.b(i, .5 + y, -1.51, .46, .56, .02, 0x7f9fb2); if (Math.abs(i) < 1.2) { f.b(1.71, .5 + y, i, .02, .56, .46, 0x7f9fb2); f.b(-1.71, .5 + y, i, .02, .56, .46, 0x7f9fb2); } } },
  saleté: f => { f.y(0, .012, 0, .2, .012, 0x8f8468, .19, 9); f.y(.16, .012, .1, .09, .012, 0x7d7258, .08, 8); f.b(-.1, .02, .08, .12, .03, .09, 0xffffff, .6); f.b(.08, .02, -.12, .1, .05, .06, JA, 1.2); },
};
// Personnages : pièces détachées, assemblées à chaque image. Taille adulte ≈ 1,25.
function capsule(r, l, col, bout) { const p = []; for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + i / 3 * Math.PI / 2; p.push(new T.Vector2(Math.cos(a) * r, -l + r + Math.sin(a) * r)); } for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; p.push(new T.Vector2(Math.cos(a) * r, -r + Math.sin(a) * r)); } const g = new T.LatheGeometry(p, 8); const f = new Forme(); f.geo(g, col); if (bout) { const k = lin(bout); for (let i = 0; i < f.p.length; i += 9) if (f.p[i + 1] < -l + r * 1.7) for (let j = 0; j < 3; j++) { f.c[i + j * 3] = k[0]; f.c[i + j * 3 + 1] = k[1]; f.c[i + j * 3 + 2] = k[2]; } } return f; }
const PERSO = {
  torse: () => { const p = [[0, 0], [.13, .005], [.155, .06], [.15, .2], [.165, .3], [.13, .38], [.06, .41], [0, .41]].map(a => new T.Vector2(...a)); return new Forme().geo(new T.LatheGeometry(p, 11), 0xffffff, new T.Matrix4().makeScale(1.05, 1, .8)).fin(); },
  jupe: () => { const p = [[.21, -.22], [.2, -.2], [.165, .06], [.16, .1]].map(a => new T.Vector2(...a)); const g = new T.LatheGeometry(p, 11); return new Forme().geo(g, 0xffffff, new T.Matrix4().makeScale(1.05, 1, .9)).fin(); },
  tete: () => { const f = new Forme(); f.s(0, .17, 0, .19, 0xffffff, 1.02); f.y(0, -.04, 0, .06, .08, 0xf0f0f0); for (const i of [1, -1]) { f.s(i * .068, .175, .175, .024, 0x120d0b, 1.35, 1, .5); f.s(i * .188, .16, 0, .035, 0xf4e6e0); } f.s(0, .135, .19, .022, 0xf2d8cf); return f.fin(); },
  court: () => { const f = new Forme(); f.geo(new T.SphereGeometry(.205, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5), 0xffffff, new T.Matrix4().makeTranslation(0, .19, -.02).multiply(new T.Matrix4().makeRotationX(-.32))); return f.fin(); },
  long: () => { const f = new Forme(); f.geo(new T.SphereGeometry(.21, 14, 8, 0, Math.PI * 2, 0, Math.PI * .52), 0xffffff, new T.Matrix4().makeTranslation(0, .185, -.02).multiply(new T.Matrix4().makeRotationX(-.35))); f.s(0, .06, -.1, .17, 0xf0f0f0, 1.25, 1.1, .7); return f.fin(); },
  chignon: () => { const f = new Forme(); f.geo(new T.SphereGeometry(.205, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5), 0xffffff, new T.Matrix4().makeTranslation(0, .19, -.02).multiply(new T.Matrix4().makeRotationX(-.32))); f.s(0, .33, -.15, .09, 0xf0f0f0); return f.fin(); },
  boucle: () => { const f = new Forme(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; f.s(Math.cos(a) * .14, .27 + (Math.sin(a) > .5 ? .02 : -.02), Math.sin(a) * .13 - .04, .09, 0xffffff); } f.s(0, .33, -.03, .13, 0xffffff); f.s(0, .18, -.13, .13, 0xf0f0f0); return f.fin(); },
  charlotte: () => { const f = new Forme(); f.geo(new T.SphereGeometry(.215, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5), 0xffffff, new T.Matrix4().makeTranslation(0, .18, -.01).multiply(new T.Matrix4().makeRotationX(-.15))); f.t(0, .19, -.01, .2, .02, 0xe8e8e8, Math.PI / 2 - .15); return f.fin(); },
  bras: () => capsule(.05, .33, 0xffffff).fin(), main: () => { const f = new Forme(); f.s(0, -.31, 0, .055, 0xffffff); return f.fin(); },
  jambe: () => { const f = capsule(.066, .4, 0xffffff, 0x23262b); f.b(0, -.41, .035, .11, .07, .2, 0x23262b); return f.fin(); },
  steth: () => new Forme().t(0, 0, .03, .085, .014, 0x2b3238, 1.25, 0).y(0, -.14, .135, .025, .02, ME).fin(),
  drap: () => { const f = new Forme(); f.b(0, 0, 0, .66, .17, .92, 0xffffff); return f.fin(); },
  balai: () => new Forme().y(0, 0, 0, .02, .95, BO).b(0, 0, .02, .34, .09, .1, 0x4f9ad0).fin(),
  chaiser: () => { const f = new Forme(); M.brancard(f); return f.fin(); },
};
R.MODELES = { Forme, M, PERSO, lin, faire: k => { const f = new Forme(); (M[k] || (() => {}))(f); return f.fin(); } };
})(window);
