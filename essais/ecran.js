// Le jeu lancé depuis l'icône remplit tout l'écran, même quand iOS annonce une page trop courte : node essais/ecran.js [dossier]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), dos = process.argv[2];
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2', png: 'image/png' };
(async () => {
  const s = http.createServer((q, r) => fs.readFile(path.join(R, decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[q.url.split('?')[0].split('.').pop()] || (q.url === '/' ? 'text/html' : 'application/octet-stream') }); r.end(d); })).listen(0); await new Promise(o => s.on('listening', o));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let ko = 0; const dit = (ok, t) => { console.log(ok ? 'ok ' : 'KO ', t); if (!ok) ko++; };
  const essai = async (nom, ecran, page, attendu, suite, icone = true) => {
    const c = await b.newContext({ viewport: { width: page[0], height: page[1] }, screen: { width: ecran[0], height: ecran[1] }, hasTouch: true }), p = await c.newPage(); await p.addInitScript(([a, b]) => { Object.defineProperty(screen, 'width', { get: () => a }); Object.defineProperty(screen, 'height', { get: () => b }); }, ecran); const cdp = await c.newCDPSession(p), encoche = t => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: t, bottom: t ? 34 : 20 } }).catch(() => {}); await encoche(ecran[1] - page[1]); if (icone) await p.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true })); await p.goto(`http://localhost:${s.address().port}/`); await p.waitForTimeout(900);
    const mes = () => p.evaluate(() => { const r = q => Math.round(document.querySelector(q).getBoundingClientRect().bottom); return { corps: r('body'), vue: r('#vue'), voile: r('#voile'), dessin: VUE().lh }; }), voir = async (n, h) => { const m = await mes(); dit(Object.values(m).every(v => v === h), `${nom}${n} : ${JSON.stringify(m)}, attendu ${h}`); };
    await voir('', attendu); if (suite) for (const [n, w, h, at] of suite) { await encoche(w > h ? 0 : ecran[1] - page[1]); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(1300); await voir(n, at); }
    if (dos && nom === 'grand iPhone') { await p.setViewportSize({ width: 440, height: 956 }); await p.waitForTimeout(900); await p.screenshot({ path: dos + '/ecran.png' }); } await c.close();
  };
  await Promise.all([
    essai('grand iPhone', [440, 956], [440, 894], 956, [[', iOS annonce la bonne hauteur', 440, 956, 956], [', puis de nouveau la mauvaise', 440, 894, 956], [', couché', 956, 381, 440], [', redressé', 440, 894, 956]]),
    essai('iPad', [1024, 1366], [1024, 1334], 1366, [[', couché', 1366, 992, 1024], [', en fenêtre', 700, 900, 900]]),
    essai('Safari, sans icône', [440, 956], [440, 780], 780, null, false) ]);
  await b.close(); s.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
