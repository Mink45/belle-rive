// Écrans de la carrière : liste des postes, présentation d'un hôpital, objectifs de mission, bilan. Branché par jeu.js.
window.PANCAR = o => {
'use strict';
const { SCENARIOS, PAR } = CARRIERE, { MODES } = D, { LS, ico, tuile, ech, nb, $ } = o, SONT = k => 'k' + (SCENARIOS.findIndex(s => s.id === k) + 1);
const lire = () => { try { return JSON.parse(LS.lire('carriere')) || {}; } catch (e) { return {}; } }, noter = (k, et) => { const p = lire(); if ((p[k] || 0) < et) { p[k] = et; LS.ecrire('carriere', JSON.stringify(p)); } };
const finis = p => SCENARIOS.filter(s => p[s.id]).length, ouvert = (i, p) => !!p[SCENARIOS[i].id] || i < finis(p) + 2;
const etoiles = n => `<span class="ca-et" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'o' : ''}">${ico('etoile')}</i>`).join('')}</span>`;
const enCours = k => { try { const i = JSON.parse(LS.lire('info' + SONT(k))); return i && LS.lire('partie' + SONT(k)) ? i : null; } catch (e) { return null; } };
const mois = m => { m = Math.max(0, Math.round(m * 10) / 10); return String(m).replace('.', ',') + ' mois'; };
let mode = 'normal', sur = 0;

function liste() {
  const p = lire(), v = $('voile'); v.hidden = false; v.className = '';
  v.innerHTML = `<div class="boite large" role="dialog"><div class="haut">${tuile('buts', 0xd39a1e)}<h2>Carrière</h2></div><p>Huit établissements vous attendent, du cabinet de village au grand CHU. Chacun a ses objectifs, et vous pouvez continuer à le diriger une fois la mission accomplie.</p><div class="ca-l">${SCENARIOS.map((s, i) => { const ok = ouvert(i, p), q = ok && enCours(s.id); return `<button class="ca-m${ok ? '' : ' non'}" data-k="${s.id}" ${ok ? '' : 'disabled'}>${tuile(ok ? s.ic : 'cadenas', ok ? s.coul : 0x8ea3a6)}<span><b>${s.titre}</b><small>${ok ? `${s.nom}${q ? `. En cours, ${q.date}` : ''}` : i === finis(p) + 2 ? 'S’ouvre après une mission de plus' : `S’ouvre après ${i - 1} missions`}</small></span>${p[s.id] ? etoiles(p[s.id]) : ''}</button>`; }).join('')}</div><button class="gros s" data-ret>Retour</button></div>`;
  v.scrollTop = 0; v.onclick = e => { const b = e.target.closest('[data-k]'); if (e.target.closest('[data-ret]')) { o.SON.jouer('tap'); o.accueil(); } else if (b && !b.disabled) { o.SON.jouer('tap'); sur = 0; presenter(b.dataset.k); } };
}
function presenter(k) {
  const s = PAR[k], v = $('voile'), q = enCours(k), p = lire(); v.hidden = false; v.className = '';
  const dess = () => { v.innerHTML = `<div class="boite large" role="dialog"><div class="haut">${tuile(s.ic, s.coul)}<div><h2>${s.titre}</h2><small class="ca-lieu">${s.nom}, ${s.lieu.toLowerCase()}</small></div></div>${p[k] ? etoiles(p[k]) : ''}<p>${s.d}</p><div class="ca-duo"><div><h3>À votre arrivée</h3><ul>${s.sit.map(t => `<li>${t}</li>`).join('')}</ul></div><div><h3>Vos objectifs</h3><ul class="ca-b">${s.but.map(b => `<li>${b.t}</li>`).join('')}</ul></div></div><p class="ca-tps">Trois étoiles en moins de ${s.mois[0]} mois de jeu, deux en moins de ${s.mois[1]}. Au-delà, la mission reste valable : prenez votre temps.</p>
    ${q ? `<button class="opt p" data-rep><b>Reprendre</b><small>${ech(q.niv)}, ${q.date}</small></button><button class="gros ${sur ? 'd' : 's'}" data-go>${sur ? 'Confirmer : la partie en cours sera effacée' : 'Recommencer depuis le début'}</button>` : ''}${!q || sur ? `<div class="choix" role="group" aria-label="Difficulté">${Object.entries(MODES).map(([m, x]) => `<button data-m="${m}" aria-pressed="${m === mode}">${x.nom}</button>`).join('')}</div>` : ''}${q ? '' : '<button class="gros" data-go>Prendre la direction</button>'}<button class="gros s" data-ret>Retour</button></div>`; };
  dess(); v.scrollTop = 0; v.onclick = e => { const m = e.target.closest('[data-m]'), t = x => e.target.closest(x); if (m) { mode = m.dataset.m; dess(); } else if (t('[data-ret]')) liste(); else if (t('[data-rep]')) o.charger(SONT(k)); else if (t('[data-go]')) { if (q && !sur) { sur = 1; dess(); } else commencer(k); } else return; o.SON.jouer('tap'); };
}
function commencer(k) { const G = CARRIERE.ouvrir(k, mode); o.demarrer(G.S, SONT(k)); if (!G.S.tuto) o.ouvrir('buts'); }

return {
  liste, presenter,
  resume() { const n = finis(lire()); return n ? `${n} mission${n > 1 ? 's' : ''} accomplie${n > 1 ? 's' : ''} sur ${SCENARIOS.length}` : 'Prenez la direction d’hôpitaux existants'; },
  parties() { return SCENARIOS.map(s => { const i = enCours(s.id); return i ? { n: SONT(s.id), ...i } : null; }).filter(Boolean); },
  reprise(S) { if (S.scen && S.scen.fini) noter(S.scen.id, S.scen.et || 1); },
  section() {
    const G = o.G, C = G.scen(); if (!C) return ''; const q = G.S.scen, m = G.scenMois(), et = G.scenEtoiles(), lim = C.mois[3 - et];
    return `<h3>${C.titre}</h3>${q.fini ? `<div class="ca-fin">${etoiles(q.et)}<p>Mission accomplie en ${mois(m)}. L’hôpital est à vous : continuez aussi longtemps que vous voulez.</p></div>` : `<p>En poste depuis ${mois(m)}. ${et > 1 ? `Encore ${mois(lim - m)} pour ${et === 3 ? 'trois' : 'deux'} étoiles.` : 'Plus de limite de temps.'}</p>`}` + G.scenButs().map((b, i) => `<button class="but ${b.f ? 'f' : ''}" data-a="mis:${i}"><span>${b.f ? ico('ok') : ''}</span><div>${b.b.t}</div><em>${b.f ? 'Atteint' : b.txt || (b.u ? nb(b.a) + b.u : nb(b.a) + '/' + nb(b.t))}</em></button>`).join('') + '<h3>Certification</h3>';
  },
  aller(i) { const b = o.G.scen().but[i]; if (b.go && !o.G.S.scen.fait[i]) o.poser(b.go); },
  badge() { const q = o.G.S.scen; return q && !q.fini ? q.fait.filter(Boolean).length + '/' + o.G.scen().but.length : ''; },
  fin(C, et, m, boite) {
    noter(C.id, et); o.sauver(); const p = lire(), i = SCENARIOS.indexOf(C), s = SCENARIOS.find((s, j) => j > i && !p[s.id] && ouvert(j, p)) || SCENARIOS.find((s, j) => !p[s.id] && ouvert(j, p));
    boite({ ic: 'buts', c: 0xd39a1e, t: 'Mission accomplie', d: `${C.nom} : tous les objectifs sont atteints en ${mois(m)}. ${finis(p) === SCENARIOS.length ? 'Vous avez réussi toute la carrière.' : 'Vous pouvez rester aux commandes aussi longtemps que vous voulez.'}`, h: etoiles(et), o: [{ t: 'Continuer à diriger cet hôpital', p: 1 }, ...(s ? [{ t: 'Poste suivant : ' + s.titre.toLowerCase(), s: s.nom + '. Cette partie reste sauvegardée', f: () => { o.accueil(); presenter(s.id); } }] : []), { t: 'Voir la carrière', f: () => { o.accueil(); liste(); } }] });
  },
};
};
