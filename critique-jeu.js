// Écrans des cas critiques : fiche de prise en charge, bandeau, récit de fin. Branché par jeu.js, qui lui prête ses outils.
window.PANCRIT = o => {
'use strict';
const { PIECES, MALADIES } = D, { CAUSES, GESTES, ESSAIS, STABLE } = CRIT, { ico, tuile, ech, jauge } = o, FINS = { sauve: 'Sauvé', mort: 'Décédé', transfok: 'Sauvé après transfert', transfko: 'Décédé après transfert', transf: 'En cours de transfert' };
const pct = v => Math.round(v * 100) + ' %', cours = () => { const G = o.G, p = G.S.crit.id && G.id.get(G.S.crit.id); return p && p.crit && !p.crit.fin ? p : null; }, bas = t => PIECES[t].nom.toLowerCase();
const barre = s => `<div class="cr-bar${s < 35 ? ' bas' : ''}" role="img" aria-label="Stabilité ${Math.round(s)} sur 100"><i style="width:${Math.max(0, Math.min(100, s))}%"></i><u style="left:${STABLE}%"></u></div>`;
const recit = l => l.length ? `<ol class="cr-rec">${l.map(a => `<li><span class="cr-ic">${ico(a.t)}</span><div><b>${PIECES[a.t].nom}</b><small>${a.k === 'ex' ? (a.r ? 'La cause est trouvée' : 'Rien de concluant') : a.b > a.a + 14 ? 'Net mieux' : a.b > a.a + 3 ? 'Léger mieux' : a.b < a.a ? 'L’état s’est dégradé' : 'Sans effet'}${a.q ? `, ${ech(a.q)}` : ''}</small></div><em>${a.k === 'ex' ? '' : a.a + ' → ' + a.b}</em></li>`).join('')}</ol>` : '';
const signe = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));

function option(p, a) {
  const c = p.crit, vise = p.e === 'file' && c.cible === a.t, avis = !a.pret ? 'Personne ou machine indisponible' : vise ? 'En route' : a.avis === 3 ? 'Très indiqué' : a.avis === 2 ? 'Utile' : a.avis === 1 ? 'Peu d’effet attendu' : '';
  const det = [GESTES[a.t], a.f ? 'déjà tenté, effet réduit' : '', a.pret && a.att > 6 ? `place dans ${Math.round(Math.min(60, a.att))} s` : ''].filter(Boolean).join(', ');
  return `<button class="cr-opt${vise ? ' v' : ''}" data-a="tente:${a.t}" ${a.pret && !vise ? '' : 'disabled'}>${tuile(a.t, PIECES[a.t].coul)}<span><b>${PIECES[a.t].nom}</b><small>${det}</small></span>${avis ? `<em class="a${a.pret ? a.avis : 0}">${avis}</em>` : ''}</button>`;
}
return {
  cours,
  dialogue(A, boite, suite) {
    const G = o.G, p = G.id.get(A.id); if (!p || !p.crit) { G.repondre(1); return; } const C = CAUSES[p.crit.c], rep = (i, f) => () => { G.repondre(i); f && f(p); suite(); };
    boite({ ic: 'coeur', c: 0xc93a2b, t: 'Cas critique', d: `<b>${ech(p.nom)}</b>, ${p.age} ans, ne répond pas aux premiers soins. ${C.signe}`, h: `<div class="cr-boite"><span>Stabilité</span>${barre(p.crit.s)}</div>`, o: [
      { t: 'Diriger la prise en charge', s: 'Vous choisissez le service qui intervient, étape après étape', p: 1, f: rep(0, p => { o.vitesse(1); o.V.aller(p.x, p.z, 20); o.voir(p); }) }, { t: 'Confier ce cas à l’équipe', s: 'Elle décide avec son expérience', f: rep(1) }, { t: 'Toujours laisser l’équipe décider', s: 'Vous pourrez changer d’avis dans Patients, Critiques', f: rep(2) }] });
  },
  fiche(p, visage, suiv) {
    const G = o.G, c = p.crit, C = CAUSES[c.c], ici = G.id.get(p.pi), act = !c.fin, choix = act && (p.e === 'crit' || p.e === 'file'), l = choix ? G.critOptions(p) : [], ex = l.filter(a => a.k === 'ex'), so = l.filter(a => a.k === 'soin').sort((a, b) => b.avis - a.avis), T = choix ? G.critChances(p) : null;
    const etat = c.fin ? FINS[c.fin] : p.e === 'crit' ? (c.auto ? 'L’équipe se concerte' : 'À vous de décider') : p.e === 'file' ? 'Vers : ' + (ici ? bas(ici.t) : '') : 'En cours : ' + (ici ? bas(ici.t) : '');
    return { t: ech(p.nom), c: `<div class="ligne" style="border:0;padding-top:0">${visage(p)}<div><b>${etat}</b><small>${p.age} ans, ${c.connu || p.cert >= MOTEUR.SEUIL ? MALADIES[p.m].nom.toLowerCase() : 'cas critique'}</small></div></div>
      <div class="cr-etat"><span><b>Stabilité</b><b>${Math.round(c.s)} / ${STABLE}</b></span>${barre(c.s)}<p>${c.connu ? `<b>${C.nom}.</b> ` : '<b>Aggravation inexpliquée.</b> '}${C.signe}</p></div>
      ${act ? `<div class="choix"><button data-a="qui:0" aria-pressed="${!c.auto}">Je décide</button><button data-a="qui:1" aria-pressed="${!!c.auto}">L’équipe décide</button></div>` : ''}
      ${!choix && act ? '<p>La suite se décidera après ce soin.</p>' : ''}
      ${so.length ? `<h3>Stabiliser</h3>${so.map(a => option(p, a)).join('')}` : ''}${ex.length ? `<h3>Comprendre l’aggravation</h3><p>Une fois la cause connue, tous les soins sont plus efficaces.</p>${ex.map(a => option(p, a)).join('')}` : ''}
      ${T ? `<h3>Transférer</h3><button class="cr-opt" data-a="transf">${tuile(T.v && T.v.t === 'hel' ? 'helico' : 'ambulance', 0x2f7fb5)}<span><b>Vers un hôpital mieux équipé</b><small>${T.v ? 'Par votre ' + (T.v.t === 'hel' ? 'hélicoptère' : 'ambulance') : 'Par le SAMU régional'}, ${pct(T.ch)} de chances. Un patient plus stable voyage mieux.</small></span>${o.vue.sur === 'tr' ? '<em class="a3">Confirmer</em>' : ''}</button>` : ''}
      ${c.l.length ? `<h3>Ce qui a été tenté</h3>${recit(c.l)}` : ''}<div class="duo"><button class="gros s" data-a="suivre">${ico('oeil')}${suiv ? 'Ne plus suivre' : 'Suivre'}</button></div>`,
      f: { tente: t => { c.auto = false; return G.critTenter(p, t); }, qui: v => { c.auto = v === '1'; }, transf: () => { if (o.vue.sur !== 'tr') { o.vue.sur = 'tr'; return; } o.vue.sur = null; return G.critTransferer(p); }, suivre: () => { o.V.suivi = suiv ? 0 : p.id; } } };
  },
  bandeau() { const p = cours(); if (!p) return ''; const c = p.crit, G = o.G, r = G.id.get(p.pi), av = p.e === 'crit' && !c.auto; return `<span><b>${ech(p.nom)}</b><b>${Math.round(c.s)}</b></span>${barre(c.s)}<span>${av ? 'À vous de décider' : p.e === 'crit' ? 'L’équipe se concerte' : r ? PIECES[r.t].nom : ''}</span>`; },
  attend() { const p = cours(); return !!p && p.e === 'crit' && !p.crit.auto; },
  fin(x, fin, dr, boite) {
    const G = o.G, h = G.S.crit.hist.find(a => a.id === x.id) || { nom: x.nom, l: [], c: 'resp', auto: 1 }, n = new Set(h.l.map(a => a.t)).size, ok = fin === 'sauve' || fin === 'transfok', d = signe(dr), rep = d === '0' ? 'La réputation ne bouge pas.' : `Réputation\u00a0: <b>${d}</b>.`;
    o.SON.jouer(ok ? 'niveau' : 'mal'); if (h.auto) return o.alerte({ type: ok ? 'bon' : 'mal', txt: `${h.nom} : ${FINS[fin].toLowerCase()}`, ...(x.x !== undefined ? { x: x.x, z: x.z } : {}) });
    boite({ ic: 'coeur', c: ok ? 0x1f8f5f : 0x55727a, t: { sauve: 'Hors de danger', mort: 'Malgré tous les efforts', transfok: 'Transfert réussi', transfko: 'Le transfert n’a pas suffi' }[fin], d: { sauve: `L’état de ${ech(h.nom)} est stable. ${n > 1 ? `${n} services se sont relayés.` : ''} L’équipe gagne en expérience et en moral. ${rep}`, mort: `${ech(h.nom)} n’a pas survécu : ${CAUSES[h.c].nom.toLowerCase()}. ${n > 2 ? 'Tout a été tenté, et la famille le sait. ' : ''}${rep}`, transfok: `${ech(h.nom)} est hors de danger dans un hôpital mieux équipé. ${rep}`, transfko: `L’état de ${ech(h.nom)} était trop fragile pour le trajet. ${rep}` }[fin], h: recit(h.l), o: [{ t: 'Reprendre', p: 1 }] });
  },
  stats() {
    const S = o.G.S, c = S.st.crit, H = S.crit.hist, a = o.vue.x;
    return { c: `<p>De temps en temps, un patient grave ne se stabilise pas. Urgences, bloc, réanimation, hospitalisation : plusieurs services se relaient alors pour le sauver.</p><h3>Qui dirige ces cas ?</h3><div class="choix"><button data-a="tjs:0" aria-pressed="${!S.crit.auto}">On me demande</button><button data-a="tjs:1" aria-pressed="${!!S.crit.auto}">Toujours l’équipe</button></div>${c.n ? `<div class="kpi" style="margin-top:12px"><div><b>${c.ok}</b><span>stabilisés ici</span></div><div><b>${c.tr}</b><span>sauvés par transfert</span></div><div><b>${c.mo}</b><span>décès</span></div><div><b>${pct((c.ok + c.tr) / Math.max(1, c.ok + c.tr + c.mo))}</b><span>de réussite</span></div></div>` : ''}${H.length ? '<h3>Derniers cas</h3>' + H.map((h, i) => `<div class="poste${a === i ? ' o' : ''}"><button data-a="cas:${i}"><span>${ech(h.nom)}, ${h.age} ans</span><b class="${/ok|sauve/.test(h.fin) ? 'sm-ok' : ''}">${FINS[h.fin]}</b><small>${CAUSES[h.c].nom}, ${h.l.length} étape${h.l.length > 1 ? 's' : ''}</small></button>${a === i ? recit(h.l) : ''}</div>`).join('') : S.niv < 2 ? '<p>Votre établissement est encore trop petit pour en recevoir.</p>' : '<p>Aucun cas pour l’instant.</p>'}`, f: { tjs: v => { S.crit.auto = v === '1'; const p = cours(); if (p && v === '1') p.crit.auto = true; }, cas: i => { o.vue.x = a === +i ? null : +i; } } };
  },
};
};
