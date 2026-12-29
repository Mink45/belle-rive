// Affichage 3D du jeu et gestes. Lit l'état du moteur, ne le modifie jamais (hors angles d'affichage).
(function (R) {
'use strict';
const T = THREE, { M, PERSO, Forme, lin, faire } = MODELES, { W, H, id } = MOTEUR, { PIECES, OBJETS, AILES, ENTREE, ZE, MALADIES } = D;
const HH = 1.25, HB = .3, EP = .05, borne = MOTEUR.borne;
const PEAU = [0xf3cdb0, 0xe9b992, 0xd9a077, 0xb97b52, 0x8c5a3c, 0x6b4430], CHEV = [0x2a1d18, 0x4a3022, 0x7a4f2c, 0xb98645, 0x1b1718, 0x8f3f22], GRIS = [0xd9d9d6, 0xb9b8b4, 0xf0efec],
  HABIT = [0x5a83b5, 0xc8604f, 0xe0a84a, 0x6fa86a, 0x8a6fae, 0x3f6f7f, 0xd98a9f, 0x7f8c96, 0xb5744a, 0x4a9c95], BAS = [0x35455a, 0x4a4f57, 0x6a5a4a, 0x2d3a4a, 0x7a8590];
const cache = {}, coul = h => cache[h] ||= new T.Color(h).convertSRGBToLinear();
const mel = (h, k, base = 0xffffff) => { const a = new T.Color(h), b = new T.Color(base); return '#' + b.lerp(a, k).getHexString(); };

class Vue {
  constructor(canvas, G) {
    this.cv = canvas; const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; this.dpr = Math.min(devicePixelRatio || 1, 2);
    const s = this.s = new T.Scene(); this.ciel = new T.Color(0xbfe0ea).convertSRGBToLinear(); s.background = this.ciel; s.fog = new T.Fog(this.ciel, 70, 150);
    this.cam = new T.PerspectiveCamera(30, 1, 1, 260); this.cible = { x: 30, z: 29 }; this.dist = 30; this.yaw = .62; this.pente = .86; this.but = null;
    s.add(new T.HemisphereLight(0xeaf6ff, 0xa89880, .66)); const so = this.soleil = new T.DirectionalLight(0xfff1dc, .66); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); so.shadow.bias = -.0006; so.shadow.normalBias = .02; s.add(so, so.target);
    this.mat = new T.MeshLambertMaterial({ vertexColors: true }); this.matV = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .55, depthWrite: false });
    this.geo = {}; this.stat = new T.Group(); this.murs = new T.Group(); this.dehors = new T.Group(); this.fant = new T.Group(); s.add(this.stat, this.murs, this.dehors, this.fant);
    this.parts = {}; for (const k in PERSO) this.lot(k, PERSO[k](), k === 'drap' || k === 'balai' || k === 'chaiser' ? 90 : 420);
    this.icones(); this.anneau = new T.Mesh(new T.RingGeometry(.34, .44, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff6b4a, transparent: true, opacity: .95 })); this.anneau.visible = false; s.add(this.anneau);
    this.cadre = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xff6b4a })); this.cadre.visible = false; s.add(this.cadre);
    this.sale = new T.InstancedMesh(faire('saleté'), this.mat, 260); for (let i = 0; i < 260; i++) this.sale.setColorAt(i, coul(0xffffff)); this.sale.count = 0; this.sale.receiveShadow = true; this.sale.frustumCulled = false; s.add(this.sale);
    this.tex = this.dalle(); this.m = new T.Matrix4(); this.m2 = new T.Matrix4(); this.b = new T.Matrix4(); this.v = new T.Vector3(); this.tps = 0; this.lent = 0; this.taille(); if (G) this.jeu(G);
  }
  lot(k, g, n) { const m = new T.InstancedMesh(g, this.mat, n); m.setColorAt(0, new T.Color(1, 1, 1)); m.castShadow = true; m.receiveShadow = k === 'drap' || k === 'chaiser'; m.frustumCulled = false; m.count = 0; this.s.add(m); this.parts[k] = m; }
  dalle() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(70,90,100,.16)'; g.lineWidth = 2; g.strokeRect(1, 1, 126, 126); g.strokeStyle = 'rgba(70,90,100,.07)'; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke(); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.generateMipmaps = true; return t; }
  icones() {
    this.bul = {}; const f = (k, fond, dessin) => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = 'rgba(20,40,45,.25)'; g.beginPath(); g.arc(48, 46, 37, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 42, 37, 0, 7); g.fill(); g.beginPath(); g.moveTo(38, 74); g.lineTo(48, 92); g.lineTo(58, 74); g.fill(); g.fillStyle = fond; g.beginPath(); g.arc(48, 42, 31, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; dessin(g);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const m = new T.InstancedMesh(new T.PlaneGeometry(.6, .6), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, fog: false }), 120); m.renderOrder = 5; m.frustumCulled = false; m.count = 0; this.s.add(m); this.bul[k] = m; };
    f('urg', '#d9402f', g => { g.fillRect(42, 24, 12, 36); g.fillRect(30, 36, 36, 12); });
    f('coeur', '#d9822b', g => { g.lineWidth = 6; g.beginPath(); g.moveTo(26, 43); g.lineTo(38, 43); g.lineTo(44, 28); g.lineTo(53, 58); g.lineTo(59, 43); g.lineTo(70, 43); g.stroke(); });
    f('fache', '#e8913a', g => { g.beginPath(); g.arc(37, 36, 4, 0, 7); g.arc(59, 36, 4, 0, 7); g.fill(); g.beginPath(); g.arc(48, 60, 11, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); });
    f('fatigue', '#5b6fb5', g => { g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('zz', 48, 53); });
    f('ok', '#2f9e6b', g => { g.beginPath(); g.moveTo(33, 43); g.lineTo(44, 54); g.lineTo(64, 32); g.stroke(); });
    f('outil', '#5d6a72', g => { g.beginPath(); g.moveTo(35, 56); g.lineTo(54, 36); g.stroke(); g.beginPath(); g.arc(58, 32, 9, 1.2, 5.4); g.stroke(); });
  }
  jeu(G) { this.G = G; G.on('plan', () => this.refaire()); G.on('sale', () => { this.majSale = true; }); G.on('smur', () => { this.sai = -1; }); this.majSale = true; this.sai = -1; this.refaire(); this.s.fog.near = 70; this.s.fog.far = 150; }
  taille() { const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight; this.lw = w; this.lh = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 38 : 30; this.cam.updateProjectionMatrix(); }
  modele(k) { return this.geo[k] ||= faire(k); }
  vider(g) { for (const m of g.children) { if (m.userData.prop) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); } g.clear(); }
  inst(grp, k, l, ombre = true) { // l : [x, y, z, angle, échelle, couleur]
    if (!l.length) return; const m = new T.InstancedMesh(this.modele(k), this.mat, l.length), o = new T.Object3D(); l.forEach((a, i) => { o.position.set(a[0], a[1], a[2]); o.rotation.y = a[3] || 0; o.scale.setScalar(a[4] || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, coul(a[5] === undefined ? 0xffffff : a[5])); }); m.castShadow = ombre; m.receiveShadow = true; m.frustumCulled = false; grp.add(m); return m;
  }
  refaire() { this.sols(); this.meubles(); this.quad = ''; this.majSale = true; if (this.sel_) this.choisir(this.sel_); }
  sols() {
    const G = this.G; if (this.sol) { this.s.remove(this.sol); this.sol.geometry.dispose(); } const p = [], c = [], uv = [], n = [];
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const k = id(x, z); if (!G.own[k]) continue; const r = G.piece[k] && G.id.get(G.piece[k]); let h; if (r && !PIECES[r.t].ouvert) h = mel(PIECES[r.t].coul, .26, 0xfaf8f3); else if (r) h = mel(PIECES[r.t].coul, .34, 0xf3eee4); else h = (x + z) % 2 ? '#ebe7df' : '#e4dfd5';
      const q = lin(h); p.push(x, 0, z, x, 0, z + 1, x + 1, 0, z + 1, x, 0, z, x + 1, 0, z + 1, x + 1, 0, z); uv.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0); for (let i = 0; i < 6; i++) { c.push(...q); n.push(0, 1, 0); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    this.sol = new T.Mesh(g, this.matSol ||= new T.MeshLambertMaterial({ vertexColors: true, map: this.tex })); this.sol.receiveShadow = true; this.s.add(this.sol);
  }
  meubles() {
    const G = this.G, par = {}; this.vider(this.stat); const aj = (k, a) => (par[k] ||= []).push(a);
    for (const p of G.S.pieces) for (const i of G.lay.get(p.id).items) aj(i.k, [i.x, 0, i.z, i.a]);
    for (const o of G.S.objets) { if (o.id === this.cacheObj) continue; const [w, d] = G.tailleObj(o.t, o.r); aj(o.t, [o.x + w / 2, 0, o.z + d / 2, o.r * Math.PI / 2]); }
    for (const k in par) this.inst(this.stat, k, par[k]);
  }
  // Murs façon maison de poupée : bas côté caméra, hauts au fond.
  faireMurs(ox, oz) {
    const G = this.G, { own, piece } = G, f = new Forme(); this.vider(this.murs);
    const teinte = c => { if (c < 0 || !own[c]) return ['#d5e3e4', '#f7faf9']; const r = piece[c] && G.id.get(piece[c]); return r && !PIECES[r.t].ouvert ? [mel(PIECES[r.t].coul, .62), mel(PIECES[r.t].coul, .1, 0xfffdf8)] : ['#c9d8d6', '#fbf8f1']; };
    const Q = (a, b, c, d, k) => f.quad(a, b, c, d, lin(k)), haut = '#ffffff', vit = lin('#a9dcea');
    const liste = new Map(), aFaire = []; const mur = (axe, x, z, a, b, bas) => { // axe 'x' : mur le long de z à l'abscisse x
      const h = bas ? HB : HH, m = Math.min(h, .4), vo = s => liste.get(axe + (axe === 'x' ? x : x + s) + ',' + (axe === 'x' ? z + s : z)), v0 = vo(-1) === undefined ? -EP : 0, v1 = vo(1) === undefined ? 1 + EP : 1, [a1, a2] = teinte(a), [b1, b2] = teinte(b), P = axe === 'x' ? (u, y, v) => [x + u, y, z + v] : (u, y, v) => [x + v, y, z + u], face = (u, y0, y1, col, s) => { const l = [P(u, y0, v0), P(u, y0, v1), P(u, y1, v1), P(u, y1, v0)]; if ((axe === 'x') === (s < 0)) Q(...l, col); else Q(...l.reverse(), col); };
      face(-EP, 0, m, a1, -1); face(EP, 0, m, b1, 1); if (h > m) { face(-EP, m, h, a2, -1); face(EP, m, h, b2, 1); }
      const t = [P(-EP, h, v0), P(-EP, h, v1), P(EP, h, v1), P(EP, h, v0)]; axe === 'x' ? Q(...t, haut) : Q(...t.reverse(), haut);
      for (const [v, w] of [[v0, -1], [v1, 1]]) { if (vo(w) === bas) continue; const e = [P(-EP, 0, v), P(EP, 0, v), P(EP, h, v), P(-EP, h, v)]; Q(...e, a2); Q(...e.slice().reverse(), a2); }
      const ext = (a < 0 || !own[a]) ? 1 : (b < 0 || !own[b]) ? -1 : 0; if (ext && !bas) { const u = ext * (EP + .012), l = [P(u, .5, .14), P(u, .5, .86), P(u, 1.02, .86), P(u, 1.02, .14)]; if ((axe === 'x') === (ext < 0)) f.quad(...l, vit); else f.quad(...l.reverse(), vit); }
    };
    const porte = (axe, x, z, col, l = 1, hh = 1.12) => { const B = (u, y, v, wu, h, wv, k) => axe === 'x' ? f.b(x + u, y, z + v, wu, h, wv, k) : f.b(x + v, y, z + u, wv, h, wu, k); for (const v of [.05, l - .05]) B(0, 0, v, .14, hh, .1, col); B(0, hh, l / 2, .16, .1, l, col); };
    // équipements : accrochés aux murs hauts de la pièce, sinon au-dessus de la porte (ou sur le comptoir d'accueil). Un point blanc par niveau de modèle
    const appareil = (B, y, forme, k, n) => {
      if (forme === 'ecran') { B(.05, y, 0, .06, .27, .38, 0x20363c); B(.085, y + .05, 0, .02, .17, .3, k); B(.1, y + .12, 0, .012, .025, .24, 0xffffff); }
      else if (forme === 'boite') { B(.08, y, 0, .14, .28, .26, k); B(.155, y + .115, 0, .015, .05, .16, 0xffffff); B(.155, y + .06, 0, .015, .16, .05, 0xffffff); }
      else if (forme === 'rail') { B(.07, y + .02, 0, .12, .03, .42, 0xdfe7e7); for (const v of [-.13, 0, .13]) B(.07, y + .05, v, .08, .16 + (v ? 0 : .05), .09, v ? k : 0xffffff); }
      else { B(.04, y + .1, 0, .07, .18, .12, 0xdfe7e7); B(.2, y + .2, 0, .3, .04, .05, 0xc3d0d2); B(.34, y + .08, 0, .14, .14, .2, k); }
      for (let i = 0; i <= n; i++) B(.04, y - .07, (i - n / 2) * .08, .03, .04, .045, 0xffffff);
    };
    const lignes = r => Object.keys(D.EQUIP[r.t] || {}).map((k, i) => [k, i]).filter(([k]) => r.equ?.[k] >= 0).map(([k, i]) => [D.EQUIP[r.t][k][2], D.COUL_EQ[i], r.equ[k]]), portes = new Map();
    const boitier = (x, y, z, c) => { f.b(x, y, z, .18, .08, .18, 0xf4f7f6); f.b(x, y + .08, z, .14, .12, .14, c); };
    const accrocher = r => {
      const l = lignes(r); if (!l.length) return; const places = [];
      for (const axe of ['z', 'x']) { const s = (axe === 'x' ? ox : oz) > 0 ? 1 : -1, n = axe === 'x' ? r.d : r.w, m = axe === 'x' ? (s > 0 ? r.x : r.x + r.w) : s > 0 ? r.z : r.z + r.d; for (let i = 0; i < n; i++) { const [x, z] = axe === 'x' ? [m, r.z + i] : [r.x + i, m]; if (liste.get(axe + x + ',' + z) === false) places.push([axe, s, x, z]); } }
      const pas = places.length >= l.length ? 1 : .5, tot = places.length / pas; const saut = pas === 1 ? Math.floor(places.length / l.length) : 1;
      l.forEach(([forme, c, n], i) => {
        if (i >= tot) { const q = portes.get(r.id); if (q) { const d = .5 + (i - (l.length - 1) / 2) * .22; q[0] === 'x' ? boitier(q[1], 1.22, q[2] + d, c) : boitier(q[1] + d, 1.22, q[2], c); } return; }
        const [axe, s, x, z] = places[pas === 1 ? i * saut : i >> 1], v0 = pas === 1 ? .5 : i % 2 ? .75 : .25;
        appareil((u, y, v, wu, h, wv, k) => axe === 'x' ? f.b(x + s * (EP + u), y, z + v0 + v, wu, h, wv, k) : f.b(x + v0 + v, y, z + s * (EP + u), wv, h, wu, k), .84, forme, c, n);
      });
    };
    const C = (x, z) => x >= 0 && z >= 0 && x < W && z < H ? id(x, z) : -1, O = c => c >= 0 && own[c], R2 = c => c >= 0 && piece[c] && !PIECES[G.id.get(piece[c]).t].ouvert;
    for (let z = 0; z <= H; z++) for (let x = 0; x <= W; x++) for (const axe of ['x', 'z']) {
      const b = C(x, z), a = axe === 'x' ? C(x - 1, z) : C(x, z - 1); if (!O(a) && !O(b)) continue; if (a >= 0 && b >= 0 && G.passe(a, b)) { if (G.porteDe.get(a) === b || G.porteDe.get(b) === a) { const r = G.id.get(G.porteDe.get(a) === b ? piece[a] : piece[b]); if (r.id !== this.sansP) porte(axe, x, z, PIECES[r.t].coul); portes.set(r.id, [axe, x, z]); } continue; }
      const pos = (axe === 'x' ? ox : oz) > 0, loin = pos ? a : b, pres = pos ? b : a; liste.set(axe + x + ',' + z, !!(O(loin) && (R2(loin) || !O(pres)))); aFaire.push([axe, x, z, a, b]);
    }
    for (const m of aFaire) mur(...m, liste.get(m[0] + m[1] + ',' + m[2]));
    for (const r of G.S.pieces) if (!PIECES[r.t].ouvert) accrocher(r); else { const l = lignes(r), c = l.length && G.lay.get(r.id).items.find(i => i.k === 'comptoir'); if (c) l.forEach(([, k], i) => boitier(c.x + Math.cos(c.a) * (i * .2 - .3), .69, c.z - Math.sin(c.a) * (i * .2 - .3), k)); }
    // niveau de la pièce : un liseré au sol au niveau 2, un double liseré et un bandeau lumineux sur les murs au niveau 3 ; autant de repères clairs que de niveaux au-dessus de la porte
    for (const r of G.S.pieces) if (r.niv > 1) {
      const c = PIECES[r.t].coul, bord = (e, l, k) => { const w = r.w - 2 * e, d = r.d - 2 * e, X = r.x + r.w / 2, Z = r.z + r.d / 2; for (const s of [-1, 1]) { f.b(X, .004, Z + s * (d / 2), w + l, .012, l, k); f.b(X + s * (w / 2), .004, Z, l, .012, d - l, k); } }; if (r.niv > 2) { bord(.2, .1, mel(c, .85)); bord(.36, .04, mel(c, .85)); } else bord(.2, .06, mel(c, .65));
      if (r.niv > 2 && !PIECES[r.t].ouvert) for (const axe of ['z', 'x']) { const s = (axe === 'x' ? ox : oz) > 0 ? 1 : -1, n = axe === 'x' ? r.d : r.w, m = axe === 'x' ? (s > 0 ? r.x : r.x + r.w) : s > 0 ? r.z : r.z + r.d; for (let i = 0; i < n; i++) { const [x, z] = axe === 'x' ? [m, r.z + i] : [r.x + i, m]; if (liste.get(axe + x + ',' + z) === false) axe === 'x' ? f.b(x + s * (EP + .03), HH - .16, z + .5, .05, .06, 1, 0xfff3c4) : f.b(x + .5, HH - .16, z + s * (EP + .03), 1, .06, .05, 0xfff3c4); } }
      const q = portes.get(r.id); if (q) for (let i = 0; i < r.niv; i++) { const d = .5 + (i - (r.niv - 1) / 2) * .2; for (const s of [-1, 1]) q[0] === 'x' ? f.b(q[1] + s * .085, 1.135, q[2] + d, .02, .07, .11, 0xffffff) : f.b(q[1] + d, 1.135, q[2] + s * .085, .11, .07, .02, 0xffffff); }
    }
    porte('z', ENTREE[0], ZE + 1, 0x0b6e69, 2, 1.45); f.b(ENTREE[0] + 1, 1.5, ZE + 1.5, 3.2, .1, 1.3, 0xf7faf9); f.b(ENTREE[0] + 1, 1.45, ZE + 2.13, 3.2, .2, .06, 0x0b6e69); for (const i of [-.5, 2.5]) f.b(ENTREE[0] + i, 0, ZE + 2.05, .08, 1.5, .08, 0xd5dcdd);
    const m = new T.Mesh(f.fin(), this.mat); m.userData.prop = 1; m.castShadow = m.receiveShadow = true; this.murs.add(m);
  }
  paysage(s) { // terrain, route, fleuve et saisons
    const G = this.G, sm = G.S.smur; this.vider(this.dehors); const f = new Forme(), Y = -.04, P = (x, z, w, d, k, y = Y) => f.quad([x, y, z], [x, y, z + d], [x + w, y, z + d], [x + w, y, z], lin(k));
    const herbe = ['#93bf78', '#9dbb6c', '#b3a867', '#e4ecee'][s], herbe2 = ['#8ab770', '#94b264', '#a99d5e', '#dae4e7'][s];
    P(-90, -90, 240, 132, herbe, -.07); for (let i = 0; i < 46; i++) { const x = (i * 37 % 150) - 45, z = (i * 53 % 110) - 60; P(x, z, 5 + i % 4 * 2, 4 + i % 3 * 2, herbe2, -.066 + i * .00002); }
    P(-90, 35, 240, 3.2, '#d9d2c4', -.045); P(26.5, 35, 7, 6, '#cfc6b4', -.043); for (let i = 0; i < 7; i++) P(26.5, 35.4 + i * .8, 7, .04, '#bdb4a2', -.041); P(-90, 41, 240, 6, '#6b757b', -.05); P(-90, 40.8, 240, .25, '#e8e6df', -.04); P(-90, 46.9, 240, 1.8, '#d9d2c4', -.045); for (let i = 0; i < 60; i++) P(-90 + i * 4, 43.9, 1.8, .14, '#f3f3ee', -.045);
    P(33.5, 38.2, 9, 2.6, '#7b858a', -.044); if (sm) { P(42, 38.6, 6, 2.2, '#7b858a', -.045); P(sm.heli ? .2 - 5.4 * sm.heli : 6.6, 38, sm.heli ? 19 + 5.4 * sm.heli : 12.6, 3, '#7b858a', -.044); } P(42, 36, 14, 5, '#7b858a', -.046); for (let i = 0; i < 8; i++) P(43 + i * 1.7, 36.2, .07, 2.5, '#f3f3ee', -.042); P(28.3, 41.2, 3.4, 5.6, '#7f888d', -.048); for (let i = 0; i < 7; i++) P(28.4 + i * .48, 41.4, .26, 5.2, '#f3f3ee', -.043);
    P(-90, 48.7, 240, .6, '#b8b0a0', -.03); P(-90, 49.3, 240, 26, '#63b3cd', -.5); for (let i = 0; i < 50; i++) P((i * 61 % 200) - 80, 50.5 + (i * 29 % 23), 3 + i % 4, .1, '#8fd0e2', -.49); P(-90, 75, 240, 60, herbe2, -.1);
    for (const a of AILES) if (!G.S.ailes.includes(a.id)) { P(a.x + .15, a.z + .15, a.w - .3, a.d - .3, ['#a6c98a', '#aec684', '#bdb27a', '#d8e2e5'][s], -.03); for (let i = 0; i < a.w; i += 2) { P(a.x + i + .3, a.z + .2, 1, .12, '#ffffff', -.02); P(a.x + i + .3, a.z + a.d - .32, 1, .12, '#ffffff', -.02); } for (let i = 0; i < a.d; i += 2) { P(a.x + .2, a.z + i + .3, .12, 1, '#ffffff', -.02); P(a.x + a.w - .32, a.z + i + .3, .12, 1, '#ffffff', -.02); } }
    f.b(35.2, -.05, 36.6, .9, 2.3, .22, 0x1f5fa8); f.b(35.03, 1, 36.72, .13, .9, .03, 0xffffff); f.b(35.37, 1, 36.72, .13, .9, .03, 0xffffff); f.b(35.2, 1.39, 36.72, .3, .13, .03, 0xffffff);
    const m = new T.Mesh(f.fin(), this.mat); m.userData.prop = 1; m.receiveShadow = true; this.dehors.add(m);
    const tr = [], fe = [], bu = [], cf = [[0x6fb35c, 0x86c26a, 0xf0b7c6], [0x4f9a4e, 0x5fa857, 0x6fb35c], [0xd98a3a, 0xc9612f, 0xe0b040], [0xe8f0f2, 0xdbe6ea, 0x4f7f5e]][s]; let g = 7; const al = () => (g = (g * 16807) % 2147483647) / 2147483647;
    const bon = (x, z) => !(x > 4.5 && x < 55.5 && z > -1.5 && z < 48.5) && !(z > 34 && z < 75) || (z > 38.6 && z < 40.4 && (x < 26 || x > 56) && !(sm && x > (sm.heli > 1 ? -12 : -7) && x < 21)); for (let i = 0; i < 330; i++) { const x = al() * 130 - 35, z = al() * 135 - 45; if (!bon(x, z) || Math.hypot(x - 30, z - 20) > 74) continue; const e = .9 + al() * .9; tr.push([x, -.07, z, 0, e]); fe.push([x, -.07, z, al() * 6, e, cf[Math.floor(al() * 3)]]); }
    for (const a of AILES) if (!G.S.ailes.includes(a.id)) for (let i = 0; i < a.w * a.d / 13; i++) { const x = a.x + 1.4 + al() * (a.w - 2.8), z = a.z + 1.4 + al() * (a.d - 2.8), v = a.z + a.d - z < 3 && a.id < 4; if (al() < .4 && !v) { const e = .8 + al() * .6; tr.push([x, -.05, z, 0, e]); fe.push([x, -.05, z, al() * 6, e, cf[Math.floor(al() * 3)]]); } else bu.push([x, -.05, z, al() * 6, .7 + al() * .5, cf[Math.floor(al() * 2)]]); }
    for (let x = -30; x < 90; x += 5.5) if ((x < 24 || x > 58) && !(sm && x > (sm.heli > 1 ? -12 : -7) && x < 21)) { tr.push([x, -.05, 39.7, 0, 1]); fe.push([x, -.05, 39.7, x, 1, cf[Math.abs(x | 0) % 3]]); tr.push([x + 2, -.05, 48, 0, 1.1]); fe.push([x + 2, -.05, 48, x, 1.1, cf[Math.abs(x | 0) % 2]]); }
    for (let i = 0; i < 9; i++) for (const z of [35.9]) { const x = 8 + i * 2.2; bu.push([x, -.05, z, i, .9, cf[i % 2]]); if (x + 28 < 42) bu.push([x + 28.6, -.05, z, i, .9, cf[i % 2]]); }
    this.inst(this.dehors, 'arbre', tr); this.inst(this.dehors, 'feuillage', fe); this.inst(this.dehors, 'buisson', bu, false);
    const ma = [], im = []; for (let i = 0; i < 30; i++) { const c = i % 3, x = c === 0 ? -8 - al() * 30 : c === 1 ? 66 + al() * 30 : al() * 110 - 25, z = c === 2 ? -10 - al() * 30 : al() * 60 - 25; if (tr.length && z < 33) (al() < .62 ? ma : im).push([x, -.07, z, Math.floor(al() * 4) * Math.PI / 2, .9 + al() * .3, [0xf3e9d8, 0xe8d5bd, 0xf2ddd0, 0xdfe6e4][i % 4]]); } for (let i = 0; i < 16; i++) (i % 3 ? ma : im).push([-40 + i * 9 + al() * 3, -.07, 80 + al() * 8, Math.PI * (i % 2), 1.1, [0xf3e9d8, 0xe8d5bd, 0xf2ddd0][i % 3]]);
    this.inst(this.dehors, 'maison', ma); this.inst(this.dehors, 'immeuble', im);
    const vo = [], la = []; for (let i = 0; i < 7; i++) if (i !== 2 && i !== 5) vo.push([43.85 + i * 1.7, -.04, 37.5, i % 2 ? 0 : Math.PI, 1, [0xd9483b, 0xf4f4f1, 0x3f6fa8, 0x2f3a40, 0xe0a84a, 0x8fa3ad, 0x5f8f6a][i]]); this.inst(this.dehors, 'voiture', vo); for (let x = -20; x < 90; x += 11) if (!(sm && ((x > (sm.heli > 1 ? -12 : -7) && x < 20) || (x > 34 && x < 48)))) la.push([x, -.05, 40.4, 0]); this.inst(this.dehors, 'lampadaire', la);
    this.circ = [0, 1, 2, 3].map(i => ({ m: this.inst(this.dehors, 'voiture', [[0, 0, 0, 0, 1, [0x3f8fb0, 0xf2c14e, 0xe8e8e4, 0xc8604f][i]]]), x: i * 37 - 40, s: i % 2 ? 1 : -1, v: 5 + i })); this.amb = this.inst(this.dehors, 'ambulance', [[0, 0, 0, 0]]); this.ambT = this.ambT || -99; if (sm) this.base();
  }
  ambulance() { this.ambT = this.tps; }
  // --- Personnages --------------------------------------------------------------
  poser(k, m, c) { const p = this.parts[k], i = p.count; if (i >= p.instanceMatrix.count) return; p.setMatrixAt(i, m); p.setColorAt(i, c); p.count++; }
  bulle(k, x, y, z) { const p = this.bul[k]; if (p.count >= 120) return; const m = this.m, e = borne(this.dist / 26, .8, 1.9); this._w ||= new T.Vector3(); m.compose(this.v.set(x, y, z), this.cam.quaternion, this._w.set(e, e, e)); p.setMatrixAt(p.count++, m); }
  corps(a, o, dt) { // assemble un personnage. o : couleurs et accessoires
    const { b, m, m2 } = this, e = o.e || 1, R = (x, y, z, rx, ry, rz) => { m2.makeRotationFromEuler(this._eu ||= new T.Euler()); this._eu.set(rx, ry, rz); m2.makeRotationFromEuler(this._eu); m2.setPosition(x, y, z); return m.multiplyMatrices(b, m2); };
    const va = a.va_ === undefined ? a.a || 0 : a.va_; let d = (a.a || 0) - va; d = Math.atan2(Math.sin(d), Math.cos(d)); a.va_ = va + d * Math.min(1, dt * 11); const ph = a.ph_ = (a.ph_ || a.ch_ % 7) + dt * (o.marche ? 9.5 : 2.2);
    let hy = .43, jg = 0, jd = 0, bg = .06, bd = .06, tx = 0, balance = 0; const pose = a.pose;
    if (o.marche) { jg = Math.sin(ph) * .62; jd = -jg; bg = -jg * .8; bd = -jd * .8; hy += Math.abs(Math.cos(ph)) * .03; }
    else if (pose === 'assis' || pose === 'relax') { hy = .36 + (pose === 'relax' ? .06 : 0); jg = jd = -1.45; bg = bd = -.55; if (pose === 'relax') { tx = -.5; jg = jd = -1.2; } if (o.trav) { bg = -1.15 + Math.sin(ph * 2) * .1; bd = -1.15 - Math.sin(ph * 2.4) * .1; } }
    else if (pose === 'travail') { bg = -1.1 + Math.sin(ph * 1.7) * .22; bd = -1.0 - Math.sin(ph * 2.1) * .22; tx = .06; }
    else if (pose === 'balai') { bg = -.8 + Math.sin(ph * 2.4) * .2; bd = -.9 + Math.sin(ph * 2.4) * .2; balance = Math.sin(ph * 2.4) * .3; }
    else if (pose === 'velo') { hy = .62; jg = -1 + Math.sin(ph * 3) * .45; jd = -1 - Math.sin(ph * 3) * .45; bg = bd = -1.15; tx = .14; }
    else if (pose === 'marche') { hy += a.py || 0; jg = Math.sin(ph * 2.2) * .4; jd = -jg; bg = bd = -.35; }
    else { bg += Math.sin(ph) * .03; bd -= Math.sin(ph) * .03; }
    const y0 = o.y || 0; b.makeRotationY(a.va_ + balance); b.setPosition(a.x + (o.dx || 0), y0, a.z + (o.dz || 0));
    if (pose === 'lit' || o.couche) { b.makeRotationY(a.va_); m2.makeRotationX(-Math.PI / 2); b.multiply(m2); b.setPosition(a.x + Math.sin(a.va_) * .62 * e, (a.py || .6) + .13, a.z + Math.cos(a.va_) * .62 * e); jg = jd = 0; bg = bd = .02; hy = .43; }
    this._ve ||= new T.Vector3(); b.scale(this._ve.set(e, e, e));
    if (pose === 'lit' || o.couche) { m2.makeRotationY(a.va_); m2.setPosition(a.x + Math.sin(a.va_) * .3, (a.py || .6) + .03, a.z + Math.cos(a.va_) * .3); if (e < .85) m2.scale(this._ve.set(.9, 1, .75)); this.poser('drap', m2, coul(o.drap || 0xcfe6ee)); }
    const th = Math.sin(tx) * .4, C = o.c; this.poser('torse', R(0, hy, 0, tx, 0, 0), C.haut);
    if (o.jupe && !(pose === 'lit') && !o.couche) this.poser('jupe', R(0, hy + .02, pose === 'assis' ? .05 : 0, pose === 'assis' ? -.5 : 0, 0, 0), C.haut);
    const ty = hy + .4 * Math.cos(tx), tz = th; this.poser('tete', R(0, ty, tz, o.trav && pose !== 'balai' ? .14 : 0, o.marche ? 0 : Math.sin(ph * .3 + a.ch_) * .25, 0), C.peau);
    this.poser(o.coif, R(0, ty, tz, o.trav && pose !== 'balai' ? .14 : 0, o.marche ? 0 : Math.sin(ph * .3 + a.ch_) * .25, 0), C.chev);
    for (const s of [1, -1]) { const rb = s > 0 ? bg : bd; this.poser('bras', R(s * .185, hy + .35 * Math.cos(tx), th * .9, rb, 0, s * .1), C.bras); this.poser('main', R(s * .185, hy + .35 * Math.cos(tx), th * .9, rb, 0, s * .1), C.peau); if (!(pose === 'lit' || o.couche)) this.poser('jambe', R(s * .078, hy + .02, 0, s > 0 ? jg : jd, 0, 0), C.bas); }
    if (o.steth) this.poser('steth', R(0, hy + .35, .02, tx, 0, 0), C.blanc); if (pose === 'balai') this.poser('balai', R(.05, 0, .42, .12, 0, 0), C.blanc);
    if (o.bebe) { this.poser('main', R(.02, hy + .62, .2, 0, 0, 0), C.peau); m2.makeScale(.3, .8, .16); m2.setPosition(0, hy + .24, .2); this.poser('drap', m.multiplyMatrices(b, m2), coul(0xf3a9be)); }
  }
  look(a) { // apparence stable tirée de l'identité
    if (a.lk_) return a.lk_; const h = a.ch_, vieux = a.age > 62, p = (l, k) => coul(l[Math.floor(h / k) % l.length]), blanc = coul(0xffffff); const c = { peau: p(PEAU, 3), chev: vieux ? p(GRIS, 7) : p(CHEV, 7), haut: p(HABIT, 11), bas: p(BAS, 13), blanc };
    const l = { c, e: a.age && a.age < 13 ? .62 + a.age * .022 : .97 + (h % 9) * .008, coif: a.f ? ['long', 'chignon', 'boucle', 'long'][h % 4] : ['court', 'court', 'boucle', 'court'][h % 4] }; c.bras = h % 3 ? c.haut : c.peau;
    if (a.role === 'med') { c.haut = c.bras = blanc; c.bas = coul(0x3b4d63); l.jupe = 1; l.steth = 1; } if (a.role === 'inf') { c.haut = coul(0x2ba8a0); c.bas = coul(0x238c86); c.bras = c.peau; } if (a.role === 'acc') { c.haut = c.bras = coul(0x2f4b8f); c.bas = coul(0x26304a); } if (a.role === 'tec') { c.haut = c.bras = coul(0xe8883a); c.bas = coul(0x4a5560); l.coif = 'charlotte'; c.chev = coul(0xd9742b); }
    if (!a.role && a.f && h % 5 === 0) l.jupe = 1; return a.lk_ = l;
  }
  gens(dt) {
    const G = this.G, S = G.S; for (const k in this.parts) this.parts[k].count = 0; for (const k in this.bul) this.bul[k].count = 0; const bloc = this._bloc ||= { haut: coul(0x2f9e8f), chev: coul(0x3fb3a3) }, blouse = this._blo ||= coul(0xd7e6ea);
    for (const a of S.staff) {
      const l = this.look(a), marche = !!(a.ch && a.ch.length), p = a.pi && G.id.get(a.pi); let o = { ...l, marche, trav: a.pose === 'travail' || (a.pose === 'assis' && a.e === 'poste') || a.pose === 'balai' };
      if (p && a.la && (p.t === 'bloc' || p.t === 'cathe')) { o.c = { ...l.c, haut: bloc.haut, bras: bloc.haut, bas: bloc.haut, chev: bloc.chev }; o.coif = 'charlotte'; o.steth = 0; } this.corps(a, o, dt);
      if (a.e === 'repos' && !marche && !(a.pp && G.id.get(a.pp[0])?.t === 'cafe')) this.bulle('fatigue', a.x, 1.75, a.z); else if (a.tache && a.tache.p && !marche) this.bulle('outil', a.x, 1.95, a.z);
    }
    for (const a of S.pat) {
      const l = this.look(a), marche = !!(a.gl || (a.ch && a.ch.length)), roule = (a.urg || a.couche) && (a.e === 'file' || a.e === 'entre' || a.e === 'quai' || a.e === 'crit' || (a.e === 'part' && a.couche)), o = { ...l, marche }; if (a.e === 'mort' && S.t - a.fin > 4) continue;
      if (a.pose === 'lit' || a.pose === 'relax' || roule) { o.c = { ...l.c, haut: blouse, bras: l.c.peau }; o.jupe = 0; }
      if (roule) { o.marche = false; o.couche = 1; const pp = a.pose; a.pose = null; a.py = .62; const va = a.va_; this.corps(a, o, dt); a.pose = pp; const y = a.va_ ?? va ?? 0; this.b.makeRotationY(y); this.b.setPosition(a.x, 0, a.z); this.poser('chaiser', this.b, l.c.blanc); if (marche) { const s = this._sec ||= {}; const q = { x: a.x - Math.sin(y) * 1.15, z: a.z - Math.cos(y) * 1.15, a: y, va_: y, ph_: a.phs_ || 0, ch_: a.ch_ + 5, pose: null }; this.corps(q, { ...this.look({ ch_: a.ch_ + 5, role: 0, f: a.ch_ % 2 }), marche: true, c: this._cs ||= { peau: coul(PEAU[1]), chev: coul(CHEV[1]), haut: coul(0xffffff), bras: coul(0xd9402f), bas: coul(0x2f4b8f), blanc: coul(0xffffff) } }, dt); a.phs_ = q.ph_; } }
      else { if (a.e === 'part' && a.bebe) o.bebe = 1; this.corps(a, o, dt); }
      if (a.e === 'mort') continue; if (a.urg && a.e !== 'part') { if (a.e !== 'soin' || a.sante < 35) this.bulle('urg', a.x, 1.7 + Math.sin(this.tps * 4 + a.ch_) * .05, a.z); } else if (a.e === 'file' && a.v && G.pcEtat(a)) this.bulle('coeur', a.x, 1.72, a.z); else if (a.e === 'file' && a.pat < 28) this.bulle('fache', a.x, 1.72, a.z); else if (a.e === 'part' && S.t - a.fin < 5) { if (a.issue === 'gueri') this.bulle('ok', a.x, 1.72, a.z); else if (a.issue === 'fache') this.bulle('fache', a.x, 1.72, a.z); }
    }
    for (const k in this.parts) { const p = this.parts[k]; p.visible = p.count > 0; p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true; } for (const k in this.bul) { const p = this.bul[k]; p.visible = p.count > 0; p.instanceMatrix.needsUpdate = true; }
  }
  // --- Image ----------------------------------------------------------------------
  image(dt, vit) {
    const G = this.G; this.tps += dt; const s = G.saison(); if (s !== this.sai || this.nail !== G.S.ailes.length) { this.sai = s; this.nail = G.S.ailes.length; this.paysage(s); }
    if (this.but) { const k = Math.min(1, dt * 6), b = this.but; this.cible.x += (b.x - this.cible.x) * k; this.cible.z += (b.z - this.cible.z) * k; if (b.d) this.dist += (b.d - this.dist) * k; if (Math.hypot(b.x - this.cible.x, b.z - this.cible.z) < .05) this.but = null; }
    if (this.suivi) { const a = G.id.get(this.suivi); if (a && a.x) { this.cible.x += (a.x - this.cible.x) * Math.min(1, dt * 4); this.cible.z += (a.z - this.cible.z) * Math.min(1, dt * 4); } else this.suivi = 0; }
    this.camera(); const ox = Math.sin(this.yaw), oz = Math.cos(this.yaw), q = (ox > 0) + ',' + (oz > 0); if (q !== this.quad) { this.quad = q; this.faireMurs(ox, oz); }
    if (this.majSale) { this.majSale = false; let i = 0; const o = new T.Object3D(); for (const c in G.S.sale) { if (i >= 260) break; const x = c % W, z = Math.floor(c / W); o.position.set(x + .5 + Math.sin(c) * .2, 0, z + .5 + Math.cos(c * 3) * .2); o.rotation.y = +c; o.scale.setScalar(.6 + G.S.sale[c] * .25); o.updateMatrix(); this.sale.setMatrixAt(i++, o.matrix); } this.sale.count = i; this.sale.visible = i > 0; this.sale.instanceMatrix.needsUpdate = true; }
    this.gens(vit ? dt * Math.min(2.2, Math.sqrt(vit)) : dt * .25); const o = this._ob ||= new T.Object3D();
    for (const c of this.circ) { c.x += c.s * c.v * dt * (vit ? 1 : .2); if (c.x > 100) c.x = -45; if (c.x < -45) c.x = 100; o.position.set(c.x, -.05, c.s > 0 ? 45.5 : 42.4); o.rotation.y = c.s * Math.PI / 2; o.scale.setScalar(1); o.updateMatrix(); c.m.setMatrixAt(0, o.matrix); c.m.instanceMatrix.needsUpdate = true; }
    const ta = this.tps - this.ambT; this.amb.visible = ta < 13; if (ta < 13) { const x = ta < 3 ? 80 - (1 - (1 - ta / 3) ** 2) * 47 : ta < 9 ? 33 : 33 - (ta - 9) ** 2 * 5; o.position.set(x, -.04, 39.5); o.rotation.y = -Math.PI / 2; o.updateMatrix(); this.amb.setMatrixAt(0, o.matrix); this.amb.instanceMatrix.needsUpdate = true; }
    if (G.S.smur) this.flotte(dt, vit);
    if (this.sel_) { const a = G.id.get(this.sel_); if (!a) this.choisir(0); else if (a.nom) { this.anneau.position.set(a.x, .03, a.z); this.anneau.scale.setScalar(1 + Math.sin(this.tps * 5) * .06); } }
    const d = borne(this.dist * .62, 13, 44), so = this.soleil, c = so.shadow.camera; if (Math.abs((c.right || 0) - d) > .5) { c.left = -d; c.right = d; c.top = d; c.bottom = -d; c.near = 5; c.far = 120; c.updateProjectionMatrix(); } const pas = d * 2 / 2048 * 8, sx = Math.round(this.cible.x / pas) * pas, sz = Math.round(this.cible.z / pas) * pas; so.position.set(sx - 22, 44, sz + 16); so.target.position.set(sx, 0, sz);
    this.r.render(this.s, this.cam);
    // allège l'image si l'appareil peine
    this.moy = (this.moy || 16) * .97 + dt * 1000 * .03; if (this.tps > 6 && this.moy > 30 && this.tps - this.lent > 6 && this.auto !== false) { this.lent = this.tps; if (this.dpr > 1.3) { this.dpr = Math.max(1.25, this.dpr - .5); this.taille(); } else if (this.r.shadowMap.enabled && this.moy > 38) { so.castShadow = false; } }
  }
  camera() { const c = this.cible; c.x = borne(c.x, 2, 58); c.z = borne(c.z, -2, 44); this.dist = borne(this.dist, 9, 78); const p = this.pente + borne((this.dist - 20) / 160, 0, .22), h = Math.sin(p) * this.dist, l = Math.cos(p) * this.dist; this.cam.position.set(c.x + Math.sin(this.yaw) * l, h, c.z + Math.cos(this.yaw) * l); this.cam.lookAt(c.x, .3, c.z); if (this.dec) this.cam.setViewOffset(this.lw, this.lh, this.dec[0], this.dec[1], this.lw, this.lh); else if (this.cam.view && this.cam.view.enabled) this.cam.clearViewOffset(); this.cam.updateMatrixWorld(); this.cam.matrixWorldInverse.copy(this.cam.matrixWorld).invert(); }
  sol2(px, py, y = 0) { const r = this.cv.getBoundingClientRect(), v = this.v.set((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2, .5).unproject(this.cam), o = this.cam.position, k = (y - o.y) / (v.y - o.y); return k > 0 ? { x: o.x + (v.x - o.x) * k, z: o.z + (v.z - o.z) * k } : null; }
  ecran(x, y, z) { const v = this.v.set(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * this.lw, y: (1 - v.y) / 2 * this.lh, ok: v.z < 1 }; }
  viser(px, py) { // quoi sous le doigt ? une personne, puis un objet, puis une pièce
    const G = this.G; let b = null, bd = 26; for (const a of [...G.S.staff, ...G.S.pat]) { const e = this.ecran(a.x, a.pose === 'lit' ? .8 : .75, a.z), d = Math.hypot(e.x - px, (e.y - py) * .8); if (d < bd) { bd = d; b = a; } } if (b) return { type: b.role ? 'staff' : 'pat', o: b };
    const p = this.sol2(px, py); if (!p) return null; const sm = G.S.smur; if (sm && p.z > 37 && p.z < 41.4 && p.x > (sm.heli ? .8 - 5.4 * sm.heli : 6.8) && p.x < 7 + sm.places * 3) return { type: 'smur' }; const x = Math.floor(p.x), z = Math.floor(p.z); if (x < 0 || z < 0 || x >= W || z >= H) return null; const c = id(x, z); if (G.piece[c]) return { type: 'piece', o: G.id.get(G.piece[c]) };
    for (const y of [0, .6]) { const q = this.sol2(px, py, y); const o = G.S.objets.find(o => { const [w, d] = G.tailleObj(o.t, o.r); return q.x >= o.x && q.z >= o.z && q.x < o.x + w && q.z < o.z + d; }); if (o) return { type: 'objet', o }; }
    const a = AILES.find(a => !G.S.ailes.includes(a.id) && x >= a.x && z >= a.z && x < a.x + a.w && z < a.z + a.d); return a ? { type: 'aile', o: a } : null;
  }
  choisir(i) {
    this.sel_ = i; const a = i && this.G.id.get(i); this.anneau.visible = !!(a && a.nom); this.cadre.visible = !!(a && !a.nom); if (!a || a.nom) return; let x = a.x, z = a.z, w = a.w, d = a.d; if (!w) [w, d] = this.G.tailleObj(a.t, a.r);
    const f = new Forme(), e = .09, k = 0xff6b4a; f.b(x + w / 2, .01, z, w + e, .08, e, k); f.b(x + w / 2, .01, z + d, w + e, .08, e, k); f.b(x, .01, z + d / 2, e, .08, d + e, k); f.b(x + w, .01, z + d / 2, e, .08, d + e, k); this.cadre.geometry.dispose(); this.cadre.geometry = f.fin();
  }
  cacher(i) { if ((this.cacheObj || 0) !== i) { this.cacheObj = i; this.meubles(); } } // meuble en cours de déplacement
  cacherPorte(i) { if ((this.sansP || 0) !== i) { this.sansP = i; this.quad = ''; } } // pièce en cours de modification : seule la porte de l'aperçu se voit
  aller(x, z, d) { this.suivi = 0; this.but = { x, z, d }; }
  // Aperçu pendant la construction
  fantome(F) {
    const g = this.fant; for (const m of g.children) if (m.userData.prop) m.geometry.dispose(); g.clear(); if (!F) return; const c = F.ok ? 0x2fae78 : 0xe0483a, f = new Forme(), { x, z, w, d } = F;
    f.quad([x, .03, z], [x, .03, z + d], [x + w, .03, z + d], [x + w, .03, z], lin(c)); const m = new T.Mesh(f.fin(), this.matV); m.userData.prop = 1; m.renderOrder = 2; g.add(m);
    const b = new Forme(), e = .1; b.b(x + w / 2, 0, z, w + e, .22, e, c); b.b(x + w / 2, 0, z + d, w + e, .22, e, c); b.b(x, 0, z + d / 2, e, .22, d + e, c); b.b(x + w, 0, z + d / 2, e, .22, d + e, c); const mk = (k, X, Z, a) => { const q = new T.Mesh(this.modele(k), this.mat); q.position.set(X, .02, Z); q.rotation.y = a; q.castShadow = true; g.add(q); };
    if (F.obj) { mk(F.t, x + w / 2, z + d / 2, F.r * Math.PI / 2); const s = Math.sin(F.r * Math.PI / 2), k = Math.cos(F.r * Math.PI / 2); b.b(x + w / 2 + s * (w / 2 + .3), 0, z + d / 2 + k * (d / 2 + .3), .22, .05, .22, c, Math.PI / 4); }
    else { const L = PLANS.poser(F.t, x, z, w, d, F.r, F.pe); for (const i of L.items) mk(i.k, i.x, i.z, i.a); if (!PIECES[F.t].ouvert) { const p = L.dehors, q = L.dedans, mx = (p[0] + q[0] + 1) / 2, mz = (p[1] + q[1] + 1) / 2, col = PIECES[F.t].coul, lx = p[0] === q[0]; for (const i of [-.45, .45]) b.b(mx + (lx ? i : 0), 0, mz + (lx ? 0 : i), .14, 1.12, .14, col); b.b(mx, 1.1, mz, lx ? 1.04 : .16, .1, lx ? .16 : 1.04, col); b.b(p[0] + .5, .02, p[1] + .5, .5, .05, .5, c, Math.PI / 4); for (const o of F.libres || []) if (o.pt !== L.pt) { const u = o.dehors[0] === o.dedans[0]; b.b(o.x, 0, o.z, u ? .5 : .16, .3, u ? .16 : .5, 0xffffff); } } else for (const p of L.postes) b.b(p.c[0] + .5, .02, p.c[1] + .5, .5, .05, .5, c, Math.PI / 4); }
    const n = new T.Mesh(b.fin(), this.mat); n.userData.prop = 1; g.add(n);
  }
}
R.Vue = Vue;
})(window);
