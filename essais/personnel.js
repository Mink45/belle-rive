// Onglet Équipe > Besoins : les manques annoncés sont-ils justes ? node essais/personnel.js partie.json|poste [dossier] [largeur] [hauteur]
const { lancer } = require('./photo.js'), fs = require('fs'), src = process.argv[2], dos = process.argv[3], L = +process.argv[4] || 390, H = +process.argv[5] || 844;
(async () => {
  const { p, err, fin } = await lancer([L, H]); let ko = 0; const dit = (ok, t) => { console.log(ok ? 'ok ' : 'KO ', t); if (!ok) ko++; }, photo = async (n, y) => { if (!dos) return; await p.evaluate(y => { window.IMG = 3; if (y) document.querySelector('.corps').scrollTop = y; }, y || 0); await p.waitForTimeout(600); await p.screenshot({ path: `${dos}/eff${L}${n}.png` }); };
  const r = await p.evaluate(j => {
    const v = VUE(), rr = v.r.render.bind(v.r); v.r.render = (a, b) => { if (window.IMG) { rr(a, b); IMG--; } }; const G = j[0] === '{' ? new MOTEUR.Jeu(JSON.parse(j)) : CARRIERE.ouvrir(j), S = G.S; S.cash = 2e5; let mal = 0;
    for (let i = 0; i < 3000; i++) { if (S.att) G.repondre(1); G.pas(.1); if (i % 100 === 99) for (const e of G.effectifs()) if (Math.abs(e.tra + e.pau + e.lib - e.n) > .05) mal++; }
    S.att = null; ACTIONS.demarrer(S, 'k3'); ACTIONS.fermer(); ACTIONS.vitesse(0); return { mal, l: JEU.effectifs().map(e => e.k + ' ' + e.n + ' ' + e.etat + (e.nb ? ' +' + e.nb : '')) }; }, /\.json$/.test(src) ? fs.readFileSync(src, 'utf8') : src);
  dit(!r.mal, 'au travail + en pause + sans patient = effectif'); console.log('   ', r.l.join(', '));
  await p.waitForTimeout(300); await p.evaluate(() => ACTIONS.ouvrir('equipe', 'bes')); await p.waitForTimeout(300); console.log('   ', (await p.innerText('.effh')).replace(/\n+/g, ' ')); await photo('a'); await photo('b', 420);
  const badge = await p.evaluate(() => { const i = document.getElementById('dock').children[1].querySelector('i'); return [i.hidden ? 0 : +i.textContent, JEU.effectifs().reduce((t, e) => t + e.nb, 0)]; }); await p.waitForTimeout(500); dit(badge[0] === badge[1], 'pastille du bouton Équipe : ' + badge[0]);
  if (badge[1]) { await p.evaluate(() => { window.K = JEU.effectifs().find(e => e.nb); }); await p.click('.eff .gros'); await p.waitForTimeout(300); const t = (await p.innerText('.corps')).replace(/\n+/g, ' | '); dit(t.includes('Il manque'), 'Recruter : ' + t.slice(0, 150)); await photo('c');
    dit(await p.evaluate(() => { const nb = () => (JEU.effectifs().find(e => e.k === K.k) || {}).nb || 0, a = nb(); for (let i = 0; i < a; i++) { const c = JEU.genere(K.r, K.spec || null); c.id = 9e6 + i; JEU.S.cand.push(c); JEU.S.cash += 5000; JEU.recruter(c.id); } for (let i = 0; i < 10; i++) JEU.pas(.1); return nb() === 0; }), 'le manque disparaît dès l’embauche'); }
  dit(await p.evaluate(() => { const G = new MOTEUR.Jeu(JSON.parse(JEU.sauver())); delete G.S.eff; for (const q of G.S.pieces) delete q.mq; G.effectifs(); G.conseils(); for (let i = 0; i < 20; i++) G.pas(.1); return G.effectifs().some(e => e.etat === 'mesure'); }), 'une ancienne sauvegarde repart sans erreur');
  dit(!err.length, 'aucune erreur ' + err.join(' ')); await fin(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 500)); process.exit(1); });
