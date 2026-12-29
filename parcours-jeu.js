// Écrans du parcours des patients : diagnostic, états, organisation de l'hôpital, fiche du patient. Branché par flux-jeu.js et jeu.js.
(function (R) {
'use strict';
const { REGLES, ETATS, VOC, LIENS, PRES, GAIN, MAXL } = PARC, { PIECES, MALADIES, JOUR } = D, RES = { 1: ['net', 'ok'], 0: ['douteux', 'rech'], '-1': ['normal', 'x'] };

R.PANPARC = o => {
  const { ico, tuile, nb } = o, S = () => o.G.S, bas = t => PIECES[t].nom.toLowerCase(), pl = (n, a, b) => n + ' ' + (n > 1 ? b || a + 's' : a), liste = l => l.join(', ').replace(/, ([^,]*)$/, ' et $1'), jours = s => { const j = s / JOUR; return j < .95 ? Math.max(1, Math.round(j * 24)) + ' h' : j.toFixed(1).replace('.', ',').replace(',0', '') + (j < 2 ? ' jour' : ' jours'); };
  const pc = (a, b) => b ? Math.round(a / b * 100) : 0;

  // --- Parcours : comment on diagnostique, et ce que cela donne ----------------------------------------
  function parcours() {
    const G = o.G, P = S().pc, c = G.pcStat(), pat = S().pat.filter(p => p.e !== 'part' && p.e !== 'mort'), et = [0, 0, 0]; for (const p of pat) et[G.pcEtat(p)]++; const R0 = REGLES[P.pol];
    const barre = c.n ? `<div class="bar pc-bar">${c.ex.map((v, i) => v ? `<i class="p${i}" style="flex:${v}"></i>` : '').join('')}</div><div class="leg">${['Sans examen', 'Un examen', 'Deux ou plus'].map((t, i) => `<span><i class="p${i}"></i>${t} ${pc(c.ex[i], c.n)} %</span>`).join('')}</div>` : '<p class="mot">Les chiffres arrivent dès les premiers diagnostics.</p>';
    return `<h3>Façon de diagnostiquer</h3><div class="choix fx-choix">${REGLES.map((r, i) => `<button data-a="pol:${i}" aria-pressed="${P.pol === i}">${r.nom}</button>`).join('')}</div><p class="fx-expl">${R0.d}</p>${barre}<p class="mot">Après un examen, un résultat net mène droit au traitement. Un résultat douteux ramène le patient chez le médecin, pour une visite courte.</p>
<h3>État des patients présents</h3><div class="kpi pc-et">${et.map((n, i) => `<div class="e${i}"><b>${n}</b><span>${ETATS[i].toLowerCase()}${n > 1 && i !== 1 ? 's' : ''}</span></div>`).join('')}</div><p class="mot">Un patient dont l’état baisse remonte dans toutes les files. S’il va trop mal, il passe aux urgences ou en réanimation, puis reprend son parcours.</p>
<h3>${c === P.c ? 'Ce mois-ci' : 'Le mois dernier'}</h3><div class="compte"><span>Retours chez le médecin</span><b>${nb(c.ret)}</b>${G.nbPieces('medint') ? `<span>Bilans en médecine interne</span><b>${nb(c.mi)}</b>` : ''}<span>Patients qui se sont aggravés</span><b>${nb(c.agg)}</b><span>dont pendant l’hospitalisation</span><b>${nb(c.cx)}</b>${G.nbPieces('rea') ? `<span>Passages en réanimation</span><b>${nb(c.rea)}</b>` : ''}</div>${interne()}`;
  }
  function interne() { const G = o.G; if (G.nbPieces('medint')) return ''; const ok = G.debloque('medint'); return `<div class="fx-carte"><div class="sm-l">${tuile('medint', PIECES.medint.coul)}<div><b>Médecine interne</b><small>Suit au lit les patients fragiles ou difficiles à diagnostiquer, et regroupe leurs examens. Moins d’allers-retours en consultation.</small></div></div>${ok ? '<button class="gros s" data-a="batmi">Construire</button>' : `<div class="sm-ferme">${ico('cadenas')}Bientôt<small>${D.NIVEAUX[PIECES.medint.niv - 1].nom}</small></div>`}</div>`; }

  // --- Organisation : ce que coûtent les trajets, et quoi rapprocher -------------------------------------------
  function organisation() {
    const G = o.G, note = G.pcNote(), c = G.pcStat(), tous = G.pcTrajets(), evite = x => x.n * Math.max(0, x.moy - 6), l = tous.filter(x => evite(x) > 40 && x.moy > 8.5).sort((x, y) => evite(y) - evite(x)).slice(0, 6), mx = l.length ? Math.max(...l.map(x => x.s)) : 1, sal = S().pieces.filter(r => LIENS[r.t] && G.pcPossibles(r)), sm = r => G.pcVoisins(r).length, a = sal.filter(r => sm(r) < G.pcPossibles(r)).sort((x, y) => (G.pcPossibles(y) - sm(y)) * (y.n + 20) - (G.pcPossibles(x) - sm(x)) * (x.n + 20)).slice(0, 4), cab = S().pieces.filter(r => r.t === 'consult');
    const traj = x => { const d = G.pcDistance(x.a, x.b), pr = d !== null && d <= PRES; return `<button class="pc-tr" data-a="mont:${x.a}:${x.b}"><span><b>${PIECES[x.a].nom} → ${bas(x.b)}</b><small>${pl(x.n, 'trajet')}, ${jours(x.moy)} chacun</small></span><em>${d === null ? '' : pr ? 'Dispersées' : d + ' pas au mieux'}</em><div><i style="width:${x.s / mx * 100}%"></i></div></button>`; };
    return `<div class="kpi"><div><b>${note === null ? '–' : Math.round(note) + ' %'}</b><span>des salles utiles entre elles sont voisines</span></div><div><b>${c.n ? jours(c.ma / Math.max(1, c.n)) : '–'}</b><span>de marche par patient</span></div></div><p class="mot">Deux salles sont voisines quand leurs portes sont à ${PRES} pas ou moins par les couloirs. Chaque type de voisin utile rend la salle ${Math.round(GAIN * 100)} % plus rapide, jusqu’à ${Math.round(GAIN * MAXL * 100)} %. Déplacer une porte peut suffire.</p>`
      + (l.length ? `<h3>Trajets à raccourcir</h3>${l.map(traj).join('')}<p class="mot">« Dispersées » : certaines de ces salles sont proches, d’autres non. Touchez un trajet pour le voir sur le plan.</p>` : `<p class="mot">${tous.length > 5 ? 'Les trajets les plus empruntés sont déjà courts.' : 'Les trajets se mesurent en ce moment, encore quelques jours.'}</p>`)
      + (a.length ? `<h3>À rapprocher en priorité</h3>${a.map(r => `<button class="ligne" data-a="voir:${r.id}">${tuile(r.t, PIECES[r.t].coul)}<div><b>${PIECES[r.t].nom}</b><small>${sm(r) ? 'Près de : ' + liste(G.pcVoisins(r).map(bas)) + '. ' : ''}Gagnerait à être près de : ${LIENS[r.t].filter(t => G.nbPieces(t) && !G.pcVoisins(r).includes(t)).slice(0, 3).map(bas).join(', ')}.</small></div></button>`).join('')}` : note === null ? '' : '<p class="mot">Toutes vos salles ont leurs voisins utiles : belle organisation.</p>')
      + (cab.length > 1 ? `<h3>Cabinets de consultation</h3><p>Un cabinet près des salles d’examen peut recevoir d’abord les retours d’examens. Il reste ouvert aux autres quand il est libre.</p>${cab.map((r, i) => cabinet(r, `Cabinet ${i + 1}`, 1)).join('')}` : '');
  }
  const cabinet = (r, nom, v) => `<div class="fx-salle"><button ${v ? `data-a="voir:${r.id}"` : 'data-a="orga"'}><b>${nom}</b><small>${exams(r)}</small></button><div class="fx-mode" role="group">${VOC.map(([n], i) => `<button data-a="voc:${r.id}:${i}" aria-pressed="${(r.vo || 0) === i}">${n}</button>`).join('')}</div></div>`;
  const exams = r => { const l = o.G.pcVoisins(r).filter(t => PARC.EXAMS.includes(t)); return l.length ? 'Près de : ' + liste(l.map(bas)) : 'Loin des examens'; };

  // --- Fiche d'une salle -----------------------------------------------------------------------------------------
  function salle(r) {
    const G = o.G; if (S().niv < 2 || !LIENS[r.t]) return ''; const v = G.pcVoisins(r), m = LIENS[r.t].filter(t => G.nbPieces(t) && !v.includes(t)), p = G.pcPossibles(r); if (!p) return '';
    return `<h3 class="gr"><span>Voisins utiles</span><span>${v.length ? '+' + Math.round(G.pcBonus(r) * 100) + ' % de rapidité' : 'aucun'}</span></h3><div class="etapes">${v.map(t => `<span class="f">${ico(t)}${PIECES[t].nom}</span>`).join('')}${v.length < MAXL ? m.slice(0, 4).map(t => `<span class="pc-loin">${ico(t)}${PIECES[t].nom}</span>`).join('') : ''}</div>${v.length < p ? `<p class="fx-expl">${m.length ? `Sans couleur, les salles à rapprocher : ${PRES} pas ou moins de porte à porte.` : ''}</p>` : ''}${r.t === 'consult' && G.nbPieces('consult') > 1 ? `<h3>Ce cabinet reçoit</h3>${cabinet(r, VOC[r.vo || 0][0] === 'Tous' ? 'Tous les patients' : VOC[r.vo][0] === 'Premiers' ? 'D’abord les nouveaux' : 'D’abord les résultats')}<p class="fx-expl">${VOC[r.vo || 0][1]}</p>` : ''}`;
  }
  const pose = (t, L, sauf) => { if (S().niv < 2 || !LIENS[t]) return ''; const l = o.G.pcPres(t, L.dehors, sauf); return l.length ? `Voisins utiles : ${liste(l.map(bas))}, +${Math.round(GAIN * 100 * Math.min(MAXL, l.length))} %.` : LIENS[t].some(x => o.G.nbPieces(x)) ? `Aucun voisin utile ici. À placer près de : ${LIENS[t].filter(x => o.G.nbPieces(x)).slice(0, 2).map(bas).join(', ')}.` : ''; };

  // --- Fiche d'un patient --------------------------------------------------------------------------------------------
  const puce = p => { if (!p.v || p.e === 'part' || p.e === 'mort') return ''; const e = o.G.pcEtat(p); return `<span class="pc-puce e${e}">${ETATS[e]}</span>`; };
  function pistes(p) { // ce que l'équipe soupçonne : la vraie maladie et d'autres qui lui ressemblent, de moins en moins nombreuses
    const G = o.G, M = MALADIES[p.m], l = Object.keys(MALADIES).filter(k => k !== p.m && !!MALADIES[k].urg === !!M.urg && MALADIES[k].niv <= S().niv && G.connue(k) && !MALADIES[k].bebe && MALADIES[k].ex.some(t => M.ex.includes(t)) && !MALADIES[k].vieux === !M.vieux), n = Math.max(1, 2 - p.ex.length); if (M.bebe) return M.nom;
    const h = p.ch_ || p.id, r = [p.m]; for (let i = 0; i < n && l.length; i++) r.push(l.splice((h + i * 7) % l.length, 1)[0]); return r.sort((a, b) => (h + a.charCodeAt(0) * 7) % 13 - (h + b.charCodeAt(0) * 7) % 13).map(k => MALADIES[k].nom.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' ou $1').replace(/^./, c => c.toUpperCase());
  }
  function diagnostic(p, su) {
    const M = MALADIES[p.m], ici = o.G.id.get(p.pi), fini = p.e === 'part' || p.e === 'mort', pa = p.pa || [], dx = [...(p.dx || [])], vus = {}; let titre = su || fini ? M.nom : 'Diagnostic en cours';
    const fait = pa.map(t => { const n = vus[t] = (vus[t] || 0) + 1, d = PIECES[t].cat === 'diag' && dx.find(a => a[0] === t); return `<span class="f${d ? ' r' + (d[1] + 1) : ''}">${ico(d ? RES[d[1]][1] : t)}${t === 'consult' && n > 1 ? 'Résultats' : t === 'sau' && n > 1 ? 'Retour aux urgences' : PIECES[t].nom}${d ? ', ' + RES[d[1]][0] : ''}</span>`; });
    const enc = ici && !fini && ici.t !== 'accueil' ? `<span class="c">${ico(ici.t)}${p.wr && ici.t === 'consult' ? 'Résultats' : PIECES[ici.t].nom}</span>` : '', suite = (su || p.et) && !fini ? M.soin.slice(p.et).filter((t, i) => !(i === 0 && ici && ici.t === t)).map(t => `<span>${ico(t)}${PIECES[t].nom}</span>`) : [];
    const mot = su || fini ? M.txt : p.cert > 0 ? `On soupçonne : ${pistes(p).replace(/^./, c => c.toLowerCase())}.${p.wr ? ' Le médecin doit lire les résultats.' : ''}` : 'Pas encore vu par un médecin.';
    return `<h3>${titre}</h3><p>${mot}</p>${p.yo ? `<p class="pc-al">${ico('coeur')}Son état s’est aggravé. Il faut le stabiliser avant de continuer.</p>` : p.frag && p.stab && !fini ? `<p class="pc-al">${ico('coeur')}Stabilisé, mais encore fragile.</p>` : ''}<div class="etapes">${fait.join('')}${enc}${suite.join('')}</div>${su && !fini ? o.LB.inclus(p) : ''}`;
  }

  const F = {
    pol: i => { S().pc.pol = +i; }, batmi: () => o.poser('medint'), voc: (i, v) => o.G.pcVocation(o.G.id.get(+i), +v), orga: () => o.ouvrir('flux', 'org'),
    mont: (a, b) => { const d = o.G.pcDistance(a, b), l = o.G.pcPaire(a, b, d !== null && d <= PRES); if (!l) return false; o.fermer(); o.V.aller((l[0].x + l[1].x + (l[0].w + l[1].w) / 2) / 2, (l[0].z + l[1].z + (l[0].d + l[1].d) / 2) / 2, 30); },
  };
  return { parcours, organisation, salle, pose, puce, diagnostic, F };
};
})(window);
