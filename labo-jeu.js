// Écrans du laboratoire : études, programmes d'excellence, publications, virus à étudier. Branché par jeu.js, dans le panneau Recherche.
(function (R) {
'use strict';
const { GRADES, SUJETS, ISSUES, PROG, PALP, PUBP, RENOM, VIRUS, VITEV } = LABO, { SERVICES, VAGUES } = FLUX, { MALADIES, JOUR, MOIS } = D;

R.PANLAB = o => {
  const { ico, tuile, eu, nb, alerte } = o, S = () => o.G.S, L = () => o.G.S.lab, pl = (n, a, b) => n + ' ' + (n > 1 ? b || a + 's' : a), bas = s => s[0].toLowerCase() + s.slice(1), G_ = () => o.G;
  const debit = () => o.G.nbPieces('rech') ? o.G.potentielRech() * o.G.presenceRech() : 0, temps = p => { const d = debit(); return d ? 'environ ' + pl(Math.max(1, Math.round(p / d / JOUR)), 'jour') : 'en attente d’un chercheur'; };
  const barre = v => `<div class="sm-t"><i style="width:${Math.max(0, Math.min(100, v)).toFixed(1)}%"></i></div>`, grade = g => `<span class="lb-g g${g}">${GRADES[g].nom}</span>`;
  const X = { v: n => `soins et files ${n} % plus rapides`, q: n => `${n} % de guérisons en plus`, net: n => `examens plus nets, +${n} %`, tf: n => `tarifs +${n} %`, sa: n => `${n} points de santé rendus en plus` }, V = { sa: 1 };
  const effet = (k, n) => Object.entries(PROG[k].ef).map(([x, v]) => X[x]((v * n * (V[x] || 100)).toFixed(1).replace('.', ',').replace(',0', ''))).join(', ').replace(/^./, c => c.toUpperCase());
  const onglets = [['lab', 'Laboratoire'], ['etu', 'Études'], ['pro', 'Programmes'], ['pub', 'Publications']];

  // --- En tête de tous les onglets : le travail en cours, le virus, le mode automatique -----------------------
  function cours() {
    const c = o.G.lbCours(); if (!c) return ''; const m = { r: 'Recherche en cours', e: 'Étude en cours', p: 'Programme en cours', v: 'Urgent, étude du virus' }[c.type], d = debit();
    return `<div class="rech c"><small>${m}</small><b>${c.nom}</b><small>${c.d}</small><div class="bar"><i style="width:${c.av / c.c * 100}%"></i></div><div class="rv"><span>${nb(Math.floor(c.av))} points sur ${nb(c.c)}</span><b>${d ? 'Encore ' + Math.max(1, Math.round((c.c - c.av) / d / JOUR)) + ' j' : 'En attente d’un chercheur'}</b></div></div>`;
  }
  function virus() {
    const G = o.G, v = G.lbVirus(), t = S().t, z = L().vir; if (z && t < z.fin) return `<div class="lb-vir ok">${ico('ok')}<div><b>Traitement trouvé : ${VAGUES[z.k].nom.toLowerCase()}</b><small>Ces patients sont soignés ${Math.round((VITEV - 1) * 100)} % plus vite et s’aggravent deux fois moins, encore ${pl(Math.max(1, Math.round((z.fin - t) / JOUR)), 'jour')}.</small></div></div>`;
    if (!v || S().rech.cours === 'v:' + v.k || !G.nbPieces('rech')) return ''; const q = VIRUS[v.k], a = S().rech.av['v:' + v.k] || 0, d = debit(), jt = d ? (q.c - a) / d / JOUR : 99, jr = (v.fin - t) / JOUR;
    return `<div class="fx-carte lb-u"><div class="sm-l">${tuile('labo', 0xa32a1c)}<div><b>${q.nom}</b><small>${VAGUES[v.k].nom}${t < v.deb ? ` dans ${pl(Math.max(1, Math.ceil((v.deb - t) / JOUR)), 'jour')}` : ' en cours'}. Un traitement écourte l’épidémie de moitié et accélère les soins.</small></div></div><small>${nb(q.c - a)} points, ${temps(q.c - a)}. L’épidémie dure encore ${pl(Math.max(1, Math.round(jr)), 'jour')}${jt > jr ? '. Le travail fait servira à la prochaine.' : '.'}</small><button class="gros" data-a="lb:v:${v.k}" ${d ? '' : 'disabled'}>Étudier le virus</button>${S().rech.cours ? '<small>Le travail en cours reprendra ensuite, là où il en était.</small>' : ''}</div>`;
  }
  const auto = () => `<div class="ligne lb-auto"><div><b>Mode automatique</b><small>Enchaîne virus, recherches, études et programmes.</small></div><div class="fx-mode" role="group"><button data-a="lbauto:0" aria-pressed="${!L().auto}">Non</button><button data-a="lbauto:1" aria-pressed="${!!L().auto}">Oui</button></div></div>`;

  // --- Études ------------------------------------------------------------------------------------
  function etudes() {
    const G = o.G, e = L().et, intro = '<p class="mot">Une étude avance avec le travail des chercheurs et avec les patients de cette maladie que vous guérissez. Même modeste, son résultat rapporte toujours.</p>';
    if (e) { const f = G.lbFlux(e.m), run = S().rech.cours === 'e', fini = e.av >= e.c;
      return `<h3>Étude en cours</h3><div class="fx-carte"><div class="sm-l">${tuile('rech', 0x5b55b5)}<div><b>${G.lbTitre(e)}</b><small>${grade(e.g)}</small></div></div><div class="rv"><span>Travail du laboratoire</span><b>${fini ? 'Terminé' : `${nb(Math.floor(e.av))} sur ${nb(e.c)}`}</b></div>${barre(e.av / e.c * 100)}<div class="rv"><span>Patients guéris</span><b>${e.pa} sur ${e.n}</b></div>${barre(e.pa / e.n * 100)}<small>${e.pa < e.n ? `Vous en guérissez environ ${pl(Math.max(1, Math.round(f)), 'par mois', 'par mois')}. ` : ''}${fini ? 'Le laboratoire peut faire autre chose en attendant.' : run ? 'Financement de ' + eu(e.pr) + ' à la fin, plus ou moins selon le résultat.' : 'En pause : le laboratoire fait autre chose.'}</small>${fini || run ? '' : '<button class="gros" data-a="lb:e">Reprendre l’étude</button>'}<button class="gros s" data-a="${o.vue.sur ? 'lbstop' : 'sup'}">${o.vue.sur ? 'Confirmer l’arrêt' : 'Arrêter l’étude'}</button></div>${intro}`; }
    return `<h3>Choisir une étude</h3>${L().pr.map((e, i) => { const f = G.lbFlux(e.m), pub = e.g; return `<div class="fx-carte"><div class="sm-l">${tuile(MALADIES[e.m].soin[0] || 'sau', 0x5b55b5)}<div><b>${G.lbTitre(e)}</b><small>${grade(e.g)}</small></div></div><div class="compte lb-c"><span>Travail du laboratoire</span><b>${nb(e.c)} points</b><span>Patients à guérir</span><b>${e.n}, environ ${pl(Math.max(1, Math.round(e.n / f * 30)), 'jour')}</b><span>Financement</span><b>${eu(e.pr)}</b><span>Publications</span><b>${pub === 1 ? '1 ou 2' : `${pub - 1} à ${pub + 1}`}</b></div><button class="gros" data-a="lbet:${i}">Lancer, ${temps(e.c)}</button></div>`; }).join('') || '<p>Aucune étude possible pour l’instant : ouvrez davantage de services pour soigner plus de maladies.</p>'}${intro}<p class="mot">Les propositions changent chaque mois. La renommée du laboratoire ouvre des études plus prestigieuses.</p>`;
  }

  // --- Programmes d'excellence ------------------------------------------------------------------------
  function programmes() {
    const G = o.G, act = G.svActifs(), autres = Object.keys(PROG).filter(k => !act.includes(k)), pips = n => `<span class="lb-p" aria-label="Palier ${n} sur 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'o' : ''}"></i>`).join('')}</span>`;
    return `<p class="mot">Des progrès définitifs pour chaque service, en cinq paliers. Le service doit avoir gagné assez d’étoiles, et le laboratoire assez de publications.</p>${act.map(k => { const n = L().pal[k] || 0, Q = SERVICES[k], m = G.lbManque(k), run = S().rech.cours === 'p:' + k, a = S().rech.av['p:' + k] || 0;
      return `<div class="fx-carte"><div class="sm-l">${tuile(Q.ic, Q.coul)}<div><b>${PROG[k].nom}</b><small>${Q.nom}</small>${pips(n)}</div></div>${n ? `<small class="sm-ok">Acquis : ${bas(effet(k, n))}.</small>` : ''}${n < 5 ? `<small>Palier ${n + 1} : ${bas(effet(k, n + 1))}.</small>${run ? `<div class="rv"><span>En cours</span><b>${nb(Math.floor(a))} sur ${nb(PALP[n])}</b></div>${barre(a / PALP[n] * 100)}` : m.length ? `<div class="sm-ferme">${ico('cadenas')}Il faut<small>${m.join(' et ')}</small></div>` : `<button class="gros s" data-a="lb:p:${k}">${a ? 'Reprendre' : 'Lancer'}, ${nb(PALP[n] - a)} points, ${temps(PALP[n] - a)}</button>`}` : ''}</div>`; }).join('')}${autres.length ? `<h3>Services à ouvrir</h3>${autres.map(k => `<div class="ligne fx-non">${tuile(SERVICES[k].ic, 0x9fb1b4)}<div><b>${PROG[k].nom}</b><small>${SERVICES[k].nom}</small></div></div>`).join('')}` : ''}`;
  }

  // --- Publications et renommée ----------------------------------------------------------------------------
  function publications() {
    const G = o.G, n = L().pub, r = G.lbRenom(), s = RENOM[r + 1], h = L().h, gain = ['', 'études nationales et meilleurs candidats', 'candidats plus expérimentés', 'études internationales', 'les meilleurs candidats du pays'];
    return `<div class="kpi"><div><b>${nb(n)}</b><span>${n > 1 ? 'publications' : 'publication'}</span></div><div><b>${nb(L().fin)}</b><span>${L().fin > 1 ? 'études terminées' : 'étude terminée'}</span></div></div><h3>Renommée</h3><div class="fx-carte"><b>${RENOM[r][1]}</b>${s ? `${barre((n - RENOM[r][0]) / (s[0] - RENOM[r][0]) * 100)}<small>Encore ${pl(s[0] - n, 'publication')} pour devenir « ${s[1]} » : ${gain[r + 1]}.</small>` : '<small>Votre laboratoire est connu dans le monde entier.</small>'}${r ? `<small class="sm-ok">Financements +${r * 6} %, candidats plus compétents.</small>` : ''}</div><p class="mot">Les études et les traitements trouvés pendant une épidémie donnent des publications.</p>${h.length ? '<h3>Dernières études</h3>' + h.map(e => `<div class="ligne"><div><b>${G.lbTitre(e)}</b><small>${grade(e.g)} ${ISSUES[e.r].nom}, an ${Math.floor((e.d / MOIS + 3) / 12) + 1}</small></div><b>+${e.pub}</b></div>`).join('') : ''}`;
  }

  const F = {
    lb: (...a) => o.G.lbLancer(a.join(':')), lbet: i => o.G.lbEtude(+i), lbauto: v => { L().auto = +v; o.G._tl = 0; }, sup: () => { o.vue.sur = 1; }, lbstop: () => o.G.lbArreter(),
  };
  const note = k => { const n = L().pal[k] || 0; return n ? `<small class="sm-ok">${PROG[k].nom} : palier ${n} sur 5</small>` : ''; }; // sur la carte du service, dans Objectifs
  const inclus = p => o.G.lbInclus(p) ? `<p class="lb-in">${ico('rech')}Participe à l’étude « ${bas(SUJETS[L().et.t].nom)} ».</p>` : '';

  function brancher(G, boite) {
    const suite = { t: 'Choisir la suite', p: 1, f: () => o.ouvrir('rech', 'etu') };
    G.on('etude', (e, r, b) => { o.SON.jouer(r ? 'niveau' : 'bon'); const pub = pl(b.pub, 'publication'); if (G.S.lab.auto && !b.ren) return alerte({ type: 'bon', txt: `Étude terminée : ${G.lbTitre(e)}. ${eu(b.prime)}, ${pub}` });
      boite({ ic: 'rech', c: [0x55727a, 0x5b55b5, 0xd39a1e][r], t: ISSUES[r].nom, d: `${G.lbTitre(e)}. ${['La piste est moins prometteuse qu’espéré, mais elle fera gagner du temps aux autres équipes.', 'Les conclusions sont claires et confirment le travail de l’équipe.', 'Une avancée saluée par toute la profession.'][r]} Vous recevez <b>${eu(b.prime)}</b> et ${pub}.${b.ren ? ` Votre laboratoire devient « <b>${RENOM[b.ren][1]}</b> ».` : ''}`, o: [suite, { t: 'Plus tard' }] }); });
    G.on('etudeatt', e => alerte({ type: 'bon', txt: `Étude : le laboratoire a fini sa part, encore ${pl(e.n - e.pa, 'patient')} à guérir` }));
    G.on('palier', (k, n) => { o.SON.jouer('niveau'); if (G.S.lab.auto) return alerte({ type: 'bon', txt: `${PROG[k].nom} : palier ${n} atteint` }); boite({ ic: SERVICES[k].ic, c: SERVICES[k].coul, t: `${PROG[k].nom}, palier ${n}`, d: `${SERVICES[k].nom} : ${bas(effet(k, n))}. Ce progrès est définitif.`, o: [{ t: 'Choisir la suite', p: 1, f: () => o.ouvrir('rech', 'pro') }, { t: 'Plus tard' }] }); });
    G.on('virus', (k, V, j, pr) => { o.SON.jouer('niveau'); const d = `${j ? `L’épidémie sera plus courte de ${pl(j, 'jour')}. ` : ''}Les patients concernés sont soignés ${Math.round((VITEV - 1) * 100)} % plus vite et s’aggravent deux fois moins. Moins de malades viendront aussi à l’hôpital. L’agence régionale verse ${eu(pr)}.`; if (!V.ex) return alerte({ type: 'bon', txt: `Traitement trouvé : ${V.nom.toLowerCase()}${j ? `, ${pl(j, 'jour')} de moins` : ''}, ${eu(pr)} reçus` }); boite({ ic: 'labo', c: 0x1f8f5f, t: 'Traitement trouvé', d: `Votre laboratoire a percé le secret du virus. ${d}`, o: [{ t: 'Continuer', p: 1 }] }); });
  }
  return { onglets, cours, virus, auto, etudes, programmes, publications, F, note, inclus, brancher };
};
})(window);
