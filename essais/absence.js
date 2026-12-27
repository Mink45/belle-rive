// La partie ne doit pas avancer sans le joueur : node essais/absence.js
const { lancer } = require('./photo.js');
(async () => {
  const { p, err, fin } = await lancer([390, 844]); let rate = 0; const dit = (ok, t) => { console.log(ok ? 'ok ' : 'KO ', t); if (!ok) rate++; };
  await p.evaluate(() => { VUE().r.render = () => {}; const G = CARRIERE.ouvrir('tilleuls'); ACTIONS.demarrer(G.S, 'k2'); ACTIONS.fermer(); ACTIONS.vitesse(4); window.CACHE = false; Object.defineProperty(document, 'hidden', { get: () => CACHE, configurable: true }); });
  const etat = () => p.evaluate(() => [JEU.S.t, JEU.S.cash]), avance = async ms => { const a = await etat(); await p.waitForTimeout(ms); const b = await etat(); return b[0] - a[0]; }, titre = () => p.evaluate(() => document.querySelector('#voile:not([hidden]) h2')?.textContent || '');
  const cache = v => p.evaluate(v => { CACHE = v; document.dispatchEvent(new Event('visibilitychange')); }, v), fen = n => p.evaluate(n => dispatchEvent(new Event(n)), n), reprendre = async () => { if (await titre() === 'Partie en pause') await p.click('#voile .opt'); };
  dit(await avance(1500) > 1, 'la partie avance quand on joue');
  await cache(true); dit(await avance(6000) === 0, 'application cachée : rien ne bouge'); await cache(false); await p.waitForTimeout(200); dit(await titre() === 'Partie en pause', 'au retour : ' + (await titre() || 'aucun message')); dit(await avance(1500) === 0, 'rien ne bouge avant « Reprendre »'); await reprendre(); dit(await avance(1500) > 1, 'la partie repart ensuite');
  await fen('blur'); dit(await avance(6000) === 0, 'autre application au premier plan : rien ne bouge'); await fen('focus'); await p.waitForTimeout(200); dit(await titre() === 'Partie en pause', 'au retour : ' + (await titre() || 'aucun message')); await reprendre();
  await fen('blur'); await p.waitForTimeout(400); await fen('focus'); dit(await avance(1500) > 1 && !await titre(), 'coupure très courte : la partie reprend seule');
  await p.evaluate(() => { const n = Date.now.bind(Date); Date.now = () => n() + 185000; }); await p.waitForTimeout(400); dit(await titre() === 'Partie en pause' && await avance(1500) === 0, 'trois minutes sans toucher l’écran : pause'); await reprendre(); dit(await avance(1500) > 1, 'la partie repart ensuite');
  await p.evaluate(() => ACTIONS.vitesse(0)); await cache(true); await p.waitForTimeout(5300); await cache(false); await p.waitForTimeout(200); dit(!await titre(), 'déjà en pause : pas de message'); 
  dit(!err.length, 'aucune erreur ' + err.join(' ')); await fin(); process.exit(rate ? 1 : 0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
