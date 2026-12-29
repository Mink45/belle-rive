// Performances d'une pièce, sur sa fiche : ce qu'elle vaut, ce qu'elle a gagné depuis le niveau 1, ce qu'apporterait le niveau suivant. Branché par jeu.js.
(function (R) {
'use strict';
const { PIECES, PNIV, EQUIP } = D, { NIV3 } = FLUX;

R.PANSALLE = o => {
  const { ico, tuile, eu, nb, court } = o, v1 = x => x.toFixed(1).replace('.', ',').replace(',0', ''), pc = x => Math.round(x * 100) + '\u00a0%', plus = x => (x >= 0 ? '+' : '−') + pc(Math.abs(x)), pl = (n, m) => nb(n) + ' ' + m + (n > 1 ? 's' : '');
  const QUAL = { exam: 'Examens concluants', diag: 'Diagnostic immédiat', soin: 'Soins réussis' }, unite = p => p.t === 'accueil' ? 'patients par jour' : 'actes par jour';
  // une ligne par mesure : [nom, valeur, écart, valeur chiffrée, unité courte]
  const mesures = (p, a) => [['Cadence', a.act, v1(a.act) + ' ' + unite(p), (x, y) => plus(x / y - 1), v1], ...(a.k ? [[QUAL[a.k], a.q, pc(a.q), (x, y) => { const e = Math.round(x * 100) - Math.round(y * 100); return e > 0 ? `+${e} point${e > 1 ? 's' : ''}` : ''; }, pc]] : []), ...(a.rec ? [['Recette par acte', a.rec, eu(Math.round(a.rec)), (x, y) => plus(x / y - 1), x => eu(Math.round(x))]] : [])];
  const passage = (p, av, ap) => { // avant et après, ligne à ligne
    const A = mesures(p, av), B = mesures(p, ap), l = B.map((b, i) => [b[0], A[i][4](A[i][1]), b[4](b[1]), b[3](b[1], A[i][1])]).filter(b => b[1] !== b[2]);
    if (av.us) l.push(['Usure par acte', '', '', plus(ap.us / av.us - 1)]); if (ap.cf > av.cf) l.push(['Satisfaction des patients', '', '', '+' + (ap.cf - av.cf)]);
    return `<div class="ps-t">${l.map(([n, a, b, e]) => `<div><span>${n}</span>${a ? `<b>${a} <i>→</i> ${b}</b>` : '<b></b>'}<em>${e}</em></div>`).join('')}</div>`;
  };
  const nouveaux = (p, n) => Object.entries(EQUIP[p.t] || {}).flatMap(([k, l]) => l[3].map((m, i) => ({ k, i, nom: m[0], n: m[2], e: o.G.etoilesEquip(p.t, k, i) })).filter(m => m.n === n));
  const liste = l => l.map(m => m.nom.replace(/^./, c => c.toLowerCase())).join(', ');

  function etat(p) { // ce que vaut la pièce aujourd'hui
    const G = o.G, a = G.perf(p), b = G.perf(p, { niv: 1, equ: null }), m = G.perf(p, { niv: 3, equ: G.equipMax(p.t) }), M = mesures(p, m), B = mesures(p, b), v = PNIV[p.niv].v, e = G.bon(p, 'v'), org = G.pcBonus(p), h = p.hm || [], x = h[h.length - 1], y = h[h.length - 2];
    const barre = (d, g) => `<div class="ps-b"><i style="width:${d.toFixed(1)}%"></i><i class="g" style="width:${g.toFixed(1)}%"></i></div>`;
    const l = mesures(p, a).map((r, i) => { const mx = Math.max(M[i][1], r[1]), d = B[i][1] / mx * 100, g = Math.max(0, r[1] - B[i][1]) / mx * 100; return `<div class="ps-l"><div><span>${r[0]}</span><b>${r[2]}</b>${g > .4 && r[3](r[1], B[i][1]) ? `<em>${r[3](r[1], B[i][1])}</em>` : ''}</div>${barre(d, g)}</div>`; });
    if (a.us) l.push(`<div class="ps-l"><div><span>Résistance à l’usure</span><b>${a.us < .995 ? `${pc(1 - a.us)} d’usure en moins` : 'Usure normale'}</b></div>${barre(0, (1 - a.us) / (1 - Math.min(a.us, m.us)) * 100 || 0)}</div>`);
    const de = [v && `niveau ${p.niv} ${plus(v)}`, e && `équipements ${plus(e)}`, org && `organisation ${plus(org)}`].filter(Boolean), oc = p.oc === undefined ? -1 : Math.round(p.oc * 100);
    return `<h3 class="gr"><span>Performances</span><span>Équipe au complet</span></h3><div class="ps">${l.join('')}<small><i class="ps-g"></i>Gagné depuis la pièce de base${de.length ? `. Cadence : ${de.join(', ')}` : ''}.</small></div>${x ? `<p class="ps-m">Le mois dernier : <b>${pl(x[0], p.t === 'accueil' ? 'patient' : 'acte')}${x[1] ? ', ' + court(x[1]) : ''}</b>${y ? ` (${nb(y[0])}${y[1] ? ' et ' + court(y[1]) : ''} le mois d’avant)` : ''}.</p>` : ''}${oc >= 0 && p.n > 5 ? `<p class="ps-m">Occupée <b>${oc} %</b> du temps.${oc < 55 && p.q.length < 3 ? ` Elle suit sans mal : ${PIECES[p.t].tarif ? 'monter en niveau améliorera surtout la qualité et les recettes, pas le nombre d’actes' : 'un niveau de plus se verra peu tant que personne n’attend'}.` : oc > 85 ? ' Chaque gain de cadence se voit tout de suite sur la file.' : ''}</p>` : ''}`;
  }
  function suivant(p) { // le niveau d'après, avec les gains chiffrés et ce qu'il ouvre
    const G = o.G, S = G.S, n = p.niv + 1; if (S.niv < 2 || n > 3) return ''; const ok = G.peutNiveau(p), prix = G.prixNiveau(p), l = nouveaux(p, n), rech = G.fait(n === 2 ? 'equip2' : 'equip3'), et = G.svDe(p.t), tot = l.filter(m => m.e <= Math.max(et, n === 3 ? NIV3 : 0)), tard = l.filter(m => !tot.includes(m)), ent = Math.round(G.entretienPiece({ ...p, niv: n }) - G.entretienPiece(p));
    return `<div class="fx-carte ps-n"><div class="sm-l">${tuile('monter', ok ? 0x0b6e69 : 0x9fb1b4)}<div><b>Passer au niveau ${n}</b></div></div>${passage(p, G.perf(p), G.perf(p, { niv: n }))}${tot.length ? `<p class="fx-gain">Ouvre : ${liste(tot)}.</p>` : ''}${tard.length ? `<small>Plus tard, à ${tard[0].e} étoiles : ${liste(tard)}.</small>` : ''}${ent > 0 ? `<small>Entretien : ${eu(ent)} de plus par mois.</small>` : ''}${ok ? `<button class="gros" data-a="niv" ${S.cash < prix ? 'disabled' : ''}>${ico('monter')}Passer au niveau ${n}, ${eu(prix)}</button>` : `<div class="fx-cond"><small>Il faut d’abord</small>${!rech ? `<span>${ico('cadenas')}<em>La recherche « Équipement niveau ${n} »</em></span>` : ''}${n === 3 && et < NIV3 ? `<span>${ico('cadenas')}<em>${NIV3} étoiles pour ce service</em><b>${et}/${NIV3}</b></span>` : ''}</div>`}</div>`;
  }
  function fait(p) { // juste après le passage : ce qui a changé, et l'équipement à choisir
    const G = o.G, l = nouveaux(p, p.niv).filter(m => G.equipOuvert(p, m.k, m.i) && G.installe(p, m.k) !== m.i);
    return `<div class="fx-carte ps-f"><div class="sm-l">${tuile('ok', 0x1f8f5f)}<div><b>Niveau ${p.niv} en service</b></div></div>${passage(p, o.vue.nv.av, G.perf(p, { equ: o.vue.nv.equ }))}${l.length ? `<small>Nouveaux équipements à installer :</small>${l.slice(0, 4).map(m => `<button class="gros s" data-a="equ:${m.k}:${m.i}" ${G.S.cash < G.coutEquip(p, m.k, m.i) ? 'disabled' : ''}>${m.nom}, ${eu(Math.max(0, G.coutEquip(p, m.k, m.i)))}</button>`).join('')}` : ''}</div>`;
  }
  const fiche = p => { const G = o.G; if (!G.aNiveaux(p.t)) return ''; if (p.niv > 2) G.S.eq3 = 1; const f = o.vue.nv && o.vue.nv.id === p.id; return (f ? fait(p) : '') + etat(p) + (f && p.niv > 2 ? '' : suivant(p)); };
  const monter = p => { const av = o.G.perf(p), equ = p.equ; if (!o.G.moderniser(p)) return false; o.vue.nv = { id: p.id, av, equ }; requestAnimationFrame(() => document.querySelector('#feuille .ps-f')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); };
  const gain = (p, k, i) => { const G = o.G; if (!G.aNiveaux(p.t)) return ''; const a = mesures(p, G.perf(p)), b = mesures(p, G.perf(p, { equ: { ...p.equ, [k]: i } })), l = b.map((r, j) => [r[0], a[j][4](a[j][1]), r[4](r[1])]).filter(r => r[1] !== r[2]); return l.length ? `<small class="ps-e">${l.map(r => `${r[0]} ${r[1]} → ${r[2]}`).join('<br>')}</small>` : ''; };
  const resume = p => { const a = o.G.perf(p), b = o.G.perf(p, { niv: p.niv + 1 }); return `Cadence ${v1(a.act)} → ${v1(b.act)} ${unite(p)}`; };
  return { fiche, monter, gain, resume };
};
})(window);
