// Carrière : huit établissements à diriger, chacun avec sa situation de départ et ses objectifs. Aucun affichage ici.
(function (R) {
'use strict';
const { MOIS, MALADIES, PIECES, OBJETS, RECHERCHES, NIVEAUX } = D, { Jeu, creer, borne, id } = MOTEUR;
const alea = (a, b) => a + Math.random() * (b - a);
const nb = (G, t) => G.nbPieces(t), ou = (G, l) => l.filter(t => nb(G, t)).length;
const dep = (G, k) => G.S.st[k] - (G.S.scen.base[k] || 0); // depuis la prise de fonction
const smur = (G, k) => G.S.smur ? G.S.smur.st[k] - ((G.S.scen.base.smur || {})[k] || 0) : 0, crit = G => G.S.st.crit.ok - (G.S.scen.base.crit || 0);
const but = (t, n, f, go) => ({ t, f: G => [Math.min(n, Math.max(0, Math.floor(f(G)))), n], go });
const satis = n => ({ t: `Atteindre ${n} % de satisfaction`, f: G => [G.S.st.sat.length < 30 ? 0 : Math.min(n, Math.round(G.satisf())), n], u: ' %' });
const benef = n => ({ t: `Finir ${n} mois de suite en bénéfice, hors travaux`, f: G => { let k = 0; for (const h of G.S.fin.hist.filter(h => h.t > G.S.scen.t0 + 60).reverse()) { if (h.r - h.d + (h.det.d.travaux || 0) > 0) k++; else break; } return [Math.min(n, k), n]; } });
const moral = n => ({ t: `Ramener le moral de l’équipe à ${n}`, f: G => [Math.min(n, Math.round(G.moralMoyen())), n] });
const rep = n => but(`Atteindre ${n} de réputation`, n, G => G.S.rep), gueris = n => but(`Guérir ${n} patients`, n, G => dep(G, 'gueris')), urg = n => but(`Sauver ${n} urgences`, n, G => dep(G, 'urgOk'));

// pieces : [type, x, z, largeur, profondeur, rotation]. staff : [rôle, nombre, spécialité, compétence]. etat : moral, usure, saleté, salaires. mal : fréquence des maladies. mois : seuils pour 3 et 2 étoiles.
const SCENARIOS = [
  { id: 'cabinet', nom: 'Cabinet de Montfleur', titre: 'Le petit cabinet', lieu: 'Village de 3 000 habitants', ic: 'consult', coul: 0x3f8fc4,
    d: 'Le médecin du village vous confie son cabinet. Deux pièces, un bon accueil, et tout à construire.',
    sit: ['Un médecin et une personne à l’accueil', 'Aucune salle de soins, aucun examen sur place', 'Budget serré'],
    niv: 1, t: 0, cash: 40000, rep: 190, ailes: [1], mois: [5, 8], tuto: 1,
    pieces: [['accueil', 28, 30, 3, 2, 0], ['consult', 35, 31, 3, 4, 3]], objets: [['banc', 31, 34, 2], ['plante', 34, 34, 0]], staff: [['acc', 1, 0, 2], ['med', 1, 0, 3]],
    but: [but('Ouvrir une pharmacie et une salle de soins', 2, G => ou(G, ['pharma', 'soins']), 'pharma'), but('Obtenir la certification « Centre de santé »', 1, G => G.S.niv - 1), but('Installer laboratoire et radiologie', 2, G => ou(G, ['labo', 'radio']), 'labo'), gueris(70), rep(280)] },
  { id: 'tilleuls', nom: 'Clinique des Tilleuls', titre: 'La clinique aux longues files', lieu: 'Petite ville', ic: 'patients', coul: 0xd99a4e,
    d: 'Les murs sont bons, l’accueil l’est moins. Les patients attendent debout des heures et l’ancienne direction n’a jamais ouvert les urgences.',
    sit: ['Aucun banc, aucune salle de repos', 'Personnel épuisé et trop peu nombreux', 'Mauvaise réputation'],
    niv: 2, t: 5 * MOIS, cash: 78000, rep: 160, ailes: [1], mois: [7, 11], etat: { mo: 38, us: 55, sale: 26, sat: 34 },
    pieces: [['accueil', 27, 30, 3, 2, 0], ['consult', 35, 31, 3, 4, 3], ['consult', 20, 32, 4, 3, 2], ['pharma', 20, 27, 3, 4, 1], ['soins', 20, 21, 5, 4, 0], ['labo', 26, 21, 4, 4, 0], ['radio', 31, 21, 5, 4, 0], ['wc', 37, 21, 3, 3, 0]], objets: [], staff: [['acc', 1, 0, 1], ['med', 2, 0, 2], ['inf', 3, 0, 2]],
    but: [satis(78), { t: 'Ramener l’attente moyenne par file sous 3 jours', f: G => { const a = G.S.st.attente / 12; return [a < 3 && dep(G, 'gueris') > 30 ? 1 : 0, 1, a.toFixed(1).replace('.', ',') + ' j']; } }, but('Ouvrir les urgences', 1, G => nb(G, 'sau'), 'sau'), gueris(150), rep(320)] },
  { id: 'col', nom: 'Hôpital du Col', titre: 'L’hôpital de montagne', lieu: 'Station de sports d’hiver', ic: 'helico', coul: 0x2a3f66,
    d: 'La saison commence. Les pistes sont pleines, les routes verglacées, et l’hôpital n’a pas encore de quoi aller chercher les blessés.',
    sit: ['Trois fois plus de fractures qu’ailleurs', 'Pas encore de service d’ambulances', 'Des hivers très chargés'],
    niv: 4, t: 8 * MOIS, cash: 165000, rep: 360, ailes: [1, 2], mois: [12, 18], rech: ['echographie', 'dossier', 'samu', 'chirurgie', 'reeducation', 'scanner'], gueris: 240, flux: .9, mal: { poignet: 3, tibia: 3, entorse: 2.6, trauma: 2.6, polytrau: 2, ligament: 3 },
    pieces: [['accueil', 27, 30, 5, 2, 0], ['consult', 20, 32, 4, 3, 2], ['consult', 35, 31, 3, 4, 3], ['pharma', 20, 27, 3, 4, 1], ['hospi', 20, 21, 8, 4, 0], ['bloc', 29, 21, 5, 5, 0], ['radio', 35, 21, 5, 4, 0], ['soins', 24, 26, 4, 3, 2], ['sau', 40, 30, 9, 5, 2], ['platre', 41, 21, 6, 4, 0], ['labo', 48, 21, 3, 3, 0], ['echo', 41, 26, 3, 3, 2], ['repos', 45, 26, 3, 3, 2], ['wc', 52, 21, 2, 2, 0], ['rech', 50, 25, 4, 4, 1]],
    objets: [['banc', 26, 34, 2], ['banc', 31, 34, 2], ['banc', 36, 26, 0], ['plante', 33, 34, 0], ['distrib', 34, 27, 0]], staff: [['acc', 2, 0, 3], ['med', 4, 0, 3], ['med', 1, 'chi', 3], ['med', 1, 'rch', 3], ['inf', 9, 0, 3], ['tec', 2, 0, 2]],
    but: [but('Créer le service d’ambulances', 1, G => G.S.smur ? 1 : 0), but('Acheter un hélicoptère', 1, G => G.S.smur ? G.S.smur.veh.filter(v => v.t === 'hel').length : 0), but('Ramener 25 patients avec vos véhicules', 25, G => smur(G, 'prim') + smur(G, 'sec')), but('Réussir une grande intervention', 1, G => smur(G, 'grosok')), urg(70), rep(520)] },
  { id: 'maternite', nom: 'Maternité du Val', titre: 'La maternité menacée', lieu: 'Vallée rurale', ic: 'mater', coul: 0xd98aa5,
    d: 'L’agence régionale veut fermer la maternité, faute de naissances suivies dans de bonnes conditions. Vous avez une année pour la convaincre.',
    sit: ['Beaucoup de futures mères dans la vallée', 'Une petite maternité vieillissante', 'Une équipe attachée à sa mission'],
    niv: 3, t: 0, cash: 90000, rep: 280, ailes: [1, 3], mois: [8, 13], rech: ['echographie', 'maternite', 'hygiene'], gueris: 80, mal: { naissance: 3.6, naisurg: 3, cystite: 1.4, anemie: 1.6 }, etat: { mo: 62, us: 48, sale: 8, sat: 58 },
    pieces: [['accueil', 27, 30, 5, 2, 0], ['consult', 20, 32, 4, 3, 2], ['consult', 35, 31, 3, 4, 3], ['pharma', 20, 27, 3, 4, 1], ['mater', 20, 21, 6, 4, 0], ['hospi', 27, 21, 6, 4, 0], ['soins', 34, 21, 5, 4, 0], ['echo', 24, 26, 3, 3, 2], ['radio', 6, 21, 4, 4, 0], ['labo', 11, 21, 4, 4, 0], ['sau', 6, 31, 7, 4, 2], ['repos', 14, 31, 4, 4, 2], ['wc', 16, 21, 3, 3, 0]],
    objets: [['banc', 26, 34, 2], ['banc', 31, 34, 2], ['plante', 33, 34, 0], ['distrib', 34, 27, 0]], staff: [['acc', 2, 0, 2], ['med', 5, 0, 3], ['inf', 9, 0, 3], ['tec', 1, 0, 2]],
    but: [but('Accompagner 45 naissances', 45, G => dep(G, 'nes')), satis(82), but('Moderniser la maternité au niveau 2', 2, G => Math.max(0, ...G.S.pieces.filter(p => p.t === 'mater').map(p => p.niv))), but('Terminer 4 recherches', 4, G => G.S.rech.faits.length - G.S.scen.base.rech), rep(470)] },
  { id: 'port', nom: 'Urgences du Port', titre: 'Des urgences sous pression', lieu: 'Grand port de commerce', ic: 'sau', coul: 0xd94f45,
    d: 'Les sirènes ne s’arrêtent jamais. Les équipes sont courageuses, mais tout manque : des lits, des bras, et du répit.',
    sit: ['Deux fois plus d’ambulances qu’ailleurs', 'Des cas critiques fréquents', 'Moral fragile'],
    niv: 4, t: 2 * MOIS, cash: 120000, rep: 330, ailes: [1, 2], mois: [10, 15], rech: ['echographie', 'dossier', 'samu', 'chirurgie', 'scanner', 'hygiene', 'cardio'], gueris: 260, amb: 2, critx: .6, mal: { plaie: 2, trauma: 1.6, anaph: 1.3, monox: 1.5 }, etat: { mo: 44, us: 45, sale: 14, sat: 50 },
    pieces: [['accueil', 27, 30, 5, 2, 0], ['consult', 20, 32, 4, 3, 2], ['consult', 35, 31, 3, 4, 3], ['pharma', 20, 27, 3, 4, 1], ['hospi', 20, 21, 8, 4, 0], ['bloc', 29, 21, 5, 5, 0], ['scan', 35, 21, 5, 4, 0], ['radio', 24, 26, 4, 3, 2], ['sau', 40, 30, 7, 5, 2], ['platre', 41, 21, 5, 4, 0], ['soins', 47, 21, 4, 4, 0], ['labo', 41, 26, 3, 3, 2], ['cardio', 45, 26, 3, 3, 2], ['rech', 49, 31, 4, 4, 2], ['wc', 52, 21, 2, 2, 0]],
    objets: [['banc', 26, 34, 2], ['banc', 31, 34, 2], ['distrib', 34, 27, 0]], staff: [['acc', 2, 0, 2], ['med', 5, 0, 3], ['med', 1, 'urg', 3], ['med', 1, 'chi', 3], ['med', 1, 'img', 3], ['med', 1, 'rch', 2], ['inf', 10, 0, 3], ['tec', 1, 0, 2]],
    but: [urg(110), but('Sauver 6 cas critiques', 6, crit), but('Réussir 2 plans blancs', 2, G => dep(G, 'plansOk')), moral(70), rep(560)] },
  { id: 'institut', nom: 'Institut des Hautes-Rives', titre: 'L’institut de recherche', lieu: 'Ville universitaire', ic: 'rech', coul: 0x5b55b5,
    d: 'Un bâtiment neuf, des chercheurs brillants et des mécènes impatients. On attend de vous des découvertes, et des patients guéris.',
    sit: ['Trois chercheurs déjà en poste', 'Beaucoup de cancers et de maladies rares', 'Des charges élevées'],
    niv: 5, t: 0, cash: 300000, rep: 480, ailes: [1, 2, 3], mois: [15, 22], rech: ['echographie', 'dossier', 'chirurgie', 'scanner', 'hygiene', 'equip2', 'irm', 'infectiologie'], gueris: 460, flux: .85, mal: { sein: 2.6, lymphome: 2.6, leucemie: 2.6, muco: 2.6, sep: 1.8, epilepsie: 1.5 },
    pieces: [['accueil', 27, 30, 5, 2, 0], ['consult', 20, 32, 4, 3, 2], ['consult', 35, 31, 3, 4, 3], ['pharma', 20, 27, 3, 4, 1], ['hospi', 20, 21, 8, 4, 0], ['bloc', 29, 21, 5, 5, 0], ['scan', 35, 21, 5, 4, 0], ['radio', 24, 26, 4, 3, 2], ['sau', 40, 30, 7, 4, 2], ['soins', 41, 21, 5, 4, 0], ['labo', 47, 21, 4, 4, 0], ['echo', 41, 26, 3, 3, 2], ['consult', 45, 26, 3, 3, 2], ['rech', 6, 21, 8, 4, 0], ['irm', 15, 21, 5, 4, 0], ['repos', 6, 30, 6, 5, 2], ['cafe', 14, 30, 5, 5, 2], ['platre', 49, 31, 5, 4, 2], ['wc', 52, 21, 2, 2, 0]],
    objets: [['banc', 26, 34, 2], ['banc', 31, 34, 2], ['banc', 36, 26, 0], ['plante', 33, 34, 0], ['plante', 39, 26, 0], ['distrib', 34, 27, 0], ['banc', 14, 27, 0], ['aqua', 28, 27, 0]], staff: [['acc', 2, 0, 3], ['med', 5, 0, 4], ['med', 1, 'chi', 4], ['med', 2, 'img', 4], ['med', 3, 'rch', 4], ['inf', 12, 0, 3], ['tec', 2, 0, 3]],
    but: [but('Terminer l’oncologie et la médecine de précision', 2, G => ['oncologie', 'precision'].filter(k => G.fait(k)).length), but('Guérir 40 cancers et maladies rares', 40, G => ['sein', 'lymphome', 'leucemie', 'muco'].reduce((s, k) => s + (G.S.st.mal[k] || 0), 0)), but('Terminer 8 recherches', 8, G => G.S.rech.faits.length - G.S.scen.base.rech), gueris(400), rep(680)] },
  { id: 'perdition', nom: 'Hôpital Saint-Luc', titre: 'Le grand hôpital en perdition', lieu: 'Ancienne cité industrielle', ic: 'fin', coul: 0xc93a2b,
    d: 'Saint-Luc soignait toute la région. Aujourd’hui les machines lâchent, les soignants partent et la banque appelle chaque semaine. Personne d’autre n’a voulu du poste.',
    sit: ['130 000 € de dette et un déficit chaque mois', 'Machines hors d’âge, couloirs sales', 'Trop de soignants, mal payés, et une seule personne à la technique'],
    niv: 5, t: 6 * MOIS, cash: 85000, pret: 130000, rep: 190, ailes: [1, 2, 3, 4], mois: [14, 20], rech: ['echographie', 'dossier', 'chirurgie', 'scanner', 'reeducation', 'cardio', 'psychiatrie', 'nephrologie', 'samu', 'reanimation'], gueris: 620, etat: { mo: 26, us: 17, sale: 70, sat: 28, sal: .89 },
    pieces: [['accueil', 27, 30, 5, 2, 0], ['consult', 20, 32, 4, 3, 2], ['consult', 35, 31, 3, 4, 3], ['pharma', 20, 27, 3, 4, 1], ['hospi', 20, 21, 8, 4, 0], ['bloc', 29, 21, 5, 5, 0], ['scan', 35, 21, 5, 4, 0], ['radio', 24, 26, 4, 3, 2], ['sau', 40, 30, 10, 5, 2], ['rea', 41, 21, 8, 4, 0], ['labo', 50, 21, 4, 4, 0], ['echo', 41, 26, 3, 3, 2], ['cardio', 45, 26, 3, 3, 2], ['psy', 6, 21, 3, 3, 0], ['dialyse', 10, 21, 8, 4, 0], ['kine', 6, 30, 7, 5, 2], ['cafe', 14, 30, 5, 5, 2], ['soins', 20, 9, 6, 4, 0], ['platre', 27, 9, 6, 4, 0], ['hospi', 34, 9, 6, 4, 0], ['bloc', 20, 16, 5, 5, 2], ['form', 34, 16, 5, 5, 2]],
    objets: [['banc', 26, 34, 2], ['plante', 33, 34, 0]], staff: [['acc', 6, 0, 3], ['med', 10, 0, 3], ['med', 3, 'chi', 3], ['med', 2, 'img', 3], ['med', 1, 'psy', 3], ['med', 1, 'car', 3], ['inf', 31, 0, 3], ['tec', 1, 0, 1]],
    but: [benef(4), { t: 'Rembourser toute la dette', f: G => [G.S.pret <= 0 ? 1 : 0, 1, 'reste ' + Math.round(G.S.pret).toLocaleString('fr-FR') + ' €'] }, { t: 'Rendre l’hôpital propre et réparé', f: G => { const m = G.S.pieces.filter(p => PIECES[p.t].mach), u = m.length ? m.reduce((s, p) => s + p.us, 0) / m.length : 100; return [Math.min(80, Math.round(Math.min(u, G.hygiene()))), 80]; }, u: ' %' }, moral(70), satis(78), rep(500)] },
  { id: 'chu', nom: 'CHU de la Métropole', titre: 'Le grand CHU', lieu: 'Capitale régionale', ic: 'buts', coul: 0xd39a1e,
    d: 'Le poste le plus exposé du pays. Tout y est plus grand : les moyens, les urgences, et ce que l’on attend de vous.',
    sit: ['Un très grand hôpital déjà en marche', 'Une flotte d’ambulances et un hélicoptère', 'Aucune erreur ne passe inaperçue'],
    niv: 6, t: 3 * MOIS, cash: 420000, pret: 0, rep: 560, ailes: [1, 2, 3, 4, 5], mois: [16, 24], rech: ['echographie', 'dossier', 'chirurgie', 'scanner', 'reeducation', 'cardio', 'psychiatrie', 'nephrologie', 'samu', 'reanimation', 'heliporte', 'angioplastie', 'hygiene', 'ergonomie', 'equip2', 'irm', 'infectiologie', 'maternite'], gueris: 980, urgOk: 95, critx: .8,
    pieces: [['accueil', 27, 30, 5, 2, 0], ['consult', 20, 32, 4, 3, 2], ['consult', 35, 31, 3, 4, 3], ['pharma', 20, 27, 3, 4, 1], ['hospi', 20, 21, 8, 4, 0], ['bloc', 29, 21, 5, 5, 0], ['scan', 35, 21, 5, 4, 0], ['radio', 24, 26, 4, 3, 2], ['sau', 40, 30, 10, 5, 2], ['rea', 41, 21, 8, 4, 0], ['labo', 50, 21, 4, 4, 0], ['echo', 41, 26, 3, 3, 2], ['cardio', 45, 26, 3, 3, 2], ['psy', 6, 21, 3, 3, 0], ['dialyse', 10, 21, 8, 4, 0], ['kine', 6, 30, 7, 5, 2], ['cafe', 14, 30, 5, 5, 2], ['soins', 20, 9, 6, 4, 0], ['platre', 27, 9, 6, 4, 0], ['hospi', 34, 9, 6, 4, 0], ['cathe', 20, 15, 5, 5, 2], ['consult', 26, 17, 4, 3, 2], ['repos', 34, 16, 5, 4, 2], ['mater', 41, 9, 7, 4, 0], ['irm', 49, 9, 5, 4, 0], ['rech', 41, 15, 8, 5, 2], ['wc', 51, 17, 3, 3, 2]],
    objets: [['banc', 26, 34, 2], ['banc', 31, 34, 2], ['banc', 36, 26, 0], ['plante', 33, 34, 0], ['plante', 39, 26, 0], ['distrib', 34, 27, 0], ['banc', 14, 27, 0], ['aqua', 28, 27, 0], ['distrib', 30, 14, 0], ['banc', 27, 14, 0]], staff: [['acc', 3, 0, 3], ['med', 7, 0, 3], ['med', 1, 'urg', 4], ['med', 1, 'chi', 4], ['med', 1, 'img', 4], ['med', 1, 'car', 4], ['med', 1, 'psy', 3], ['med', 2, 'rch', 3], ['inf', 19, 0, 3], ['tec', 3, 0, 3]], flotte: { places: 3, heli: 1, veh: [['amb', 'rea'], ['amb', 'secours'], ['amb', 'transport'], ['hel', 'hirondelle']] },
    but: [but('Terminer toutes les recherches', Object.keys(RECHERCHES).length, G => G.S.rech.faits.length), but('Réussir 2 grandes interventions', 2, G => smur(G, 'grosok')), but('Sauver 8 cas critiques', 8, crit), but('Réussir 3 plans blancs', 3, G => dep(G, 'plansOk')), gueris(900), rep(800)] },
];
const PAR = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));

function ouvrirScenario(k, mode = 'normal') { // fabrique l'hôpital tel qu'on le trouve en arrivant
  const C = PAR[k], S = creer(mode, C.nom), E = C.etat || {}; Object.assign(S, { niv: C.niv, t: C.t, cash: 1e7, rep: C.rep, ailes: [...C.ailes], pret: 0, tuto: C.tuto || 0 }); S.rech.faits = [...(C.rech || [])];
  for (const q of ['amb', 'ev', 'plan', 'cand']) S.proch[q] += C.t; S.proch.ev += .4 * MOIS; S.st.gueris = C.gueris || 0; S.st.urgOk = C.urgOk || 0; S.vuSmur = k === 'col' ? 0 : 1;
  const G = new Jeu(S), rate = [];
  for (const [t, x, z, w, d, r] of C.pieces) { let p = null; for (const q of [r, 0, 2, 1, 3]) if ((q % 2 === r % 2 || w === d) && (p = G.construire(t, x, z, w, d, q))) break; if (!p) rate.push(t + ' ' + x + ',' + z); else { p.ne = C.t - 60; if (PIECES[t].mach) p.us = borne((E.us ?? 82) * alea(.6, 1.35), 6, 100); } }
  for (const [t, x, z, r] of C.objets) if (!G.poserObjet(t, x, z, r)) rate.push(t + ' ' + x + ',' + z);
  for (const [role, n, spec, comp] of C.staff) for (let i = 0; i < n; i++) { const s = G.genere(role, spec || null); s.comp = borne(comp + (Math.random() < .3 ? 1 : 0) - (Math.random() < .3 ? 1 : 0), 1, 5); const T = D.ROLES[role]; s.sal = Math.round((T.base + T.par * s.comp) * (1 + .03 * (C.niv - 1)) * (spec ? 1.18 : 1) * (E.sal || 1) / 10) * 10; s.mo = borne((E.mo ?? 70) + alea(-9, 9), 18, 100); s.en = alea(50, 100); const c = G.couloir({ x: 30, z: 28 }, 9); s.x = (c < 0 ? 30 : c % D.LARG) + .5; s.z = (c < 0 ? 29 : Math.floor(c / D.LARG)) + .5; S.staff.push(s); G.id.set(s.id, s); }
  for (let i = 0; i < (E.sale || 0); i++) { const n = S.ailes[Math.floor(Math.random() * S.ailes.length)], a = D.AILES[n - 1], c = id(a.x + Math.floor(Math.random() * a.w), a.z + Math.floor(Math.random() * a.d)); if (!G.piece[c] && !G.plein[c]) S.sale[c] = Math.min(3, (S.sale[c] || 0) + 1); }
  if (E.sat) S.st.sat = Array.from({ length: 40 }, () => Math.round(borne(E.sat + alea(-15, 15), 0, 100))); if (E.sat && E.sat < 45) S.st.attente = 78;
  if (C.flotte) { G.acheterBase(); const q = S.smur; q.places = C.flotte.places; q.heli = C.flotte.heli; for (const [t, m] of C.flotte.veh) if (!G.acheterVehicule(t, m)) rate.push(m); q.trans = S.t + 30; q.rep = 0; }
  Object.assign(S, { cash: C.cash, pret: C.pret || 0 }); S.rep = C.rep; S.manque = {}; S.fin = { cours: { r: {}, d: {} }, hist: [] }; G.candidats(); S.proch.cand = S.t + MOIS;
  S.scen = { id: k, t0: S.t, fait: C.but.map(() => 0), fini: 0, vu: 0, base: { gueris: S.st.gueris, urgOk: S.st.urgOk, nes: 0, plansOk: 0, rech: S.rech.faits.length, crit: 0, smur: S.smur ? { ...S.smur.st } : null } }; G.manque_ = rate; G.svSemer(C.niv); return G;
}

Object.assign(Jeu.prototype, {
  initScen() { const q = this.S.scen; if (q && !PAR[q.id]) delete this.S.scen; },
  scen() { return this.S.scen ? PAR[this.S.scen.id] : null; },
  scenMois() { const q = this.S.scen; return ((q.fini || this.S.t) - q.t0) / MOIS; },
  scenEtoiles(m = this.scenMois()) { const C = this.scen(); return m <= C.mois[0] ? 3 : m <= C.mois[1] ? 2 : 1; },
  scenButs() { const q = this.S.scen; return this.scen().but.map((b, i) => { const [a, t, txt] = b.f(this), f = !!q.fait[i]; return { b, a: f ? t : a, t, txt: f ? null : txt, u: b.u || '', f }; }); },
  pasScen(dt) { // un objectif atteint reste acquis
    const q = this.S.scen; if (q.fini || (this._ts = (this._ts || 0) - dt) > 0) return; this._ts = 1.5; const C = this.scen(); C.but.forEach((b, i) => { if (q.fait[i]) return; const [a, t] = b.f(this); if (a >= t && this.S.t > q.t0 + 5) { q.fait[i] = 1; this.log('bon', 'Objectif atteint : ' + b.t.toLowerCase()); this.emet('objectif', i); } });
    if (C.but.every((_, i) => q.fait[i])) { q.fini = this.S.t; q.et = this.scenEtoiles(); this.rep(20); this.emet('mission', C, q.et, this.scenMois()); }
  },
});
R.CARRIERE = { SCENARIOS, PAR, ouvrir: ouvrirScenario };
})(typeof window !== 'undefined' ? window : globalThis);
