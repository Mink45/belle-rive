// Service pré-hospitalier (SMUR) : appels, ambulances, hélicoptères. Règles seulement, l'affichage est dans vue.js et jeu.js.
// Tout l'état tient dans S.smur (JSON). Les distances sont en unités de la carte de la ville (360 × 230).
(function (R) {
'use strict';
const { MOIS, MALADIES, PRENOMS, NOMS, MODES } = D, { Jeu, borne, id } = MOTEUR;
const alea = (a, b) => a + Math.random() * (b - a), pris = l => l[Math.floor(Math.random() * l.length)];

// --- La ville. r : route depuis l'hôpital. p : fréquence des appels. dur : route difficile.
const HOP = [150, 140];
const LIEUX = [
  { nom: 'Vieille ville', p: 5, r: [[148, 112], [118, 104]] }, { nom: 'Place du Marché', p: 5, r: [[192, 113]] }, { nom: 'Les Quais', p: 4, r: [[96, 143]] },
  { nom: 'Gare centrale', p: 4, r: [[202, 137], [206, 168]] }, { nom: 'Quartier nord', p: 4, r: [[146, 90], [150, 52]] }, { nom: 'Lycée Pasteur', p: 3, r: [[146, 90], [92, 80]] },
  { nom: 'Zone industrielle', p: 3, r: [[202, 137], [252, 134], [272, 113]] }, { nom: 'Port de plaisance', p: 3, r: [[96, 143], [58, 146], [26, 149]] }, { nom: 'Rive sud', p: 3, r: [[202, 137], [206, 176], [218, 210]] },
  { nom: 'Forêt des Pins', p: 2, dur: 1, r: [[146, 90], [150, 52], [138, 14]] }, { nom: 'Autoroute', p: 3, r: [[192, 113], [215, 98], [252, 58], [304, 30]] },
  { nom: 'Saint-Aubin', p: 2, dur: 1, r: [[146, 90], [92, 80], [50, 50], [22, 20]] }, { nom: 'Col des Crêtes', p: 2, dur: 1, r: [[202, 137], [252, 134], [286, 100], [330, 82], [346, 40]] },
];
for (const l of LIEUX) { l.r = [HOP, ...l.r]; l.d = 0; for (let i = 1; i < l.r.length; i++) l.d += Math.hypot(l.r[i][0] - l.r[i - 1][0], l.r[i][1] - l.r[i - 1][1]); const f = l.r[l.r.length - 1]; l.x = f[0]; l.y = f[1]; l.vol = Math.hypot(l.x - HOP[0], l.y - HOP[1]); }

// Ce que dit la personne qui appelle. vite : le bloc ou le scanner presse, mieux vaut rouler que rester sur place.
const MOTIFS = {
  deshy: ['Malaise, grande faiblesse'], anaph: ['Gorge qui gonfle après une piqûre'], asthmeg: ['Crise d’asthme, n’arrive plus à parler'], plaie: ['Plaie qui saigne beaucoup', 1], trauma: ['Chute, jambe déformée'],
  monox: ['Maux de tête, chauffage en panne'], peritonite: ['Ventre dur, douleur intense', 1], embolie: ['Essoufflement brutal'], naisurg: ['Contractions toutes les deux minutes', 1], mening: ['Fièvre, nuque raide'],
  infarctus: ['Douleur dans la poitrine'], septi: ['Fièvre et confusion'], polytrau: ['Accident grave, victime coincée', 1], avc: ['Visage paralysé, ne parle plus', 1],
};
// Part d'accidents parmi les appels, le reste vient du domicile.
const ACCIDENT = { trauma: .9, plaie: .7, polytrau: 1, anaph: .35, deshy: .3, asthmeg: .2, infarctus: .25 };
// Structures voisines : elles nous confient les patients qu'elles ne peuvent pas soigner (l : lieu), ou reçoivent ceux que nous ne pouvons pas soigner.
const SOURCES = [{ nom: 'EHPAD Les Tilleuls', l: 4, vieux: 1 }, { nom: 'Clinique du Port', l: 7 }, { nom: 'Maison de santé de Saint-Aubin', l: 11 }, { nom: 'Centre médical des Crêtes', l: 12 }, { nom: 'Infirmerie de la zone industrielle', l: 6 }, { nom: 'Hôpital local de la Rive sud', l: 8 }, { nom: 'Cabinet médical du Marché', l: 1 }];
const CIBLES = [{ nom: 'CHU régional', l: 10 }, { nom: 'Clinique du Port', l: 7 }, { nom: 'Hôpital de la Rive sud', l: 8 }];
// Grandes interventions. x : plus ou moins de victimes selon le lieu ; sais : saison imposée.
const GROS = [
  { id: 'carambolage', x: 1.1, nom: 'Carambolage', l: 10, niv: 3, d: 'Plusieurs véhicules se sont percutés sur l’autoroute.', mal: ['polytrau', 'trauma', 'trauma', 'plaie'] },
  { id: 'deraille', x: 1.25, nom: 'Déraillement', l: 3, niv: 4, d: 'Un train de voyageurs a quitté les rails en entrant en gare.', mal: ['polytrau', 'trauma', 'plaie', 'poignet'] },
  { id: 'incendie', x: 1, nom: 'Incendie d’immeuble', l: 0, niv: 3, d: 'Les pompiers évacuent les étages, la fumée gagne la cage d’escalier.', mal: ['monox', 'asthmeg', 'brulure', 'monox'] },
  { id: 'explosion', x: 1.1, nom: 'Explosion en usine', l: 6, niv: 4, d: 'Une cuve a explosé dans un atelier.', mal: ['polytrau', 'brulure', 'plaie', 'trauma'] },
  { id: 'avalanche', x: .7, nom: 'Avalanche', l: 12, niv: 3, sais: 3, d: 'Des skieurs sont pris sous la neige. La route du col est difficile.', mal: ['polytrau', 'trauma', 'tibia', 'asthmeg'] },
  { id: 'gradins', x: 1.2, nom: 'Effondrement de gradins', l: 5, niv: 3, d: 'Une tribune a cédé pendant un tournoi au lycée.', mal: ['trauma', 'plaie', 'poignet', 'tibia', 'polytrau'] },
  { id: 'naufrage', x: .9, nom: 'Accident de bateau', l: 7, niv: 3, d: 'Une vedette de croisière a heurté la digue du port.', mal: ['trauma', 'asthmeg', 'plaie', 'pneumo'] },
  { id: 'feu', x: .85, nom: 'Feu de forêt', l: 9, niv: 3, sais: 1, d: 'Des campeurs sont encerclés par les fumées.', mal: ['monox', 'asthmeg', 'brulure', 'deshy'] },
  { id: 'canicule', x: 1.3, nom: 'Malaises en plein concert', l: 1, niv: 3, sais: 1, d: 'La chaleur a fait tomber plusieurs personnes dans la foule.', mal: ['deshy', 'deshy', 'anaph', 'entorse'] },
];
// v : vitesse. soin : qualité des soins à bord. mois : équipage. niv : certification requise. ne : équipements possibles. cap : patients. f : part payée en plus.
// transp : transferts et cas sérieux seulement. tt : à l'aise sur les routes difficiles. ped : parfait pour les enfants et les naissances. ifr : vole dans le brouillard.
const VEHICULES = {
  amb: {
    transport: { nom: 'Ambulance de transport', prix: 16000, v: 6.4, soin: .35, mois: 3500, niv: 3, ne: 3, cap: 1, f: .85, transp: 1, d: 'Économique. Transferts et cas sérieux, jamais les cas graves ou vitaux.' },
    secours: { nom: 'Ambulance de secours', prix: 26000, v: 6.5, soin: .55, mois: 5200, niv: 3, ne: 3, cap: 1, f: 1, d: 'Fiable et simple. Prend tous les patients.' },
    rapide: { nom: 'Ambulance rapide', prix: 37000, v: 8.4, soin: .5, mois: 5700, niv: 3, ne: 3, cap: 1, f: 1.1, d: 'Compacte et nerveuse. Idéale quand le bloc presse.' },
    rea: { nom: 'Ambulance de réanimation', prix: 50000, v: 7.4, soin: .8, mois: 6200, niv: 4, ne: 4, cap: 1, f: 1.3, d: 'Médecin à bord, soins intensifs pendant le trajet.' },
    tt: { nom: 'Ambulance tout-terrain', prix: 54000, v: 7.2, soin: .7, mois: 6200, niv: 4, ne: 4, cap: 1, f: 1.25, tt: 1, d: 'Quatre roues motrices : ni la forêt ni le col ne la ralentissent.' },
    ped: { nom: 'Ambulance pédiatrique', prix: 58000, v: 7.4, soin: .65, mois: 6300, niv: 4, ne: 4, cap: 1, f: 1.3, ped: 1, d: 'Soins parfaits pour les enfants, les nouveau-nés et les naissances.' },
    grande: { nom: 'Ambulance grande capacité', prix: 76000, v: 6.4, soin: .7, mois: 7600, niv: 5, ne: 4, cap: 2, f: 1.3, d: 'Deux brancards. Précieuse dans les grandes interventions.' },
    avancee: { nom: 'Unité mobile avancée', prix: 90000, v: 8.6, soin: 1, mois: 7400, niv: 5, ne: 5, cap: 1, f: 1.6, d: 'La plus rapide des équipées, une vraie salle de réanimation.' } },
  hel: {
    hirondelle: { nom: 'Hirondelle', cat: 'Léger', prix: 165000, v: 21, soin: .75, mois: 15000, niv: 4, ne: 3, cap: 1, f: 1, d: 'Le plus abordable, trois fois plus rapide que la route.' },
    martinet: { nom: 'Martinet', cat: 'Léger', prix: 215000, v: 28, soin: .7, mois: 16000, niv: 4, ne: 3, cap: 1, f: 1.1, d: 'Le plus vif des légers, pour les appels lointains.' },
    mesange: { nom: 'Mésange', cat: 'Léger', prix: 235000, v: 22, soin: 1, mois: 17500, niv: 5, ne: 4, cap: 1, f: 1.25, d: 'Cabine de réanimation complète dans un petit appareil.' },
    cormoran: { nom: 'Cormoran', cat: 'Lourd', prix: 285000, v: 23, soin: .9, mois: 19000, niv: 5, ne: 4, cap: 2, f: 1.3, ifr: 1, d: 'Vole par tous les temps, avec deux brancards.' },
    faucon: { nom: 'Faucon', cat: 'Lourd', prix: 345000, v: 31, soin: .95, mois: 21000, niv: 5, ne: 4, cap: 1, f: 1.45, ifr: 1, d: 'Le plus rapide de tous, par tous les temps.' },
    albatros: { nom: 'Albatros', cat: 'Lourd', prix: 390000, v: 26, soin: 1, mois: 23000, niv: 5, ne: 5, cap: 3, f: 1.5, ifr: 1, d: 'Trois brancards et une équipe complète. Le géant des grandes interventions.' } },
};
// t : réservé aux ambulances ou aux hélicoptères
const MATERIEL = {
  gps: { nom: 'Guidage en temps réel', ic: 'eclair', coul: 0xb97a0e, prix: 5000, d: 'Trajets 15 % plus rapides' },
  respi: { nom: 'Respirateur et moniteur', ic: 'coeur', coul: 0xc05a78, prix: 6500, d: 'Patient stabilisé 40 % plus vite' },
  echo: { nom: 'Échographe portable', ic: 'oeil', coul: 0x2f7fb5, prix: 8000, d: 'Diagnostic déjà avancé à l’arrivée' },
  sang: { nom: 'Produits sanguins', ic: 'soins', coul: 0xb8392c, prix: 7500, d: 'Hémorragies contrôlées, le bloc presse moins' },
  coquille: { nom: 'Matelas coquille et attelles', ic: 'platre', coul: 0x7a5a9a, prix: 4000, d: 'Meilleurs soins aux accidentés' },
  couveuse: { nom: 'Couveuse et kit pédiatrique', ic: 'mater', coul: 0xc76f98, prix: 6000, d: 'Meilleurs soins aux enfants et aux naissances' },
  bilan: { nom: 'Transmission du bilan', ic: 'accueil', coul: 0x0b6e69, prix: 5500, d: 'Le patient passe devant aux urgences' },
  desinf: { nom: 'Désinfection rapide', ic: 'sablier', coul: 0x3f8f6a, prix: 3500, d: 'Repart deux fois plus vite après une sortie' },
  hybride: { nom: 'Motorisation hybride', ic: 'euro', coul: 0x4f8a2f, prix: 6000, d: 'Deux fois moins de carburant', t: 'amb' },
  pneus: { nom: 'Chaînes et pneus de montagne', ic: 'outil', coul: 0x55656c, prix: 4000, d: 'Forêt, col et Saint-Aubin sans ralentir', t: 'amb' },
  treuil: { nom: 'Treuil de sauvetage', ic: 'outil', coul: 0x55656c, prix: 7000, d: 'Aucune perte de temps en forêt ni en montagne', t: 'hel' },
  avis: { nom: 'Avis d’un spécialiste à distance', ic: 'accueil', coul: 0x7560ac, prix: 9000, g: 3, d: 'Meilleurs soins à tous les patients' },
  scan: { nom: 'Scanner embarqué', ic: 'scan', coul: 0x3b6ea5, prix: 48000, g: 6, d: 'Diagnostic presque établi à l’arrivée, AVC traités en route' },
  instru: { nom: 'Vol aux instruments', ic: 'eclair', coul: 0x4a5fa8, prix: 12000, d: 'Décolle même dans le brouillard', t: 'hel' },
};
// --- Durer : rythme de la ville, équipages qui progressent, secteurs que l'on connaît de mieux en mieux, grades du service, défi du mois.
const RYTHME = [{ nom: 'Calme', x: .1, d: [85, 130] }, { nom: 'Normale', x: 1, d: [90, 160] }, { nom: 'Soutenue', x: 1.9, d: [45, 75] }];
const SECTEURS = [{ nom: 'Centre-ville', l: [0, 1, 2, 3] }, { nom: 'Quartiers nord', l: [4, 5] }, { nom: 'Est et autoroute', l: [6, 10] }, { nom: 'Port et rive sud', l: [7, 8] }, { nom: 'Forêt et montagne', l: [9, 11, 12] }], ETOILES = [6, 18, 40];
const NIVEQ = [0, 4, 12, 26, 45, 70, 100, 135, 180, 235], CHOIX = [3, 7], EXO = { prix: 300, d: 20, xp: 2 }; // expérience d'un équipage pour chaque niveau, niveaux où il se spécialise
const SPEQ = {
  trauma: { nom: 'Traumatologie', d: 'Bien meilleurs soins aux accidentés' }, dom: { nom: 'Médecine d’urgence', d: 'Bien meilleurs soins aux adultes à domicile' }, ped: { nom: 'Pédiatrie', d: 'Bien meilleurs soins aux enfants et aux naissances' },
  mont: { nom: 'Secours en montagne', d: 'Ni la forêt ni le col ne les ralentissent, soins parfaits là-haut' }, transf: { nom: 'Transferts', d: 'Transferts payés 30 % de plus' }, log: { nom: 'Logistique', d: 'Repart deux fois plus vite, 40 % de carburant en moins' },
};
const SPECIALES = {
  even: { nom: 'Couverture d’un événement', ic: 'patients', dur: 45, prix: 3400, grade: 2, l: [['Marathon de la ville', 2], ['Concert sur la place', 1], ['Match au lycée Pasteur', 5], ['Fête du port', 7], ['Course des Crêtes', 12], ['Trail de la forêt', 9], ['Salon professionnel', 6], ['Brocante de la rive sud', 8]] },
  organe: { nom: 'Transport de greffon', ic: 'coeur', dur: 3, prix: 6200, grade: 3, l: [['Un cœur', 10], ['Un foie', 12], ['Un rein', 11], ['Des poumons', 10], ['Un pancréas', 8]] },
  renfort: { nom: 'Renfort régional', ic: 'ambulance', dur: 70, prix: 8000, grade: 5, l: [['Le département voisin est débordé', 10], ['La station de ski manque d’équipes', 12], ['La vallée de Saint-Aubin est isolée', 11]] },
};
// dot : dotation versée chaque mois par l'agence régionale. but : [texte, objectif, valeur] pour passer au grade suivant.
const amenes = q => q.st.prim + q.st.sec, GRADES = [
  { nom: 'Antenne de secours', dot: 0, but: [['Amener 10 patients', 10, amenes], ['Réaliser 3 transferts', 3, q => q.st.sec + q.st.sort]] },
  { nom: 'Service de proximité', dot: 2500, gain: 'Vous pouvez couvrir des événements. Un défi vous est proposé chaque mois.', but: [['Amener 30 patients', 30, amenes], ['Gagner 3 étoiles de secteur', 3, (q, G) => G.etoiles()], ['Avoir un équipage de niveau 3', 3, (q, G) => G.meilleurEq()]] },
  { nom: 'Service de secteur', dot: 5000, gain: 'On vous confie des transports de greffon. L’avis d’un spécialiste à distance est disponible à bord.', but: [['Amener 70 patients', 70, amenes], ['Réussir une grande intervention', 1, q => q.st.grosok], ['Réussir 3 missions spéciales', 3, q => q.st.spe], ['Gagner 6 étoiles de secteur', 6, (q, G) => G.etoiles()]] },
  { nom: 'Service départemental', dot: 8500, gain: 'Chaque véhicule accepte un équipement de plus.', but: [['Amener 130 patients', 130, amenes], ['Réussir 2 défis du mois', 2, q => q.st.defis], ['Avoir un équipage de niveau 5', 5, (q, G) => G.meilleurEq()], ['Gagner 9 étoiles de secteur', 9, (q, G) => G.etoiles()]] },
  { nom: 'Service régional', dot: 13000, gain: 'Les régions voisines font appel à vous en renfort.', but: [['Amener 200 patients', 200, amenes], ['Réussir 4 grandes interventions', 4, q => q.st.grosok], ['Réussir 10 missions spéciales', 10, q => q.st.spe], ['Gagner 12 étoiles de secteur', 12, (q, G) => G.etoiles()]] },
  { nom: 'Centre de référence', dot: 19000, gain: 'Le scanner embarqué est disponible pour vos véhicules.', but: [['Amener 300 patients', 300, amenes], ['Réussir 8 défis du mois', 8, q => q.st.defis], ['Avoir 2 équipages de niveau 7', 2, q => q.veh.filter(v => niveauEq(v.cr) >= 7).length], ['Gagner les 15 étoiles de secteur', 15, (q, G) => G.etoiles()]] },
  { nom: 'Pôle national d’excellence', dot: 27000, gain: 'Votre service est cité en exemple dans tout le pays.', but: [] },
];
const niveauEq = c => c ? NIVEQ.filter(n => c.x >= n).length : 1;
const DEFIS = { // n : objectif selon le nombre de véhicules. v : compteur suivi. fin : jugé à la fin du mois seulement
  vif: { t: n => `Partir en moins de 8 minutes sur ${n} urgences`, n: k => 1 + Math.round(k * .7), v: q => q.st.vif, si: q => !q.auto },
  beau: { t: n => `Déposer ${n} urgences avec plus de 75 % de santé`, n: k => 1 + Math.round(k * .6), v: q => q.st.beau },
  transf: { t: n => `Réaliser ${n} transferts`, n: k => 2 + Math.round(k * .6), v: q => q.st.sec + q.st.sort },
  exo: { t: n => `Terminer ${n} exercices`, n: k => k, v: q => q.st.exo },
  sect: { t: (n, d) => `Faire ${n} sorties dans le secteur « ${SECTEURS[d.s].nom} »`, n: k => 1 + Math.round(k * .35), v: (q, d) => q.sec[d.s] },
  sans: { t: () => 'Ne laisser aucun appel d’urgence sans réponse', n: () => 1, fin: 1, v: q => q.st.rates },
};
const BASE = { prix: 18000, niv: 3 }, PLACES = [null, { prix: 14000, niv: 3 }, { prix: 24000, niv: 4 }, { prix: 36000, niv: 5 }], HELI = [{ prix: 48000, niv: 4 }, { prix: 90000, niv: 5 }];
const ATTENTE = { prim: 36, sec: 90, sort: 75, spe: 110 }, DEPOT = 5, REMISE = 7, SOIN = 10, POSE = 6, REPRISE = .6;
const PERTE = { r: .74, o: .42, v: .15 }; // santé perdue par seconde sans soins, selon le tri : rouge, orange, vert
const STATS = { n: 0, rates: 0, sante: 0, delai: 0, trans: 0, prim: 0, sec: 0, sort: 0, gros: 0, grosok: 0, spe: 0, exo: 0, vif: 0, beau: 0, defis: 0 };

Object.assign(Jeu.prototype, {
  initSmur() { // parties d'avant le catalogue : modèles numérotés, une seule sorte de mission
    const q = this.S.smur; if (!q) return; const A = { amb: ['secours', 'rea', 'avancee'], hel: ['hirondelle', 'albatros'] }; q.st = { ...STATS, ...q.st }; q.heli = +q.heli || 0; q.proch2 ||= this.S.t + 20; q.prochG ||= this.S.t + MOIS; q.gros ||= null;
    for (const v of q.veh) { if (!v.k) { v.k = A[v.t][(v.mod || 1) - 1]; delete v.mod; } if (v.c && !v.c.k) v.c.k = 'prim'; } for (const a of q.app) a.k ||= 'prim';
    this.initDuree();
  },
  // --- Achats -----------------------------------------------------------------
  smurOuvrable() { return this.S.niv >= BASE.niv && this.nbPieces('sau') > 0; },
  acheterBase() { const S = this.S; if (S.smur || !this.smurOuvrable() || S.cash < BASE.prix) return false; this.gain(-BASE.prix, 'travaux', null, 'smur'); S.smur = { places: 1, heli: 0, veh: [], app: [], auto: false, prochG: S.t + MOIS, gros: null, trans: 0, vis: null, brume: 0, meteo: S.t + MOIS, st: { ...STATS } }; this.initDuree(); this.refaireSmur(); return true; },
  acheterPlace() { const q = this.S.smur, p = q && PLACES[q.places]; if (!p || this.S.niv < p.niv || this.S.cash < p.prix) return false; this.gain(-p.prix, 'travaux', null, 'smur'); q.places++; this.refaireSmur(); return true; },
  acheterHeli() { const q = this.S.smur, h = q && HELI[q.heli]; if (!h || this.S.niv < h.niv || this.S.cash < h.prix) return false; this.gain(-h.prix, 'travaux', null, 'smur'); if (!q.heli) q.trans = this.S.t + 25; q.heli++; this.refaireSmur(); return true; },
  peutVehicule(t) { const q = this.S.smur; if (!q) return false; const n = q.veh.filter(v => v.t === t).length; return t === 'amb' ? n < q.places : n < q.heli && this.fait('heliporte'); },
  acheterVehicule(t, k) {
    k ||= t === 'amb' ? 'secours' : 'hirondelle'; const q = this.S.smur, m = VEHICULES[t][k]; if (!m || !this.peutVehicule(t) || this.S.niv < m.niv || this.S.cash < m.prix) return null; this.gain(-m.prix, 'travaux', null, 'smur');
    const v = { id: this.nid(), t, k, pl: [0, 1, 2, 3].find(i => !q.veh.some(v => v.t === t && v.pl === i)), eq: [], e: 'base', t0: this.S.t, d: 0, c: null, n: 0, cr: q.res.shift() || this.equipage(0) }; q.veh.push(v); this.emet('smur'); this.emet('bati', v); return v;
  },
  modele(v) { return VEHICULES[v.t][v.k]; },
  prixMateriel(v, k) { return MATERIEL[k].prix * (v.t === 'hel' ? 2 : 1); },
  materielsDe(v) { return Object.keys(MATERIEL).filter(k => !MATERIEL[k].t || MATERIEL[k].t === v.t); },
  reprise(v) { return Math.round(this.modele(v).prix * REPRISE); },
  valeurVehicule(v) { return this.reprise(v) + Math.round(v.eq.reduce((t, k) => t + this.prixMateriel(v, k), 0) * .5); },
  prixEchange(v, k) { return VEHICULES[v.t][k].prix - this.reprise(v); }, // négatif : on vous rend la différence
  // L'ancien est repris, le matériel suit. En intervention, l'échange est commandé (v.rem : modèle, prix) et se fait au retour au garage :
  // on paie à la commande, mais une différence en notre faveur n'est versée qu'à la reprise.
  echanger(v, k) {
    const m = VEHICULES[v.t][k]; if (!m || k === v.k || v.rem || this.S.niv < m.niv || v.eq.length > m.ne + this.placeEnPlus()) return false; const c = this.prixEchange(v, k); if (this.S.cash < c) return false;
    if (c > 0) this.gain(-c, 'travaux', null, 'smur'); v.vend = 0; v.rem = { k, c }; if (v.e === 'base' || v.e === 'exo') this.livrer(v); return true;
  },
  livrer(v) { const { k, c } = v.rem; v.rem = null; if (c < 0) this.gain(-c, 'primes', null, 'vente'); v.k = k; this.emet('smur'); this.emet('bati', v); },
  annulerEchange(v) { // la commande est remboursée en entier
    if (!v.rem) return false; const c = v.rem.c, F = this.S.fin.cours; v.rem = null; if (c <= 0) return true;
    if (F.x?.travaux?.smur >= c) { this.S.cash += c; F.d.travaux -= c; F.x.travaux.smur -= c; } else this.gain(c, 'primes', null, 'vente'); return true;
  },
  placeEnPlus() { return this.S.smur.gr >= 4 ? 1 : 0; },
  placesMateriel(v) { const n = this.modele(v).ne; return (v.rem ? Math.min(n, VEHICULES[v.t][v.rem.k].ne) : n) + this.placeEnPlus(); },
  auGarage(v) { // de retour et remis en état : l'échange ou la revente demandés en intervention
    const nom = (v.t === 'hel' ? 'H' : 'A') + (v.pl + 1), l = { x: v.t === 'hel' ? 2 : 8.5 + v.pl * 3, z: 38 };
    if (v.vend) { this.log('bon', nom + ' est rentré et a été revendu', l); this.vendreVehicule(v); } else if (v.rem) { this.livrer(v); this.log('bon', `${nom} : ${this.modele(v).nom}, prêt à partir`, l); }
  },
  materiel(v, k) { const c = this.prixMateriel(v, k); if (v.eq.includes(k) || v.eq.length >= this.placesMateriel(v) || !this.materielsDe(v).includes(k) || (MATERIEL[k].g || 0) > this.S.smur.gr || this.S.cash < c) return false; this.gain(-c, 'travaux', null, 'smur'); v.eq.push(k); this.emet('bati', v); return true; },
  retirerMateriel(v, k) { if (!v.eq.includes(k)) return false; v.eq = v.eq.filter(a => a !== k); this.gain(Math.round(this.prixMateriel(v, k) * .5), 'primes', null, 'vente'); return true; },
  vendreVehicule(v) { this.annulerEchange(v); if (v.e === 'exo') this.phase(v, 'base', 0); if (v.e !== 'base') { v.vend = 1; return true; } const q = this.S.smur; this.gain(this.valeurVehicule(v), 'primes', null, 'vente'); q.veh = q.veh.filter(a => a !== v); q.res.push(v.cr); q.res.sort((a, b) => b.x - a.x); this.emet('smur'); return true; },
  repSmur(v) { const S = this.S, r = S.rep, q = S.smur; this.rep(v); q.rep = (q.rep || 0) + S.rep - r; }, // ce que le service d'ambulances apporte à la réputation
  bilanSmur() { // chaque mois, la ville juge la qualité des secours : peu d'appels manqués, patients en bon état
    const q = this.S.smur; if (!q) return; const a = q.mois0 || { prim: 0, rates: 0, sante: 0 }, n = q.st.prim - a.prim, m = q.st.rates - a.rates; q.mois0 = { prim: q.st.prim, rates: q.st.rates, sante: q.st.sante };
    if (n > 2) { const part = n / (n + m), etat = (q.st.sante - a.sante) / n / 100, v = borne((part * .6 + etat * .4 - .35) * 34, 0, 16) * Math.min(1, n / 7); this.repSmur(v); } q.repm = q.rep || 0; q.rep = 0; this.moisDuree(); this.emet('bilansmur', q.repm);
  },
  equipages() { const q = this.S.smur; return q ? q.veh.reduce((t, v) => t + this.modele(v).mois, 0) : 0; },
  refaireSmur() { // le garage occupe le trottoir : on écarte les passants avant de recalculer les chemins
    for (const a of [...this.S.pat, ...this.S.staff]) if (a.z >= 37 && a.x < 20) { a.z = 36.5; } this.refaire(); this.emet('smur'); this.emet('bati', null);
  },

  // --- Ce qu'un véhicule sait faire -----------------------------------------------
  trajet(v, l) {
    const L = LIEUX[l], m = this.modele(v), h = v.t === 'hel', mt = this.sait(v, 'mont'), dur = L.dur && !h && !m.tt && !v.eq.includes('pneus') && !mt, aide = 1 + .015 * (niveauEq(v.cr) - 1) + .03 * this.etoile(this.secteur(l));
    return (h ? L.vol : L.d) / m.v / aide * (v.eq.includes('gps') ? .85 : 1) * (dur ? 1.35 : 1) + (h ? 5 + (L.dur && !v.eq.includes('treuil') && !mt ? 4 : 0) : 2);
  },
  auSol(v) { return v.t === 'hel' && !this.modele(v).ifr && !v.eq.includes('instru') && this.S.t < this.S.smur.brume; },
  libre(v) { return (v.e === 'base' || v.e === 'exo') && !this.auSol(v); },
  apte(v, a) { return !this.modele(v).transp || a.k !== 'prim' || MALADIES[a.m].grav < .5; },
  soinDe(v, a) {
    const m = this.modele(v), M = MALADIES[a.m], enf = a.age < 16 || M.bebe, acc = a.acc || a.vic, dur = v.c && LIEUX[v.c.l].dur;
    return Math.min(1.4, (enf && m.ped ? 1 : m.soin) + .02 * (niveauEq(v.cr) - 1) + (enf && v.eq.includes('couveuse') ? .25 : 0) + (acc && v.eq.includes('coquille') ? .15 : 0) + (v.eq.includes('avis') ? .12 : 0) + (a.m === 'avc' && v.eq.includes('scan') ? .3 : 0)
      + (acc && this.sait(v, 'trauma') ? .25 : 0) + (!acc && !enf && this.sait(v, 'dom') ? .2 : 0) + (enf && this.sait(v, 'ped') ? .25 : 0) + (dur && this.sait(v, 'mont') ? .25 : 0));
  },
  presse(v, a) { return !!(MOTIFS[a.m] && MOTIFS[a.m][1]) && !(v.eq.includes('sang') && ['plaie', 'polytrau', 'peritonite'].includes(a.m)); }, // le bloc presse : mieux vaut rouler
  carburant(v, l) { return Math.round((v.t === 'hel' ? 420 + LIEUX[l].vol * 3 : 60 + LIEUX[l].d * .9) * (v.eq.includes('hybride') ? .5 : 1) * (this.sait(v, 'log') ? .6 : 1)); },
  dureeSoin(v, a) { return a.k === 'spe' ? SPECIALES[a.ty].dur : a.k === 'sort' ? 6 : (a.k === 'sec' ? 6 : a.k === 'gros' ? 10 : SOIN) / (.55 + .45 * this.modele(v).soin) / (v.eq.includes('respi') ? 1.4 : 1) / (a.k === 'gros' && this.S.smur.gros && this.S.smur.gros.pma ? 2 : 1); },
  forfait(v, a) {
    const d = LIEUX[a.l].d, h = v.t === 'hel', b = a.k === 'prim' || a.k === 'gros' ? (h ? 1500 + d * 6 : 520 + d * 5.2) : h ? 1150 + d * 5 : 430 + d * 4.6;
    return Math.round(b * 1.35 * MODES[this.S.mode].rev * this.modele(v).f * (a.vif ? 1.25 : 1) * (1 + .04 * this.etoile(this.secteur(a.l))) * ((a.k === 'sec' || a.k === 'sort') && this.sait(v, 'transf') ? 1.3 : 1));
  },
  saturees() { let u = 0, n = 0; for (const p of this.S.pieces) if (p.t === 'sau') { n += this.lay.get(p.id).n; u += p.q.length + p.po.filter(a => a).length; } return u > n * 1.6; },

  // --- Missions : prim (domicile, accident), sec (transfert vers nous), sort (transfert vers un autre hôpital) ----
  mission(k, m, l, o) { const M = MALADIES[m] || {}, age = M.enf ? alea(1, 15) : M.bebe ? alea(20, 41) : M.vieux ? alea(58, 90) : alea(6, 85), a = { id: this.nid(), k, m, l, t: this.S.t, exp: this.S.t + ATTENTE[k], s: alea(64, 88), age: Math.floor(age), f: Math.random() < .5 || !!M.bebe, ...o }; this.S.smur.app.push(a); this.emet('appel', a); return a; },
  lieuLibre(i) { const q = this.S.smur; return !q.app.some(a => a.l === i) && !q.veh.some(v => v.c && v.c.l === i) && !(q.gros && q.gros.l === i); },
  appel() {
    const l = this.poids(true), lib = LIEUX.map((a, i) => [i, a.p]).filter(([i]) => this.lieuLibre(i)); if (!l.length || !lib.length) return;
    const m = this.tirer(l), i = +this.tirer(lib), route = i === 10; return this.mission('prim', m, i, { acc: route ? (ACCIDENT[m] || 0) > .5 : Math.random() < (ACCIDENT[m] || 0) });
  },
  appelSecondaire() { // une structure voisine n'a pas ce qu'il faut, nous si
    const l = Object.entries(MALADIES).filter(([k, M]) => M.niv <= this.S.niv && this.connue(k) && M.soin.length && M.soin.every(t => this.nbPieces(t)) && M.soin.some(t => !['pharma', 'soins', 'psy'].includes(t))).map(([k, M]) => [k, M.w * (M.urg ? 1.3 : 1)]); if (!l.length) return;
    const src = SOURCES.filter(s => this.lieuLibre(s.l)); if (!src.length) return; const c = pris(src), m = this.tirer(c.vieux ? l.filter(([k]) => !MALADIES[k].enf && !MALADIES[k].bebe).concat([l[0]]) : l), M = MALADIES[m];
    return this.mission('sec', m, c.l, { nom: c.nom, s: M.urg ? alea(66, 86) : alea(82, 97), ...(c.vieux && !M.enf && !M.bebe ? { age: Math.floor(alea(70, 96)) } : {}) });
  },
  transfertSortant(p, raison) { // patient allongé que nous ne pouvons pas soigner : une de nos ambulances peut le conduire
    const S = this.S, q = S.smur, M = MALADIES[p.m]; if (!q || !q.veh.length || p.plan || p.gros || p.tentee || S.ferme || p.e === 'part' || q.app.filter(a => a.k === 'sort').length >= 3 || S.t < q.pros || q.ry.k === 0) return false;
    if (!(p.urg || p.couche || p.sante < 65 || p.age > 72 || M.grav >= .14)) return false; this.quitterFile(p); if (p.pp) this.quitterPoste(p);
    q.pros = S.t + MOIS / (1 + .5 * q.veh.length) * alea(.6, 1.3) / Math.max(.4, RYTHME[q.ry.k].x); p.e = 'quai'; p.couche = 1; p.raison = raison; p.pose = null; const n = q.app.filter(a => a.k === 'sort').length; this.aller(p, id([32, 38, 41][n], 37)); const c = pris(CIBLES);
    this.mission('sort', p.m, c.l, { nom: c.nom, p: p.id, s: p.sante, age: p.age, f: p.f, raison }); return true;
  },
  finSortant(a, ok) { const p = this.id.get(a.p); if (!p || p.e !== 'quai') return; if (ok) { this.S.st.transf++; this.S.transf[p.m] = (this.S.transf[p.m] || 0) + 1; p.e = 'sorti'; } else { p.tentee = 1; p.gl = 0; this.transferer(p, p.raison); } },
  envoyer(v, a) {
    const q = this.S.smur, S = this.S; if (!q || !v || !a || !this.libre(v) || !q.app.includes(a) || !this.apte(v, a)) return false; if (a.k === 'sort' && !this.id.get(a.p)) { q.app = q.app.filter(b => b !== a); return false; } q.app = q.app.filter(b => b !== a);
    a.vif = a.k === 'prim' && S.t - a.t < 8; if (a.vif) q.st.vif++; v.c = a; a.q = 0; v.vide = 0; this.gain(-this.carburant(v, a.l), 'smur', null, 'route');
    if (a.k === 'sort') { const p = this.id.get(a.p); this.phase(v, 'quai', 4); this.aller(p, v.t === 'hel' ? id(v.pl ? 0 : 1, v.pl ? 36 : 37) : id(34 + v.pl * 3, 38)); } else this.phase(v, 'aller', this.trajet(v, a.l)); if (a.ty === 'organe') a.lim = S.t + this.limite(a.l); this.emet('depart', v); return true;
  },
  phase(v, e, d, retard = 0) { v.e = e; v.t0 = this.S.t + retard; v.d = d; },
  partirVite(v) { if (v.e !== 'place' || (v.c.k !== 'prim' && v.c.k !== 'gros')) return false; this.retour(v); return true; }, // on charge et on roule
  retour(v) { this.phase(v, 'retour', this.trajet(v, v.c.l)); },

  // --- Déroulement ------------------------------------------------------------
  // Santé du patient : baisse avant l'équipe, remonte avec les soins, baisse moins vite s'il est stabilisé.
  pasSmur(dt) {
    const S = this.S, q = S.smur; if (!q) return; const md = MODES[S.mode].grav, actif = this.nbPieces('sau') && !S.ferme;
    if (S.t > q.meteo) { q.meteo = S.t + alea(1, 2.4) * MOIS; const s = this.saison(); if (Math.random() < (s === 3 || s === 2 ? .8 : .35)) { q.brume = S.t + alea(28, 50); if (q.veh.some(v => v.t === 'hel' && this.auSol(v))) this.log('mal', 'Brouillard : vos hélicoptères légers restent au sol', { x: 3, z: 38 }); } }
    if (actif && q.veh.length) {
      const place = q.app.length < 6 && S.pat.length < 190, R = this.pasRythme(), n = q.veh.length, f = dt / MOIS * R.x;
      if ((q.w1 -= f * 3.1 * n ** .7 * (.8 + .04 * S.niv) * (this.fait('samu') ? 1.1 : 1)) < 0) { q.w1 = alea(.55, 1.45); if (place && q.app.filter(a => a.k === 'prim').length < 4 && !(q.gros && Math.random() < .6)) this.appel(); }
      if ((q.w2 -= f * 1.25 * n ** .6) < 0) { q.w2 = alea(.6, 1.4); if (place && !q.gros && q.app.filter(a => a.k === 'sec').length < 2) this.appelSecondaire(); }
      if ((q.w3 -= dt / MOIS * .75) < 0 && q.ry.k < 2 && !q.gros) { q.w3 = alea(.7, 1.4); this.missionSpeciale(); }
      if (S.t > q.prochG && q.veh.length > 1 && !q.gros && !S.plan && !S.att) { q.prochG = S.t + alea(1.6, 3.4) * MOIS; if (!this.saturees()) this.proposerGros(); }
    }
    for (const a of q.app) if (a.k === 'prim' || (a.k === 'sec' && MALADIES[a.m].urg)) a.s = Math.max(14, a.s - MALADIES[a.m].grav * md * (a.k === 'prim' ? .42 : .12) * dt);
    if (q.app.some(a => S.t > a.exp)) { const l = q.app.filter(a => S.t > a.exp); q.app = q.app.filter(a => S.t <= a.exp); for (const a of l) { if (a.k === 'sort') this.finSortant(a, false); else if (a.k === 'prim') { q.st.rates++; if (q.veh.some(v => this.libre(v) && this.apte(v, a))) this.rep(-.3); } this.emet('rate', a); } }
    if (q.gros) this.pasGros(dt, md);
    if (q.auto && !(q.gros && q.gros.vic.some(x => x.e === 'attend'))) this.reguler(); // pendant une grande intervention, tout le monde y va d'abord
    for (const v of q.veh) if (v.e === 'exo') { if (S.t >= v.t0 + v.d) this.finExercice(v); } else if (v.c) this.pasVehicule(v, dt, md);
    if ((q.tg = (q.tg || 0) - dt) < 0) { q.tg = 2; this.suivreService(); }
    this.pasTransferts(actif);
  },
  reguler() { // la régulation automatique attend d'avoir fait le tri, puis envoie le véhicule le mieux placé
    const S = this.S, q = S.smur, plein = this.saturees(), rang = a => a.k === 'prim' ? 2 + MALADIES[a.m].grav : a.k === 'sort' ? 1 : 0;
    for (const a of [...q.app].sort((x, y) => rang(y) - rang(x))) {
      if (S.t - a.t < (a.k === 'prim' ? 9 : 14) || (plein && a.k !== 'sort' && a.k !== 'spe')) continue; if (a.k === 'spe') { const l = q.veh.filter(v => this.libre(v) && v.e !== 'exo' && this.tient(v, a)).sort((x, y) => (a.ty === 'organe' ? 0 : this.modele(x).soin - this.modele(y).soin) || this.trajet(x, a.l) - this.trajet(y, a.l)); if (l.length > (q.veh.length > 1 ? 1 : 0) || (l.length && S.t - a.t > 60)) { this.envoyer(l[0], a); return; } continue; } const L = LIEUX[a.l], M = this;
      const l = q.veh.filter(v => this.libre(v) && this.apte(v, a)).map(v => [M.trajet(v, a.l) + (v.t === 'hel' && L.d < 130 && !L.dur ? 60 : 0) + (a.k === 'prim' ? 0 : this.modele(v).soin * 25 + (v.t === 'hel' && L.d < 180 ? 90 : 0)), v]).sort((x, y) => x[0] - y[0])[0]; if (l) { this.envoyer(l[1], a); return; }
    }
  },
  pasVehicule(v, dt, md) {
    const S = this.S, q = S.smur, a = v.c, fin = S.t >= v.t0 + v.d, G = a.k === 'gros', M = G ? null : MALADIES[a.m] || {}, bord = G ? a.vic : [a], perte = x => G ? PERTE[x.g] : a.k === 'prim' ? M.grav * .42 : M.urg ? M.grav * .15 : 0;
    if (a.k === 'spe') return this.pasSpeciale(v, fin);
    if (v.e === 'quai') { const p = this.id.get(a.p); if (p && v.t === 'hel' && v.pl && !p.ch.length && p.x > -5.3) { p.gl = 1; p.x -= 1.8 * dt; p.z = 36.5; p.a = -Math.PI / 2; return; } if ((fin && (!p || !p.ch.length)) || S.t > v.t0 + 45) { this.finSortant(a, true); this.phase(v, 'aller', this.trajet(v, a.l)); } }
    else if (v.e === 'aller') { if (!G) a.s = Math.max(14, a.s - (a.k === 'sort' ? 0 : perte(a)) * md * dt); if (fin) { if (G) this.charger(v); else { if (a.k === 'prim') q.st.delai += S.t - a.t; } this.phase(v, 'place', this.dureeSoin(v, a)); if (G && !a.vic.length) this.renvoyer(v); this.emet('place', v); } }
    else if (v.e === 'place') {
      const k = dt / v.d; a.q = Math.min(1, a.q + k); for (const x of bord) { const soin = this.soinDe(v, x), lent = !G && this.presse(v, x); x.s = Math.min(98, x.s + k * (G ? 20 : 26) * soin * (lent ? .35 : 1) - (lent ? perte(x) * md * dt : 0)); }
      if (fin) { if (a.k === 'sort') { this.gain(this.forfait(v, a), 'secours', null, 'sort'); if (a.crit) this.critArrivee(a.crit); else this.repSmur(2.6); v.n++; q.st.n++; q.st.sort++; this.apprendre(v, 1, a.l); this.renvoyer(v); } else this.retour(v); }
    }
    else if (v.e === 'pma') { if (!q.gros) this.renvoyer(v); }
    else if (v.e === 'retour') { if (!v.vide) for (const x of bord) x.s = Math.max(10, x.s - perte(x) * md * (1 - .75 * a.q * Math.min(1, this.soinDe(v, x))) * dt); if (fin) { if (v.vide) this.phase(v, 'remise', 4); else this.deposer(v); } }
    else if (v.e === 'depot') { if (fin) this.phase(v, 'remise', (G ? 5 : v.eq.includes('desinf') ? 4 : REMISE) * (this.sait(v, 'log') ? .5 : 1)); }
    else if (v.e === 'remise' && fin) { v.c = null; v.vide = 0; this.phase(v, 'base', 0); this.auGarage(v); }
  },
  renvoyer(v) { v.vide = 1; this.retour(v); },
  quai(v, i = 0) { return v.t === 'hel' ? v.pl ? { x: -5.4, z: 36.5 + i * .3 } : { x: 1, z: 38.4 - i * .9 } : { x: 37.6 + v.pl * 3, z: 39.4 - i * .95 }; }, // où le brancard descend
  deposer(v) {
    const q = this.S.smur, a = v.c, G = a.k === 'gros'; this.phase(v, 'depot', DEPOT); v.n++; q.st.n++; this.repSmur(G ? 1 : a.k === 'sec' ? 2.2 : 1 + (a.vif ? .8 : 0) + 1.8 * a.q * Math.min(1, this.soinDe(v, a)));
    (G ? a.vic : [a]).forEach((x, i) => {
      const o = this.quai(v, i), M = MALADIES[x.m], direct = a.k === 'sec' && !M.urg; if (!G) { q.st[a.k]++; if (a.k === 'prim') { q.st.sante += x.s; if (x.s > 75) q.st.beau++; } } this.gain(this.forfait(v, a), 'secours', { x: o.x, z: o.z }, G ? 'gros' : a.k);
      if (G) x.e = 'hop'; this.arrivee(x.m, !direct, false, { x: o.x, z: o.z, sante: x.s, stabq: a.q * Math.min(1, this.soinDe(v, x)), pre: (a.k === 'sec' ? 45 : 0) + (v.eq.includes('echo') ? 20 : 0) + (v.eq.includes('scan') ? 35 : 0), smur: v.t, sm: a.k, vip: v.eq.includes('bilan') ? 1 : 0, age: x.age, f: x.f, ...(G ? { gros: x.id } : {}), ...(direct ? { couche: 1, cert: 100 } : {}) });
    }); this.apprendre(v, G ? 2 : a.k === 'prim' ? 1.5 : 1, a.l); this.emet('depot', v);
  },

  // --- Rythme de la ville : des périodes calmes, normales et chargées se succèdent -------------
  pasRythme() { const q = this.S.smur, y = q.ry; if (this.S.t > y.fin) { const k = y.k === 1 ? (y.der === 0 || (y.der !== 2 && Math.random() < .5) ? 2 : 0) : y.k === 2 ? 0 : 1; q.ry = this.periode(k, y.k); this.emet('rythme', k); } return RYTHME[q.ry.k]; },
  periode(k, der) { return { k, der, fin: this.S.t + alea(...RYTHME[k].d) }; },

  // --- Équipages ---------------------------------------------------------------------
  equipage(x) { return { nom: pris(NOMS), x, sp: [] }; },
  niveauEq(v) { return niveauEq(v.cr); },
  sait(v, k) { return !!v.cr && v.cr.sp.includes(k); },
  aChoisir(v) { return CHOIX.filter(n => niveauEq(v.cr) >= n).length > v.cr.sp.length; },
  specialiser(v, k) { if (!SPEQ[k] || !this.aChoisir(v) || this.sait(v, k)) return false; v.cr.sp.push(k); this.emet('bati', v); return true; },
  apprendre(v, x, l) { const q = this.S.smur, a = niveauEq(v.cr); v.cr.x += x; if (l !== undefined) { const s = this.secteur(l), e = this.etoile(s); q.sec[s]++; if (this.etoile(s) > e) this.emet('etoile', s); } if (niveauEq(v.cr) > a) this.emet('equipage', v, niveauEq(v.cr)); },
  meilleurEq() { return this.S.smur.veh.reduce((m, v) => Math.max(m, niveauEq(v.cr)), 0); },
  peutExercer(v) { return v.e === 'base' && !v.vend && this.S.t >= (v.ex || 0) && niveauEq(v.cr) < NIVEQ.length; },
  exercer(l) { l = l.filter(v => this.peutExercer(v)); if (!l.length || this.S.cash < EXO.prix * l.length) return false; for (const v of l) { this.gain(-EXO.prix, 'formation', null, 'exo'); this.phase(v, 'exo', EXO.d); } return true; }, // un appel peut les interrompre
  finExercice(v) { this.phase(v, 'base', 0); v.ex = this.S.t + MOIS * .8; this.S.smur.st.exo++; this.apprendre(v, EXO.xp); this.auGarage(v); },

  // --- Secteurs, grades et défis ----------------------------------------------------------
  secteur(l) { return SECTEURS.findIndex(s => s.l.includes(l)); },
  etoile(s) { const n = (this.S.smur.sec || [])[s] || 0; return ETOILES.filter(e => n >= e).length; },
  etoiles() { return SECTEURS.reduce((t, _, i) => t + this.etoile(i), 0); },
  grade() { return GRADES[this.S.smur.gr - 1]; },
  suivreService() { // passage de grade et défi du mois
    const S = this.S, q = S.smur, d = q.defi, g = this.grade();
    if (d && !d.ok && !DEFIS[d.k].fin && this.avanceDefi() >= d.n) this.gagnerDefi();
    if (g.but.length && g.but.every(([, n, f]) => f(q, this) >= n) && !S.att) { q.gr++; const p = 4000 * q.gr; this.gain(p, 'primes', null, 'grade'); this.repSmur(10); this.emet('grade', q.gr, p); }
  },
  avanceDefi() { const q = this.S.smur, d = q.defi; return Math.max(0, DEFIS[d.k].v(q, d) - d.b); },
  gagnerDefi() { const q = this.S.smur, d = q.defi; d.ok = 1; q.st.defis++; this.gain(d.prime, 'primes', null, 'defi'); this.repSmur(5); this.emet('defi', d); },
  nouveauDefi() { const S = this.S, q = S.smur, n = q.veh.length; if (q.gr < 2 || !n) { q.defi = null; return; } const k = pris(Object.keys(DEFIS).filter(k => k !== (q.defi && q.defi.k) && (!DEFIS[k].si || DEFIS[k].si(q)))), d = { k, prime: 1500 + 1000 * q.gr }; if (k === 'sect') d.s = SECTEURS.map((_, i) => [q.sec[i] + Math.random(), i]).sort((a, b) => a[0] - b[0])[Math.random() < .7 ? 0 : 1][1]; d.n = DEFIS[k].n(n); d.b = DEFIS[k].v(q, d); d.t0 = S.t; q.defi = d; },
  texteDefi(d) { return DEFIS[d.k].t(d.n, d); },
  moisDuree() { // dotation, puis nouveau défi
    const q = this.S.smur, d = q.defi, dot = q.veh.length ? this.grade().dot : 0; if (dot) this.gain(dot, 'secours', null, 'dot'); if (d && !d.ok && DEFIS[d.k].fin && this.avanceDefi() === 0 && this.S.t - d.t0 > MOIS * .8) this.gagnerDefi(); this.nouveauDefi();
  },
  initDuree() { // aussi pour les parties d'avant : les sorties déjà faites comptent pour les équipages, les secteurs et le grade
    const S = this.S, q = S.smur; q.res ||= []; q.w1 ??= .3; q.w2 ??= .8; q.w3 ??= .5; q.pros ??= S.t; q.ry ||= this.periode(1, 2); for (const v of q.veh) v.cr ||= this.equipage(Math.min(130, v.n * 1.1)); delete q.proch; delete q.proch2;
    if (!q.sec) { const p = SECTEURS.map(s => s.l.reduce((t, l) => t + LIEUX[l].p, 0)), T = p.reduce((a, b) => a + b, 0); q.sec = p.map(x => Math.round(q.st.n * .5 * x / T)); }
    if (!q.gr) { q.gr = 1; while (GRADES[q.gr - 1].but.length && GRADES[q.gr - 1].but.every(([, n, f]) => f(q, this) >= n)) q.gr++; } if (q.defi === undefined) this.nouveauDefi();
  },

  // --- Missions spéciales : proposées, jamais imposées -------------------------------------
  limite(l) { return LIEUX[l].d / 7.4 * 2 + 11 + (LIEUX[l].dur ? 3 : 0); }, // temps accordé pour rapporter un greffon
  tient(v, a) { return a.ty !== 'organe' || 2 * this.trajet(v, a.l) + SPECIALES.organe.dur <= this.limite(a.l); },
  missionSpeciale(ty) {
    const q = this.S.smur, t = Object.keys(SPECIALES).filter(k => SPECIALES[k].grade <= q.gr && (k !== 'renfort' || q.veh.length > 2)); if (!ty && (!t.length || q.app.some(a => a.k === 'spe') || q.veh.some(v => v.c && v.c.k === 'spe'))) return;
    ty ||= pris(t); const l = SPECIALES[ty].l.filter(([, l]) => this.lieuLibre(l) && (ty !== 'organe' || q.veh.some(v => this.tient(v, { ty, l })))).sort((a, b) => q.sec[this.secteur(a[1])] - q.sec[this.secteur(b[1])]); if (!l.length) return; const [nom, i] = Math.random() < .5 ? l[0] : pris(l); return this.mission('spe', null, i, { ty, nom }); // plutôt dans un secteur mal connu
  },
  payeSpeciale(v, a) { return Math.round(SPECIALES[a.ty].prix * MODES[this.S.mode].rev * (.7 + .3 * this.modele(v).f) * (1 + .06 * this.S.smur.gr) / 50) * 50; },
  pasSpeciale(v, fin) {
    const S = this.S, q = S.smur, a = v.c; if (!fin) { if (v.e === 'place') a.q = (S.t - v.t0) / v.d; return; }
    const bilan = (ok, txt, c) => { v.n++; q.st.n++; if (ok) q.st.spe++; if (c) this.gain(c, 'secours', null, 'spe'); this.repSmur(ok ? 5 : -1); this.apprendre(v, ok ? 2.5 : 1, a.l); this.log(ok ? 'bon' : 'mal', txt, this.quai(v)); };
    if (v.e === 'aller') { this.phase(v, 'place', this.dureeSoin(v, a)); this.emet('place', v); }
    else if (v.e === 'place') { if (a.ty !== 'organe') { const inc = a.ty === 'even' && Math.random() < .45; bilan(true, a.ty === 'renfort' ? 'Renfort terminé, la région vous remercie' : `${a.nom} : ${inc ? 'un malaise soigné sur place' : 'tout s’est bien passé'}`, this.payeSpeciale(v, a) + (inc ? 1200 : 0)); this.renvoyer(v); } else this.retour(v); }
    else if (v.e === 'retour') { if (v.vide) this.phase(v, 'remise', 4); else { const ok = S.t <= a.lim + .3; this.phase(v, 'depot', 3); bilan(ok, ok ? a.nom + ' livré à temps, la greffe peut commencer' : a.nom + ' : arrivé trop tard pour la greffe', ok ? this.payeSpeciale(v, a) : 900); } }
    else if (v.e === 'depot') this.phase(v, 'remise', 5);
    else if (v.e === 'remise') { v.c = null; v.vide = 0; this.phase(v, 'base', 0); this.auGarage(v); }
  },

  // --- Grandes interventions -------------------------------------------------------
  proposerGros(id0) {
    const S = this.S, q = S.smur, s = this.saison(), ok = k => this.connue(k) && MALADIES[k].niv <= S.niv && MALADIES[k].soin.every(t => this.nbPieces(t)), l = GROS.filter(g => (id0 ? g.id === id0 : g.niv <= S.niv && (g.sais === undefined || g.sais === s) && g.id !== q.dernier) && g.mal.filter(ok).length > 1 && !q.veh.some(v => v.c && v.c.l === g.l)); if (!l.length) return false;
    const g = pris(l), cap = q.veh.reduce((t, v) => t + this.modele(v).cap, 0), amp = this.ampleur(q), n = Math.round(borne(Math.min(cap, 12) * alea(...D.AMPLEURS[amp].gr) * g.x, 4 + amp, 40)), mal = g.mal.filter(ok); q.dernier = g.id;
    S.att = { type: 'gros', id: g.id, amp, n, tours: n / cap, mal: this.victimes(mal, n), prime: Math.round((900 + S.niv * 200) * n / 100) * 100 }; this.emet('attente', S.att); return true;
  },
  lancerGros(A) {
    const S = this.S, q = S.smur, g = GROS.find(g => g.id === A.id); q.app = q.app.filter(a => a.l !== g.l || (a.k === 'sort' && (this.finSortant(a, false), false)));
    q.gros = { id: g.id, nom: g.nom, l: g.l, n: A.n, prime: A.prime, t0: S.t, fin: S.t + 98 + A.n * 2 + Math.max(0, (A.tours || 0) - 2.4) * 45, pma: 0, tout: 0, vic: A.mal.map(m => { const M = MALADIES[m], g = M.grav >= .65 || (M.grav >= .35 && Math.random() < .3) ? 'r' : M.grav >= .35 ? 'o' : 'v'; return { id: this.nid(), m, g, s: g === 'r' ? alea(48, 64) : g === 'o' ? alea(58, 76) : alea(74, 92), e: 'attend', vic: 1, age: Math.floor(alea(9, 76)), f: Math.random() < .5 }; }) };
    this.emet('sirene');
  },
  victimesPour(v) { const g = this.S.smur.gros; if (!g) return []; return g.vic.filter(x => x.e === 'attend' && !(this.modele(v).transp && x.g === 'r')).sort((a, b) => a.s / { r: 1, o: .55, v: .25 }[a.g] - b.s / { r: 1, o: .55, v: .25 }[b.g]); }, // la plus pressée d'abord
  charger(v) { const l = this.victimesPour(v).slice(0, this.modele(v).cap); for (const x of l) x.e = 'bord'; v.c.vic = l; },
  envoyerGros(v, retard = 0) { const q = this.S.smur, g = q.gros; if (!g || !v || !this.libre(v) || !g.vic.some(x => x.e === 'attend')) return false; v.c = { k: 'gros', l: g.l, vic: [], q: 0, t: this.S.t }; v.vide = 0; this.phase(v, 'aller', this.trajet(v, g.l), retard); this.gain(-this.carburant(v, g.l), 'smur', null, 'route'); this.emet('depart', v); return true; },
  mobiliser() { const q = this.S.smur; let n = 0; if (!q.gros) return false; q.gros.tout = 1; for (const v of q.veh) if (this.envoyerGros(v, n * .9)) n++; return n > 0; }, // toute la flotte, avec renvoi automatique
  peutPma(v) { const g = this.S.smur.gros; return !!g && !g.pma && v.e === 'place' && v.c.k === 'gros' && this.modele(v).soin >= .7; },
  installerPma(v) { const g = this.S.smur.gros; if (!this.peutPma(v)) return false; for (const x of v.c.vic) x.e = 'attend'; v.c.vic = []; v.e = 'pma'; v.t0 = this.S.t; v.d = 1e9; g.pma = v.id; g.fin += 45; return true; },
  pasGros(dt, md) {
    const S = this.S, q = S.smur, g = q.gros, att = g.vic.filter(x => x.e === 'attend'), pma = g.pma && q.veh.some(v => v.id === g.pma && v.e === 'pma');
    for (const x of att) { x.s -= PERTE[x.g] * md * (pma ? .3 : 1) * dt; if (x.s <= (pma ? 6 : 10)) { x.e = 'perdu'; this.rep(-2.5); this.emet('perdu', x); } else if (S.t > g.fin) x.e = 'autre'; }
    if (att.length && (g.tout || q.auto)) { // renforts : pas plus de places en route que de victimes
      const enroute = q.veh.reduce((t, v) => t + (v.c && v.c.k === 'gros' && v.e === 'aller' ? this.modele(v).cap : 0), 0), lib = q.veh.filter(v => this.libre(v)), garde = !g.tout && q.veh.length > 4 ? 1 : 0; let r = att.length - enroute; for (const v of lib.slice(0, Math.max(0, lib.length - garde))) if (r > 0 && this.victimesPour(v).length && S.t + this.trajet(v, g.l) < g.fin) { if (this.envoyerGros(v, S.t - g.t0 < 3 ? (att.length - r) * .9 : 0)) r -= this.modele(v).cap; }
      if (q.auto && !g.pma && g.n > 5) { const v = q.veh.filter(v => this.peutPma(v)); if (v.length && q.veh.filter(v => v.c && v.c.k === 'gros').length > 2 && att.length > 2) this.installerPma(v[0]); }
    }
    if (!g.vic.some(x => x.e === 'attend' || x.e === 'bord') && g.pma) { g.pma = 0; for (const v of q.veh) if (v.e === 'pma') this.renvoyer(v); }
    if (!g.vic.some(x => ['attend', 'bord', 'hop'].includes(x.e)) || S.t > g.fin + 150) this.finGros();
  },
  suiviGros(p, ok) { const g = this.S.smur && this.S.smur.gros, x = g && g.vic.find(x => x.id === p.gros); if (x && x.e === 'hop') x.e = ok ? 'sauve' : 'perdu'; },
  finGros() {
    const S = this.S, q = S.smur, g = q.gros, c = e => g.vic.filter(x => x.e === e).length, ok = c('sauve') + c('hop'), part = ok / g.n, r = part >= .7 ? 2 : part >= .4 ? 1 : 0, prime = [0, .5, 1][r] * g.prime; q.gros = null; q.st.gros++; if (r) q.st.grosok++;
    for (const v of q.veh) if (v.e === 'pma') this.renvoyer(v); if (prime) this.gain(prime, 'primes', null, 'gros'); this.repSmur([-6, 12, 30][r]); this.emet('grosfin', { nom: g.nom, n: g.n, ok, perdus: c('perdu'), autres: c('autre'), prime, r });
  },

  // --- Hélistation : le SAMU régional confie des cas graves, et une partie des victimes d'un plan blanc.
  pasTransferts(actif) {
    const S = this.S, q = S.smur; if (!q.heli) return;
    if (!q.vis && actif && S.t > q.trans) { q.trans = S.t + alea(.45, .95) * MOIS; const l = this.poids(true).filter(([k]) => MALADIES[k].grav >= .5); if (S.t > q.brume && l.length && !this.saturees()) this.visite(this.tirer(l), false); }
    if (q.vis && !q.vis.ok && S.t > q.vis.t0 + POSE + .6) {
      const w = q.vis; w.ok = 1; q.st.trans++; const p = this.arrivee(w.m, true, w.plan, { x: 5.6, z: 38.4, sante: alea(56, 76), stabq: .8, pre: 14, smur: 'vis' }); if (!w.plan) { this.gain(Math.round(2100 * MODES[S.mode].rev), 'secours', { x: 4, z: 38 }, 'trans'); this.log('bon', 'Transfert héliporté : ' + MALADIES[w.m].nom.toLowerCase(), p); }
    }
    if (q.vis && S.t > q.vis.t0 + POSE * 2 + 6) q.vis = null;
  },
  visite(m, plan) { const q = this.S.smur; if (!q || !q.heli || q.vis) return false; q.vis = { m, plan, t0: this.S.t, ok: 0 }; this.emet('helico'); return true; },
});
R.SMUR = { RYTHME, SECTEURS, ETOILES, NIVEQ, CHOIX, EXO, SPEQ, SPECIALES, GRADES, HOP, LIEUX, MOTIFS, SOURCES, CIBLES, GROS, VEHICULES, MATERIEL, BASE, PLACES, HELI, ATTENTE, POSE, DEPOT, REMISE };
})(typeof window !== 'undefined' ? window : globalThis);
