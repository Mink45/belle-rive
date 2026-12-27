// Vérifie qu'un doigt « oublié » par le navigateur ne bloque pas la vue : node essais/gestes.js
const { lancer } = require('./photo.js');
(async () => {
  const { p, err, fin } = await lancer([390, 844]); let ko = 0; const dire = (n, ok, d = '') => { if (!ok) ko++; console.log(ok ? 'ok ' : 'KO ', n, d); };
  await p.evaluate(() => {
    VUE().r.render = () => {}; ACTIONS.demarrer(MOTEUR.creer('calme', 'A'), 2);
    window.PERDRE = null; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'touchend', 'touchcancel']) window.addEventListener(t, e => { if (PERDRE?.includes(t)) e.stopImmediatePropagation(); }, true);
    const g = Object.getOwnPropertyDescriptor(PointerEvent.prototype, 'isPrimary').get; window.SECOND = false; Object.defineProperty(PointerEvent.prototype, 'isPrimary', { get() { return SECOND ? false : g.call(this); } });
  });
  const cdp = await p.context().newCDPSession(p), tp = (type, a) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: a.map(([x, y, id = 0]) => ({ x, y, id })) });
  const etat = () => p.evaluate(() => { const v = VUE(); return { x: v.cible.x, z: v.cible.z, d: v.dist, y: v.yaw }; }), regler = (a, b) => p.evaluate(([a, b]) => { PERDRE = a; SECOND = !!b; }, [a, b]);
  const glisser = async () => { await tp('touchStart', [[200, 300]]); for (let i = 1; i <= 8; i++) await tp('touchMove', [[200 - i * 12, 300 + i * 9]]); await tp('touchEnd', []); };
  const defile = async n => { await p.waitForTimeout(700); await centrer(); const a = await etat(); await glisser(); await p.waitForTimeout(200); const b = await etat(); dire(n, Math.hypot(a.x - b.x, a.z - b.z) > 1 && Math.abs(a.d - b.d) < .01 && Math.abs(a.y - b.y) < .01, `déplacement ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)}, zoom ${(b.d - a.d).toFixed(2)}, rotation ${(b.y - a.y).toFixed(2)}`); };
  const centrer = () => p.evaluate(() => { const v = VUE(); v.but = null; v.dist = 31; v.cible.x = 30; v.cible.z = 24; v.camera(); });
  const TOUT = ['pointerup', 'pointercancel', 'lostpointercapture'], perdu = async (l, x, y) => { await regler(l); await tp('touchStart', [[x, y]]); await tp('touchEnd', []); await regler(null); };
  await defile('un doigt');
  await p.evaluate(() => ACTIONS.poser('banc')); await defile('un doigt, banc en main');
  await perdu(TOUT, 120, 560); await defile('banc en main, doigt levé non signalé');
  await perdu([...TOUT, 'touchend', 'touchcancel'], 120, 560); await defile('aucun signal du tout');
  await perdu([...TOUT, 'touchend', 'touchcancel'], 120, 560); await regler(null, true); await defile('aucun signal, doigt suivant non principal'); await regler(null);
  await regler(TOUT); await tp('touchStart', [[120, 560]]); await p.evaluate(() => dispatchEvent(new Event('blur'))); await tp('touchEnd', []); await regler(null); await defile('retour après une autre app');
  // deux doigts : le zoom et la rotation marchent toujours, puis un seul doigt reprend le déplacement
  await centrer(); let a = await etat(); await tp('touchStart', [[150, 300, 0]]); await tp('touchStart', [[150, 300, 0], [250, 300, 1]]); for (let i = 1; i <= 8; i++) await tp('touchMove', [[150 - i * 8, 300 - i * 9, 0], [250 + i * 8, 300 + i * 9, 1]]); await p.waitForTimeout(400); let b = await etat(); dire('deux doigts', a.d - b.d > 2 && Math.abs(a.y - b.y) > .1, `zoom ${(b.d - a.d).toFixed(1)}, rotation ${(b.y - a.y).toFixed(2)}`);
  await tp('touchEnd', [[86, 228, 0]]); await p.waitForTimeout(400); a = await etat(); for (let i = 1; i <= 6; i++) await tp('touchMove', [[314 - i * 12, 372, 1]]); await p.waitForTimeout(400); b = await etat(); dire('deux doigts puis un', Math.hypot(a.x - b.x, a.z - b.z) > .5 && Math.abs(a.y - b.y) < .01 && Math.abs(a.d - b.d) < .01, `déplacement ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)}, zoom ${(b.d - a.d).toFixed(2)}`); await tp('touchEnd', []);
  await defile('un doigt après un pincement');
  // toucher le sol déplace le banc
  const f = () => p.evaluate(() => { const g = VUE().fant, b = new THREE.Box3().setFromObject(g); return [b.min.x, b.min.z].map(v => +v.toFixed(1)).join(); }), f0 = (await centrer(), await f()); await perdu(TOUT, 120, 560); await tp('touchStart', [[330, 250]]); await tp('touchEnd', []); await p.waitForTimeout(500); dire('toucher pour placer le banc', await f() !== f0, f0 + ' → ' + await f());
  dire('aucune erreur', !err.length, err.join('\n')); await fin(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 600)); process.exit(1); });
