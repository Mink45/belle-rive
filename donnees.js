// Contenu du jeu : pièces, maladies, recherches, objectifs, événements. Aucun affichage ici.
(function (R) {
'use strict';
const JOUR = 12, MOIS = 30 * JOUR; // durée d'un jour et d'un mois, en secondes de jeu

// Carte : colonnes x, lignes z. Le bâtiment est découpé en ailes à acheter.
const LARG = 60, PROF = 46;
const AILES = [
  { id: 1, nom: 'Bâtiment principal', x: 20, z: 21, w: 20, d: 14, prix: 0, niv: 1 },
  { id: 2, nom: 'Aile est', x: 40, z: 21, w: 14, d: 14, prix: 32000, niv: 2 },
  { id: 3, nom: 'Aile ouest', x: 6, z: 21, w: 14, d: 14, prix: 32000, niv: 2 },
  { id: 4, nom: 'Pavillon nord', x: 20, z: 9, w: 20, d: 12, prix: 58000, niv: 3 },
  { id: 5, nom: 'Pavillon nord-est', x: 40, z: 9, w: 14, d: 12, prix: 75000, niv: 3 },
  { id: 6, nom: 'Pavillon nord-ouest', x: 6, z: 9, w: 14, d: 12, prix: 110000, niv: 4 },
  { id: 7, nom: 'Institut central', x: 20, z: 0, w: 20, d: 9, prix: 220000, niv: 4 },
  { id: 8, nom: 'Institut est', x: 40, z: 0, w: 14, d: 9, prix: 300000, niv: 5 },
  { id: 9, nom: 'Institut ouest', x: 6, z: 0, w: 14, d: 9, prix: 300000, niv: 5 },
];
const ENTREE = [29, 30], ZE = 34; // colonnes de l'entrée principale, dernière ligne du bâtiment

const ROLES = {
  med: { nom: 'Médecin', pl: 'Médecins', base: 3300, par: 560, prime: 900, coul: 0xffffff },
  inf: { nom: 'Infirmier·ère', pl: 'Infirmiers', base: 1500, par: 220, prime: 450, coul: 0x2ba8a0 },
  acc: { nom: "Agent d'accueil", pl: 'Accueil', base: 1250, par: 110, prime: 300, coul: 0x2f4b8f },
  tec: { nom: 'Agent technique', pl: 'Technique', base: 1300, par: 130, prime: 300, coul: 0xe8883a },
};
const SPECS = {
  urg: { nom: 'Urgentiste', ic: 'sau', niv: 2 },
  img: { nom: 'Radiologue', ic: 'radio', rech: 'scanner' },
  chi: { nom: 'Chirurgien·ne', ic: 'bloc', rech: 'chirurgie' },
  car: { nom: 'Cardiologue', ic: 'cardio', rech: 'cardio' },
  psy: { nom: 'Psychiatre', ic: 'psy', rech: 'psychiatrie' },
  onc: { nom: 'Oncologue', ic: 'onco', rech: 'oncologie' },
  rch: { nom: 'Chercheur·se', ic: 'rech', niv: 2 },
};
const TRAITS = {
  rapide: { nom: 'Rapide', d: 'Travaille 15 % plus vite' },
  soigneux: { nom: 'Méticuleux', d: 'Moins d’erreurs de soin' },
  endurant: { nom: 'Endurant', d: 'Se fatigue moitié moins vite' },
  humain: { nom: 'À l’écoute', d: 'Les patients repartent plus satisfaits' },
  curieux: { nom: 'Curieux', d: 'Progresse deux fois plus vite' },
  raleur: { nom: 'Exigeant', d: 'Le moral baisse plus vite' },
  lent: { nom: 'Posé', d: 'Travaille 10 % moins vite' },
};

// staff : par = une personne pour N postes. t = durée de l'acte (s). min/max = [largeur, profondeur].
const PIECES = {
  accueil: { nom: 'Accueil', cat: 'base', prix: 1500, min: [3, 2], max: [6, 4], ouvert: 1, t: 2.6, tarif: 0, staff: [{ r: 'acc', par: 1 }], niv: 1, coul: 0x2f6f8f, d: 'Enregistre les patients et les oriente. En ligne contre un mur, ou en carré au milieu du hall. Un guichet par agent.' },
  consult: { nom: 'Consultation', cat: 'base', prix: 4000, min: [3, 3], max: [5, 5], t: 7.5, tarif: 190, staff: [{ r: 'med', par: 1 }], niv: 1, coul: 0x3f8fc4, d: 'Le médecin examine le patient et pose un premier diagnostic.' },
  pharma: { nom: 'Pharmacie', cat: 'soin', prix: 4500, min: [3, 3], max: [5, 4], t: 4.5, tarif: 170, staff: [{ r: 'inf', par: 1 }], niv: 1, coul: 0x3aa76d, d: 'Délivre les traitements médicamenteux.' },
  soins: { nom: 'Salle de soins', cat: 'soin', prix: 5500, min: [3, 3], max: [6, 5], t: 8, tarif: 280, staff: [{ r: 'inf', par: 2 }], niv: 1, coul: 0x35a39b, d: 'Pansements, sutures, attelles, aérosols. Plus grande, elle accueille plus de lits.' },
  wc: { nom: 'Toilettes', cat: 'serv', prix: 1800, min: [2, 2], max: [4, 3], t: 4, tarif: 0, staff: [], niv: 1, coul: 0x7f93b0, d: 'Indispensables dès que l’attente s’allonge.' },
  repos: { nom: 'Salle de repos', cat: 'serv', prix: 3000, min: [3, 3], max: [6, 5], t: 0, tarif: 0, staff: [], niv: 1, coul: 0xd99a4e, d: 'Le personnel y récupère son énergie et son moral.' },
  labo: { nom: 'Laboratoire', cat: 'diag', prix: 8500, min: [3, 3], max: [5, 5], t: 6.5, tarif: 260, staff: [{ r: 'inf', par: 1 }], niv: 2, mach: 1, coul: 0x8b6fc0, d: 'Prises de sang et analyses biologiques.' },
  radio: { nom: 'Radiologie', cat: 'diag', prix: 12000, min: [4, 3], max: [5, 5], t: 7, tarif: 340, staff: [{ r: 'inf', par: 1 }], niv: 2, mach: 1, coul: 0x5a6fb8, d: 'Fractures et infections pulmonaires.' },
  platre: { nom: 'Orthopédie', cat: 'soin', prix: 7000, min: [3, 3], max: [6, 5], t: 9, tarif: 460, staff: [{ r: 'inf', par: 2 }], niv: 2, coul: 0xc9924a, d: 'Réduction des fractures, plâtres et attelles.' },
  sau: { nom: 'Urgences', cat: 'base', prix: 15000, min: [5, 4], max: [11, 5], t: 8, tarif: 480, staff: [{ r: 'med', aide: 'urg', par: 4 }, { r: 'inf', par: 3 }], niv: 2, coul: 0xd94f45, d: 'Stabilise les cas graves. Sa construction ouvre l’accès aux ambulances et aux plans blancs.' },
  hospi: { nom: 'Hospitalisation', cat: 'soin', prix: 10000, min: [4, 3], max: [12, 5], t: 24, tarif: 950, staff: [{ r: 'inf', par: 4 }], niv: 2, coul: 0x4f9fb5, d: 'Lits de surveillance et de traitement. Une grande chambre soigne plus de monde à la fois.' },
  medint: { nom: 'Médecine interne', cat: 'soin', prix: 26000, min: [4, 3], max: [10, 5], t: 14, tarif: 780, staff: [{ r: 'med', par: 5 }, { r: 'inf', par: 4 }], niv: 3, coul: 0x5f8f86, d: 'Pour les patients à suivre de près ou difficiles à diagnostiquer. Plusieurs examens sont faits au lit en une seule fois, sans retour en consultation.' },
  rech: { nom: 'Recherche', cat: 'serv', prix: 14000, min: [4, 4], max: [8, 5], t: 0, tarif: 0, staff: [{ r: 'med', spec: 'rch', par: 1 }], niv: 2, coul: 0x5b55b5, d: 'Les chercheurs mettent au point de nouveaux protocoles et équipements.' },
  form: { nom: 'Formation', cat: 'serv', prix: 9000, min: [4, 4], max: [6, 5], t: 0, tarif: 0, staff: [], niv: 3, coul: 0x9a7d45, d: 'Fait progresser le personnel et permet d’acquérir une spécialité.' },
  cafe: { nom: 'Cafétéria', cat: 'serv', prix: 7500, min: [4, 4], max: [8, 6], t: 7, tarif: 22, staff: [], niv: 3, coul: 0xb5694a, repas: 9, d: 'Les patients y passent quand l’attente est longue ou avant de rentrer, le personnel y reprend des forces. Plus elle est grande, plus elle a de places.' },
  cardio: { nom: 'Cardiologie', cat: 'diag', prix: 11000, min: [3, 3], max: [5, 5], t: 6.5, tarif: 320, staff: [{ r: 'med', aide: 'car', par: 1 }], rech: 'cardio', mach: 1, coul: 0xc95f7b, d: 'Électrocardiogramme et exploration du cœur.' },
  echo: { nom: 'Échographie', cat: 'diag', prix: 11500, min: [3, 3], max: [5, 5], t: 6.5, tarif: 340, staff: [{ r: 'med', aide: 'img', par: 1 }], rech: 'echographie', mach: 1, coul: 0x4f86b0, d: 'Examine les organes et suit les grossesses.' },
  scan: { nom: 'Scanner', cat: 'diag', prix: 42000, p0: 32000, min: [5, 4], max: [6, 5], t: 7, tarif: 620, staff: [{ r: 'med', spec: 'img', par: 1 }], rech: 'scanner', mach: 1, coul: 0x4a64a8, d: 'Diagnostic rapide des urgences et des lésions internes.' },
  irm: { nom: 'IRM', cat: 'diag', prix: 85000, p0: 52000, min: [5, 4], max: [6, 5], t: 9, tarif: 900, staff: [{ r: 'med', spec: 'img', par: 1 }], rech: 'irm', mach: 1, coul: 0x3d4f94, d: 'L’imagerie la plus fine : cerveau, articulations, tumeurs.' },
  bloc: { nom: 'Bloc opératoire', cat: 'soin', prix: 38000, min: [5, 5], max: [7, 6], t: 16, tarif: 3300, staff: [{ r: 'med', spec: 'chi', par: 1 }, { r: 'inf', par: 1 }], rech: 'chirurgie', mach: 1, coul: 0x2f9e8f, d: 'Interventions chirurgicales. Réclame un chirurgien et un infirmier.' },
  kine: { nom: 'Rééducation', cat: 'soin', prix: 9500, min: [4, 4], max: [8, 5], t: 13, tarif: 480, staff: [{ r: 'inf', par: 3 }], rech: 'reeducation', coul: 0x7fa650, d: 'Kinésithérapie après une opération, un AVC ou un traumatisme.' },
  psy: { nom: 'Psychiatrie', cat: 'soin', prix: 6500, min: [3, 3], max: [5, 5], t: 12, tarif: 420, staff: [{ r: 'med', spec: 'psy', par: 1 }], rech: 'psychiatrie', coul: 0xa77bb0, d: 'Consultations et suivi psychologique.' },
  cathe: { nom: 'Coronarographie', cat: 'soin', prix: 76000, p0: 46000, min: [5, 5], max: [6, 6], t: 13, tarif: 3000, staff: [{ r: 'med', spec: 'car', par: 1 }, { r: 'inf', par: 1 }], rech: 'angioplastie', mach: 1, coul: 0xb8405f, d: 'Débouche les artères du cœur en urgence.' },
  dialyse: { nom: 'Dialyse', cat: 'soin', prix: 30000, p0: 24000, min: [4, 3], max: [10, 5], t: 20, tarif: 1150, staff: [{ r: 'inf', par: 4 }], rech: 'nephrologie', mach: 1, coul: 0x5b84a0, d: 'Épure le sang des insuffisants rénaux.' },
  rea: { nom: 'Réanimation', cat: 'soin', prix: 62000, p0: 42000, min: [4, 4], max: [10, 5], t: 24, tarif: 2700, staff: [{ r: 'med', aide: 'urg', par: 5 }, { r: 'inf', par: 2 }], rech: 'reanimation', coul: 0xa83f3f, d: 'Soins intensifs : maintient en vie les patients les plus graves.' },
  mater: { nom: 'Maternité', cat: 'soin', prix: 34000, p0: 26000, min: [4, 4], max: [10, 5], t: 20, tarif: 1900, staff: [{ r: 'med', par: 4 }, { r: 'inf', par: 2 }], rech: 'maternite', coul: 0xd98aa5, d: 'Accouchements et suites de naissance.' },
  onco: { nom: 'Oncologie', cat: 'soin', prix: 68000, p0: 40000, min: [4, 4], max: [10, 5], t: 22, tarif: 1750, staff: [{ r: 'med', spec: 'onc', par: 5 }, { r: 'inf', par: 3 }], rech: 'oncologie', coul: 0x8a5a9a, d: 'Chimiothérapie, immunothérapie et thérapies ciblées.' },
};
const CATS = { base: 'Parcours', diag: 'Examens', soin: 'Soins', serv: 'Services', objet: 'Mobilier' };

// Mobilier de couloir. conf = confort diffusé autour.
const OBJETS = {
  banc: { nom: 'Banc', prix: 180, w: 2, d: 1, places: 2, conf: 1, d_: 'Deux places assises. L’attente passe mieux.' },
  plante: { nom: 'Plante', prix: 90, w: 1, d: 1, conf: 3, d_: 'Rend les lieux plus accueillants.' },
  distrib: { nom: 'Distributeur', prix: 900, w: 1, d: 1, conf: 1, soif: 1, tarif: 6, d_: 'Boissons et encas. Petit revenu.' },
  poubelle: { nom: 'Corbeille', prix: 60, w: 1, d: 1, conf: 0, prop: 1, d_: 'Deux fois moins de déchets autour.' },
  gel: { nom: 'Gel hydroalcoolique', prix: 250, w: 1, d: 1, conf: 0, hyg: 1, d_: 'Réduit les infections contractées sur place.' },
  ecran: { nom: 'Écran d’information', prix: 1200, w: 2, d: 1, conf: 4, niv: 2, d_: 'Occupe les patients dans les zones d’attente.' },
  aqua: { nom: 'Aquarium', prix: 2600, w: 2, d: 1, conf: 7, niv: 3, d_: 'Très apaisant, sur un large rayon.' },
  sculpt: { nom: 'Œuvre d’art', prix: 6000, w: 1, d: 1, conf: 9, niv: 4, d_: 'Le mécénat au service du bien-être.' },
};

// fac : part du diagnostic évidente à l'examen clinique. ex : examens utiles. soin : étapes. grav : santé perdue par seconde.
// sais : [printemps, été, automne, hiver]
const M = (nom, niv, w, fac, ex, soin, grav, plus) => Object.assign({ nom, niv, w, fac, ex, soin, grav, sais: [1, 1, 1, 1] }, plus);
const MALADIES = {
  rhino: M('Rhinopharyngite', 1, 10, 62, [], ['pharma'], .05, { sais: [1, .4, 1.4, 1.8], txt: 'Infection virale bénigne du nez et de la gorge.' }),
  grippe: M('Grippe saisonnière', 1, 7, 55, ['labo'], ['pharma'], .12, { sais: [.4, .1, 1, 3.2], txt: 'Fièvre, courbatures et fatigue. Très contagieuse en hiver.' }),
  angine: M('Angine', 1, 8, 60, [], ['pharma'], .06, { txt: 'Inflammation des amygdales, virale ou bactérienne.' }),
  gastro: M('Gastro-entérite', 1, 8, 55, ['labo'], ['pharma'], .14, { sale: 1, sais: [.8, .8, 1, 2], txt: 'Le principal risque est la déshydratation.' }),
  otite: M('Otite moyenne', 1, 6, 62, [], ['pharma'], .06, { enf: 1, txt: 'Fréquente chez le jeune enfant.' }),
  allergie: M('Rhinite allergique', 1, 6, 58, ['labo'], ['pharma'], .03, { sais: [3.2, 1.3, .5, .2], txt: 'Réaction aux pollens, surtout au printemps.' }),
  migraine: M('Migraine', 1, 5, 52, [], ['pharma'], .05, { txt: 'Maux de tête intenses, souvent d’un seul côté.' }),
  coupure: M('Plaie superficielle', 1, 8, 70, [], ['soins'], .1, { sais: [1, 1.5, 1, .8], txt: 'À nettoyer, suturer et protéger.' }),
  entorse: M('Entorse de cheville', 1, 7, 55, ['radio'], ['soins'], .03, { sais: [1.2, 1.4, 1, .9], txt: 'Ligaments étirés : attelle et repos.' }),
  brulure: M('Brûlure du 2ᵉ degré', 1, 4, 66, [], ['soins'], .13, { sais: [1, 1.8, .8, .8], txt: 'Refroidir, puis pansement stérile.' }),
  asthme: M('Crise d’asthme modérée', 1, 4, 60, ['radio'], ['soins'], .22, { sais: [1.8, .8, 1.3, 1], txt: 'Aérosol bronchodilatateur et surveillance.' }),
  cystite: M('Infection urinaire', 2, 5, 30, ['labo'], ['pharma'], .09, { txt: 'Confirmée par analyse d’urine.' }),
  anemie: M('Anémie', 2, 5, 12, ['labo'], ['pharma'], .06, { txt: 'Manque de fer ou de vitamines, visible à la prise de sang.' }),
  poignet: M('Fracture du poignet', 2, 7, 22, ['radio'], ['platre'], .06, { sais: [1, 1.1, 1, 1.7], txt: 'Chute sur la main. La radio guide la réduction.' }),
  tibia: M('Fracture du tibia', 2, 4, 25, ['radio'], ['platre'], .12, { sais: [1, 1, 1, 1.8], txt: 'Immobilisation de six à douze semaines.' }),
  pneumo: M('Pneumonie', 2, 5, 15, ['radio', 'labo'], ['hospi'], .24, { sais: [.8, .3, 1.2, 2.2], txt: 'Infection des poumons, antibiotiques par perfusion.' }),
  pyelo: M('Pyélonéphrite', 2, 4, 15, ['labo', 'echo'], ['hospi'], .22, { txt: 'Infection du rein, à traiter sans tarder.' }),
  // Urgences accessibles dès l'ouverture du service
  deshy: M('Déshydratation sévère', 2, 5, 40, ['labo'], ['hospi'], .42, { urg: 1, sais: [.6, 3.5, .5, .6], txt: 'Réhydratation par perfusion.' }),
  anaph: M('Choc anaphylactique', 2, 4, 90, [], [], .75, { urg: 1, sais: [1.8, 1.8, .7, .4], txt: 'Allergie grave : adrénaline immédiate.' }),
  asthmeg: M('Asthme aigu grave', 2, 4, 60, [], ['hospi'], .6, { urg: 1, txt: 'Détresse respiratoire, oxygène et corticoïdes.' }),
  plaie: M('Plaie profonde', 2, 5, 80, [], ['soins'], .5, { urg: 1, txt: 'Arrêter l’hémorragie, puis suturer.' }),
  trauma: M('Traumatisme d’un membre', 2, 6, 30, ['radio'], ['platre'], .38, { urg: 1, txt: 'Accident de la route ou du travail.' }),
  monox: M('Intoxication au CO', 2, 2, 50, ['labo'], ['hospi'], .62, { urg: 1, sais: [.5, 0, 1, 3], txt: 'Gaz invisible et inodore. Oxygène à haut débit.' }),
  // Débloquées par la recherche
  lithrenale: M('Calculs rénaux', 2, 5, 15, ['echo', 'scan'], ['hospi'], .16, { rech: 'echographie', txt: 'Douleur vive du flanc.' }),
  thyroide: M('Trouble thyroïdien', 2, 5, 8, ['labo', 'echo'], ['pharma'], .05, { rech: 'echographie', txt: 'La glande règle tout le métabolisme.' }),
  arythmie: M('Arythmie cardiaque', 2, 5, 12, ['cardio'], ['pharma'], .16, { rech: 'cardio', txt: 'Rythme irrégulier, repéré à l’ECG.' }),
  inscard: M('Insuffisance cardiaque', 2, 4, 10, ['cardio', 'radio'], ['hospi'], .26, { rech: 'cardio', vieux: 1, txt: 'Le cœur peine à pomper assez de sang.' }),
  anxiete: M('Trouble anxieux', 2, 6, 58, [], ['psy'], .03, { rech: 'psychiatrie', txt: 'Écoute, thérapie et parfois médicaments.' }),
  depression: M('Dépression', 2, 5, 55, [], ['psy'], .06, { rech: 'psychiatrie', sais: [.9, .7, 1.2, 1.5], txt: 'Une maladie fréquente, qui se soigne.' }),
  appendi: M('Appendicite', 3, 6, 22, ['echo', 'labo'], ['bloc', 'hospi'], .34, { rech: 'chirurgie', txt: 'À opérer avant la perforation.' }),
  hernie: M('Hernie inguinale', 3, 5, 50, ['echo'], ['bloc'], .06, { rech: 'chirurgie', txt: 'Opération programmée courante.' }),
  peritonite: M('Péritonite', 3, 3, 25, ['scan', 'echo'], ['bloc', 'hospi'], .7, { rech: 'chirurgie', urg: 1, txt: 'Infection de l’abdomen, à opérer en urgence.' }),
  lombo: M('Lombosciatique', 3, 5, 40, ['irm', 'radio'], ['kine'], .04, { rech: 'reeducation', txt: 'Nerf comprimé : mouvement et renforcement.' }),
  hanche: M('Prothèse de hanche', 3, 4, 20, ['radio'], ['bloc', 'kine'], .08, { rech: 'reeducation', req: 'chirurgie', vieux: 1, txt: 'Remplacer l’articulation, puis remarcher.' }),
  embolie: M('Embolie pulmonaire', 3, 3, 10, ['scan'], ['hospi'], .55, { rech: 'scanner', urg: 1, txt: 'Un caillot bloque une artère du poumon.' }),
  diverti: M('Diverticulite', 3, 5, 12, ['scan', 'labo'], ['hospi'], .2, { rech: 'scanner', txt: 'Inflammation du côlon, confirmée au scanner.' }),
  naissance: M('Accouchement', 3, 7, 60, ['echo'], ['mater'], .05, { rech: 'maternite', bebe: 1, txt: 'Une belle journée qui commence.' }),
  naisurg: M('Accouchement urgent', 3, 3, 90, [], ['mater'], .4, { rech: 'maternite', urg: 1, bebe: 1, txt: 'Bébé n’attendra pas.' }),
  tubercu: M('Tuberculose', 3, 3, 8, ['radio', 'labo'], ['hospi'], .18, { rech: 'infectiologie', txt: 'Isolement et antibiothérapie longue.' }),
  palu: M('Paludisme', 3, 3, 10, ['labo'], ['hospi'], .3, { rech: 'infectiologie', sais: [.8, 1.6, 1.2, .8], txt: 'Au retour d’un voyage en zone tropicale.' }),
  mening: M('Méningite bactérienne', 3, 3, 30, ['labo'], ['hospi'], .8, { rech: 'infectiologie', urg: 1, enf: 1, txt: 'Chaque minute compte.' }),
  renale: M('Insuffisance rénale', 3, 6, 10, ['labo', 'echo'], ['dialyse'], .15, { rech: 'nephrologie', txt: 'La dialyse remplace la fonction des reins.' }),
  infarctus: M('Infarctus du myocarde', 4, 5, 35, ['cardio'], ['cathe', 'hospi'], .8, { rech: 'angioplastie', urg: 1, vieux: 1, txt: 'Rouvrir l’artère au plus vite.' }),
  angor: M('Angine de poitrine', 4, 5, 15, ['cardio', 'labo'], ['cathe'], .2, { rech: 'angioplastie', vieux: 1, txt: 'Artères du cœur rétrécies.' }),
  septi: M('Septicémie', 4, 3, 20, ['labo'], ['rea', 'hospi'], .8, { rech: 'reanimation', urg: 1, txt: 'Infection généralisée du sang.' }),
  polytrau: M('Polytraumatisme', 4, 4, 20, ['scan', 'radio'], ['bloc', 'rea'], .85, { rech: 'reanimation', req: 'chirurgie', urg: 1, txt: 'Lésions multiples après un accident grave.' }),
  ligament: M('Rupture des ligaments croisés', 4, 5, 15, ['irm'], ['bloc', 'kine'], .04, { rech: 'irm', req: 'reeducation', txt: 'Blessure de sport, reconstruite au bloc.' }),
  epilepsie: M('Épilepsie', 4, 4, 12, ['irm', 'scan'], ['pharma'], .16, { rech: 'irm', txt: 'L’IRM recherche le foyer des crises.' }),
  avc: M('AVC', 4, 5, 25, ['scan', 'irm'], ['hospi', 'kine'], .82, { rech: 'neuro', urg: 1, vieux: 1, txt: 'Dissoudre le caillot avant les lésions définitives.' }),
  sep: M('Sclérose en plaques', 5, 4, 6, ['irm', 'labo'], ['hospi'], .08, { rech: 'neuro', txt: 'Traitement de fond et suivi au long cours.' }),
  sein: M('Cancer du sein', 5, 5, 10, ['irm', 'echo', 'labo'], ['bloc', 'onco'], .12, { rech: 'oncologie', txt: 'Plus de neuf guérisons sur dix si détecté tôt.' }),
  lymphome: M('Lymphome', 5, 4, 6, ['scan', 'labo'], ['onco'], .18, { rech: 'oncologie', txt: 'Cancer du système lymphatique.' }),
  leucemie: M('Leucémie', 5, 3, 6, ['labo'], ['onco', 'hospi'], .22, { rech: 'precision', enf: 1, txt: 'Cellules immunitaires reprogrammées contre la maladie.' }),
  muco: M('Mucoviscidose', 5, 3, 8, ['labo', 'scan'], ['onco'], .14, { rech: 'precision', enf: 1, txt: 'Thérapie ciblée selon la mutation du patient.' }),
};

const RECHERCHES = {
  echographie: { nom: 'Échographie', br: 'Examens', cout: 170, niv: 2, pre: [], piece: 'echo', d: 'Des images sans rayons. Ouvre deux nouvelles maladies.' },
  scanner: { nom: 'Scanner', br: 'Examens', cout: 420, niv: 3, pre: ['echographie'], piece: 'scan', d: 'Imagerie 3D rapide, précieuse aux urgences.' },
  irm: { nom: 'IRM', br: 'Examens', cout: 750, niv: 4, pre: ['scanner'], piece: 'irm', d: 'Cerveau, articulations et tissus mous.' },
  infectiologie: { nom: 'Infectiologie', br: 'Examens', cout: 330, niv: 3, pre: [], d: 'Paludisme, tuberculose et méningites pris en charge.' },
  precision: { nom: 'Médecine de précision', br: 'Examens', cout: 1500, niv: 5, pre: ['oncologie', 'irm'], d: 'Thérapies géniques pour leucémies et maladies rares.' },
  chirurgie: { nom: 'Chirurgie générale', br: 'Soins', cout: 380, niv: 3, pre: ['echographie'], piece: 'bloc', d: 'Appendicites, hernies et péritonites opérées sur place.' },
  reeducation: { nom: 'Rééducation', br: 'Soins', cout: 260, niv: 3, pre: [], piece: 'kine', d: 'Kinésithérapie, puis prothèses de hanche avec le bloc.' },
  reanimation: { nom: 'Réanimation', br: 'Soins', cout: 700, niv: 4, pre: ['chirurgie'], piece: 'rea', d: 'Septicémies et polytraumatismes.' },
  maternite: { nom: 'Maternité', br: 'Soins', cout: 450, niv: 3, pre: ['echographie'], piece: 'mater', d: 'Accueillir les naissances.' },
  oncologie: { nom: 'Oncologie', br: 'Soins', cout: 1100, niv: 5, pre: ['scanner', 'chirurgie'], piece: 'onco', d: 'Chimiothérapie et immunothérapie.' },
  cardio: { nom: 'Cardiologie', br: 'Spécialités', cout: 200, niv: 2, pre: [], piece: 'cardio', d: 'ECG, arythmies et insuffisance cardiaque.' },
  psychiatrie: { nom: 'Santé mentale', br: 'Spécialités', cout: 180, niv: 2, pre: [], piece: 'psy', d: 'Anxiété et dépression.' },
  nephrologie: { nom: 'Néphrologie', br: 'Spécialités', cout: 420, niv: 3, pre: ['echographie'], piece: 'dialyse', d: 'Dialyse des insuffisants rénaux.' },
  angioplastie: { nom: 'Angioplastie', br: 'Spécialités', cout: 720, niv: 4, pre: ['cardio', 'chirurgie'], piece: 'cathe', d: 'Infarctus pris en charge sur place.' },
  neuro: { nom: 'Neurovasculaire', br: 'Spécialités', cout: 950, niv: 4, pre: ['scanner', 'reeducation'], d: 'AVC et sclérose en plaques.' },
  dossier: { nom: 'Dossier informatisé', br: 'Organisation', cout: 150, niv: 2, pre: [], d: 'Accueil et consultations 25 % plus rapides.' },
  hygiene: { nom: 'Protocole d’hygiène', br: 'Organisation', cout: 200, niv: 2, pre: [], d: 'Deux fois moins de saleté et d’infections.' },
  equip2: { nom: 'Équipement niveau 2', br: 'Organisation', cout: 300, niv: 3, pre: ['dossier'], d: 'Permet de moderniser les pièces : plus rapides, plus fiables, ouvertes à des équipements avancés.' },
  ergonomie: { nom: 'Qualité de vie au travail', br: 'Organisation', cout: 320, niv: 3, pre: ['hygiene'], d: 'Le personnel se fatigue 30 % moins vite.' },
  samu: { nom: 'Régulation SAMU', br: 'Organisation', cout: 420, niv: 3, pre: ['dossier'], d: 'Patients d’urgence plus stables à l’arrivée, plans blancs 40 % plus longs, plus d’appels pour vos ambulances.' },
  heliporte: { nom: 'Secours héliporté', br: 'Organisation', cout: 560, niv: 4, pre: ['samu'], d: 'Permet d’acheter votre propre hélicoptère, une fois l’hélistation construite.' },
  predictif: { nom: 'Maintenance prédictive', br: 'Organisation', cout: 480, niv: 4, pre: ['equip2'], d: 'Les machines s’usent deux fois moins vite.' },
  ambulatoire: { nom: 'Chirurgie ambulatoire', br: 'Organisation', cout: 700, niv: 4, pre: ['chirurgie', 'equip2'], d: 'Hospitalisations 35 % plus courtes.' },
  equip3: { nom: 'Équipement niveau 3', br: 'Organisation', cout: 1000, niv: 5, pre: ['equip2', 'predictif'], d: 'Ouvre le niveau 3 : pièces 40 % plus rapides qu’au départ, soins plus sûrs, tarifs relevés de 8 %, et un nouvel équipement pour chacune.' },
};

// Certifications. f(G) renvoie [fait, total].
const c1 = (G, t) => [G.nbPieces(t) ? 1 : 0, 1];
const NIVEAUX = [
  { nom: 'Centre de santé', but: [
    { t: 'Construire un accueil', f: G => c1(G, 'accueil'), go: 'accueil' },
    { t: 'Construire une consultation', f: G => c1(G, 'consult'), go: 'consult' },
    { t: 'Construire une pharmacie', f: G => c1(G, 'pharma'), go: 'pharma' },
    { t: 'Construire une salle de soins', f: G => c1(G, 'soins'), go: 'soins' },
    { t: 'Guérir 10 patients', f: G => [G.S.st.gueris, 10] } ], prime: 12000 },
  { nom: 'Clinique de quartier', but: [
    { t: 'Construire laboratoire et radiologie', f: G => [c1(G, 'labo')[0] + c1(G, 'radio')[0], 2], go: 'labo' },
    { t: 'Ouvrir les urgences', f: G => c1(G, 'sau'), go: 'sau' },
    { t: 'Terminer une recherche', f: G => [G.S.rech.faits.length, 1], go: 'rech' },
    { t: 'Guérir 60 patients', f: G => [G.S.st.gueris, 60] },
    { t: 'Atteindre 300 de réputation', f: G => [Math.floor(G.S.rep), 300] } ], prime: 25000 },
  { nom: 'Centre hospitalier', but: [
    { t: 'Acheter une nouvelle aile', f: G => [G.S.ailes.length - 1, 1] },
    { t: 'Réussir un plan blanc', f: G => [G.S.st.plansOk, 1] },
    { t: 'Terminer 5 recherches', f: G => [G.S.rech.faits.length, 5] },
    { t: 'Guérir 180 patients', f: G => [G.S.st.gueris, 180] },
    { t: 'Atteindre 420 de réputation', f: G => [Math.floor(G.S.rep), 420] } ], prime: 45000 },
  { nom: 'Hôpital général', but: [
    { t: 'Réaliser 15 opérations', f: G => [G.S.st.actes.bloc || 0, 15] },
    { t: 'Terminer 10 recherches', f: G => [G.S.rech.faits.length, 10] },
    { t: 'Sauver 30 urgences', f: G => [G.S.st.urgOk, 30] },
    { t: 'Guérir 420 patients', f: G => [G.S.st.gueris, 420] },
    { t: 'Atteindre 560 de réputation', f: G => [Math.floor(G.S.rep), 560] } ], prime: 80000 },
  { nom: 'Centre hospitalier régional', but: [
    { t: 'Posséder 6 ailes', f: G => [G.S.ailes.length, 6] },
    { t: 'Terminer 17 recherches', f: G => [G.S.rech.faits.length, 17] },
    { t: 'Sauver 90 urgences', f: G => [G.S.st.urgOk, 90] },
    { t: 'Guérir 900 patients', f: G => [G.S.st.gueris, 900] },
    { t: 'Atteindre 700 de réputation', f: G => [Math.floor(G.S.rep), 700] } ], prime: 150000 },
  { nom: 'Centre hospitalier universitaire', but: [
    { t: 'Terminer toutes les recherches', f: G => [G.S.rech.faits.length, Object.keys(RECHERCHES).length] },
    { t: 'Guérir 1 800 patients', f: G => [G.S.st.gueris, 1800] },
    { t: 'Atteindre 850 de réputation', f: G => [Math.floor(G.S.rep), 850] } ], prime: 300000, fin: 1 },
];

// Ampleur d'un plan blanc ou d'une grande intervention : p, fréquence ; pl, par rapport à un plan blanc habituel ; gr, victimes par place dans la flotte
const AMPLEURS = [{ nom: 'Ampleur limitée', p: 34, pl: [.5, .8], gr: [.45, .9] }, { nom: 'Ampleur importante', p: 36, pl: [.95, 1.25], gr: [1, 1.7] }, { nom: 'Grande ampleur', p: 21, pl: [1.45, 1.85], gr: [1.9, 2.6] }, { nom: 'Catastrophe exceptionnelle', p: 9, pl: [2.1, 2.6], gr: [2.9, 3.8], niv: 4 }];
const PLANS = [ // afflux massifs : maladies possibles selon ce que l'hôpital sait traiter
  { nom: 'Collision d’autocars', d: 'Un autocar s’est couché sur la départementale.', mal: ['trauma', 'plaie', 'polytrau'], niv: 2 },
  { nom: 'Incendie d’immeuble', d: 'Les pompiers évacuent un immeuble du centre-ville.', mal: ['monox', 'plaie', 'asthmeg'], niv: 2 },
  { nom: 'Coup de chaleur au festival', d: 'Le concert a tourné au malaise collectif.', mal: ['deshy', 'anaph'], niv: 2, sais: 1 },
  { nom: 'Accident sur un chantier', d: 'Un échafaudage s’est effondré.', mal: ['trauma', 'plaie', 'polytrau'], niv: 2 },
  { nom: 'Fuite de gaz dans une école', d: 'Élèves et enseignants sont incommodés.', mal: ['monox', 'asthmeg'], niv: 2 },
  { nom: 'Carambolage dans le brouillard', d: 'Les voitures se sont percutées les unes après les autres.', mal: ['trauma', 'polytrau', 'plaie'], niv: 4, gros: 1 },
  { nom: 'Vague de froid', d: 'Le SAMU transfère des patients fragiles.', mal: ['infarctus', 'avc', 'asthmeg', 'monox'], niv: 4, sais: 3 },
];

// Dilemmes : chaque choix renvoie un court résultat affiché au joueur.
const EVENEMENTS = [
  { id: 'don', niv: 1, t: 'Un don inattendu', d: 'Un ancien patient souhaite remercier l’équipe.', ch: [
    { t: 'Investir dans l’établissement', s: '+6 000 €', f: G => { G.gain(6000, 'primes'); } },
    { t: 'Le partager avec le personnel', s: 'Moral en hausse', f: G => { G.moral(18); } } ] },
  { id: 'presse', niv: 1, t: 'Une journaliste à l’accueil', d: 'Elle prépare un reportage sur l’attente dans les hôpitaux.', ch: [
    { t: 'Ouvrir les portes', s: 'Selon la satisfaction des patients', f: G => { const b = G.satisf() > 60; G.rep(b ? 25 : -20); return b ? 'Le reportage salue votre équipe. +25 de réputation' : 'Les images de files d’attente font mauvais effet. −20 de réputation'; } },
    { t: 'Décliner poliment', s: 'Aucun effet', f: () => {} } ] },
  { id: 'inspection', niv: 2, t: 'Visite de certification', d: 'Les experts examinent la propreté et l’état des machines.', ch: [
    { t: 'Les recevoir tout de suite', s: 'Selon l’hygiène', f: G => { const h = G.hygiene(); if (h > 80) { G.gain(9000, 'primes'); G.rep(15); return 'Hygiène exemplaire : +9 000 € et +15 de réputation'; } if (h > 55) { G.rep(4); return 'Résultat correct, quelques remarques. +4 de réputation'; } G.gain(-6000, 'divers'); G.rep(-22); return 'Hygiène insuffisante : −6 000 € et −22 de réputation'; } },
    { t: 'Payer un nettoyage complet avant', s: '−2 500 €, hygiène rétablie', f: G => { G.gain(-2500, 'divers'); G.toutNettoyer(); G.rep(8); return 'La visite se passe bien. +8 de réputation'; } } ] },
  { id: 'debauche', niv: 2, t: 'Concurrence', d: 'Une clinique privée approche vos soignants.', ch: [
    { t: 'Verser une prime à tous', s: '−300 € par personne', f: G => { G.gain(-300 * G.S.staff.length, 'salaires'); G.moral(15); } },
    { t: 'Miser sur l’esprit d’équipe', s: 'Moral en baisse', f: G => { G.moral(-12); } } ] },
  { id: 'coupure', niv: 2, t: 'Coupure de courant', d: 'Le groupe électrogène a tenu, mais les machines ont souffert.', ch: [
    { t: 'Faire venir un prestataire', s: '−4 000 €', f: G => { G.gain(-4000, 'entretien'); } },
    { t: 'Laisser notre équipe technique gérer', s: 'Usure des machines', f: G => { G.user(35); } } ] },
  { id: 'etude', niv: 2, t: 'Étude clinique', d: 'Une université propose un partenariat de recherche.', si: G => G.nbPieces('rech'), ch: [
    { t: 'Signer le partenariat', s: '−5 000 €, recherche accélérée', f: G => { G.gain(-5000, 'divers'); G.chercher(110); } },
    { t: 'Vendre nos données anonymisées', s: '+7 000 €, −15 de réputation', f: G => { G.gain(7000, 'primes'); G.rep(-15); } } ] },
  { id: 'stage', niv: 2, t: 'Étudiants en stage', d: 'La faculté cherche un terrain de stage pour ses externes.', ch: [
    { t: 'Les accueillir', s: 'Le personnel progresse, mais se fatigue', f: G => { for (const s of G.S.staff) { G.xp(s, 40); s.en = Math.max(20, s.en - 15); } G.rep(6); } },
    { t: 'Refuser cette année', s: 'Aucun effet', f: () => {} } ] },
  { id: 'elu', niv: 2, t: 'Le maire en visite', d: 'Il propose une subvention en échange d’une inauguration.', ch: [
    { t: 'Organiser la cérémonie', s: '+8 000 €, le personnel râle', f: G => { G.gain(8000, 'primes'); G.moral(-8); } },
    { t: 'Demander plutôt un soutien public', s: '+12 de réputation', f: G => { G.rep(12); } } ] },
  { id: 'epidemie', niv: 2, t: 'Épidémie de grippe', d: 'Les cabinets de ville sont débordés. Les malades affluent.', sais: 3, ch: [
    { t: 'Accueillir tout le monde', s: 'Beaucoup de patients pendant 15 jours', f: G => { G.vague('grippe', 15); G.rep(8); } },
    { t: 'Campagne de vaccination', s: '−3 500 €, +18 de réputation', f: G => { G.gain(-3500, 'divers'); G.rep(18); } } ] },
  { id: 'pollen', niv: 1, t: 'Alerte aux pollens', d: 'Le printemps est précoce cette année.', sais: 0, ch: [
    { t: 'Ouvrir des créneaux', s: 'Afflux d’allergies pendant 12 jours', f: G => { G.vague('allergie', 12); G.rep(4); } },
    { t: 'Garder le rythme habituel', s: 'Aucun effet', f: () => {} } ] },
  { id: 'fournisseur', niv: 3, t: 'Nouveau fournisseur', d: 'Un fabricant propose d’essayer son matériel de surveillance.', ch: [
    { t: 'Acheter le contrat d’entretien', s: '−7 000 €, machines remises à neuf', f: G => { G.gain(-7000, 'entretien'); G.user(-100); } },
    { t: 'Négocier un essai payé', s: '+4 000 €, usure légère', f: G => { G.gain(4000, 'primes'); G.user(12); } } ] },
  { id: 'benevoles', niv: 1, t: 'Association de bénévoles', d: 'Ils aimeraient animer les salles d’attente.', ch: [
    { t: 'Leur donner carte blanche', s: 'Les patients en attente se détendent', f: G => { for (const p of G.S.pat) p.pat = Math.min(100, p.pat + 35); G.rep(5); } },
    { t: 'Leur confier le ménage', s: 'Hygiène améliorée', f: G => { G.toutNettoyer(); } } ] },
  { id: 'greve', niv: 3, t: 'Préavis de grève', d: 'Les équipes demandent une revalorisation.', si: G => G.moralMoyen() < 62, ch: [
    { t: 'Augmenter tous les salaires de 4 %', s: 'Moral en forte hausse', f: G => { for (const s of G.S.staff) s.sal = Math.round(s.sal * 1.04 / 10) * 10; G.moral(28); } },
    { t: 'Tenir bon', s: 'Moral et réputation en baisse', f: G => { G.moral(-14); G.rep(-14); } } ] },
];

const PRENOMS = 'Camille Louise Jade Emma Alice Inès Léa Manon Chloé Zoé Lina Sarah Amina Fatou Yasmine Mei Hélène Sophie Claire Nathalie Isabelle Monique Odile Jeanne Louis Gabriel Jules Hugo Arthur Adam Lucas Paul Nathan Ethan Karim Mehdi Moussa Ibrahim Chen Diego Thomas Nicolas Julien Philippe Michel Bernard André Marcel Awa Noah Sacha Maël Rosalie Ambre Victor Simon Élise Margot Rayan Soren Anouk Youssef Clara Mathis Lucie Oscar'.split(' ');
const NOMS = 'Martin Bernard Dubois Moreau Laurent Simon Michel Lefèvre Leroy Roux Fournier Girard Bonnet Dupont Lambert Fontaine Rousseau Vincent Muller Faure Mercier Blanc Guérin Boyer Garnier Chevalier François Legrand Gauthier Garcia Perrin Robin Clément Morin Nicolas Henry Roussel Mathieu Benali Diallo Traoré Haddad Nguyen Cohen Silva Pereira Kowalski Rossi Lopez Marchand Dufour Blanchard Joly Rivière Lucas Brun Meyer Barbier Colin Aubert Picard Renaud Charpentier Lemoine'.split(' ');
const SAISONS = ['Printemps', 'Été', 'Automne', 'Hiver'];
const MOISN = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MODES = {
  calme: { nom: 'Détendu', d: 'Budget large, patients compréhensifs.', cash: 95000, pat: .65, grav: .7, rev: 1.12 },
  normal: { nom: 'Équilibré', d: 'L’expérience conseillée.', cash: 65000, pat: 1, grav: 1, rev: 1 },
  dur: { nom: 'Exigeant', d: 'Chaque euro et chaque minute comptent.', cash: 48000, pat: 1.25, grav: 1.25, rev: .92 },
};
// --- Équipements : chaque type de pièce a ses lignes, et chaque ligne plusieurs modèles, un seul installé à la fois.
// ligne : [nom, icône, forme au mur, modèles] ; modèle : [nom, prix (part du prix de la pièce), palier, effets]
// Un cinquième élément remplace le nombre d'étoiles demandé d'ordinaire : à 3, l'équipement s'ouvre dès que la pièce passe au niveau 3.
// palier 1, 2, 3 : niveau de la pièce, ou certification pour les pièces sans niveau. Effets, tous favorables :
// v vitesse, q qualité du soin ou du diagnostic, us usure évitée, tf recettes, cf satisfaction, eco consommables, cr cas critiques, sa santé rendue,
// pat impatience, fat fatigue de l'équipe, hy hygiène, rec récupération, mo moral
// Ce qu'apporte le niveau d'une pièce, équipements à part. v vitesse, q réussite des soins, d précision des consultations et des urgences, tf recettes, cf satisfaction
const PNIV = [{}, { v: 0 }, { v: .15, q: .03, d: .01 }, { v: .4, q: .07, d: .04, tf: .08, cf: 4 }];
const MACH = (a, b) => ['Maintenance', 'outil', 'boite', [[a, .1, 1, { us: .5 }], [b, .2, 2, { us: .7 }]]];
const EQUIP = {
  accueil: {
    borne: ['Enregistrement', 'ecran', 'ecran', [['Lecteur de cartes de santé', .24, 1, { v: .11 }], ['Borne d’enregistrement', .56, 2, { v: .22 }], ['Préadmission en ligne', .88, 3, { v: .35 }]]],
    appel: ['Appel des patients', 'sablier', 'ecran', [['Écran d’appel', .24, 1, { pat: .12 }], ['Tickets et attente estimée', .48, 2, { pat: .22, cf: 2 }], ['Appel sur téléphone', .72, 3, { pat: .35, cf: 4 }]]],
    poste: ['Poste de travail', 'repos', 'boite', [['Siège ergonomique', .16, 1, { fat: .25 }], ['Casque et double écran', .32, 1, { v: .08, fat: .2 }]]],
    comptoir: ['Comptoir', 'coeur', 'boite', [['Comptoir abaissé, accessible à tous', .16, 1, { cf: 2 }], ['Boucle magnétique et vitrage discret', .32, 1, { cf: 4 }], ['Traduction instantanée et téléassistance', .4, 3, { cf: 6, v: .13 }, 3]]],
  },
  consult: {
    exam: ['Matériel d’examen', 'consult', 'boite', [['Tensiomètre et otoscope', .12, 1, { q: .02 }], ['Dermatoscope numérique', .24, 1, { q: .035 }], ['Échographe de poche', .48, 2, { q: .06 }], ['Plateau d’examens du cabinet', .5, 3, { q: .09, tf: .08 }, 3]]],
    info: ['Informatique', 'ecran', 'ecran', [['Double écran', .14, 1, { v: .07 }], ['Dictée vocale', .32, 1, { v: .14 }], ['Aide au diagnostic', .64, 3, { v: .17, q: .03 }]]],
    table: ['Table d’examen', 'hospi', 'boite', [['Table réglable', .12, 1, { cf: 3 }], ['Table électrique', .28, 2, { cf: 5, v: .06 }], ['Fauteuil d’examen connecté', .42, 3, { cf: 7, v: .14 }]]],
    cadre: ['Cabinet', 'coeur', 'rail', [['Isolation phonique', .16, 1, { cf: 4 }], ['Cabinet de téléconsultation', .4, 2, { cf: 3, tf: .07 }]]],
  },
  pharma: {
    rang: ['Préparation', 'pharma', 'rail', [['Armoire sécurisée', .12, 1, { q: .02 }], ['Automate de distribution', .36, 2, { v: .21 }], ['Robot de préparation', .64, 3, { v: .28, q: .04 }]]],
    stock: ['Stock', 'euro', 'boite', [['Réfrigérateur médical', .11, 1, { eco: .08 }], ['Stock informatisé', .26, 1, { eco: .18 }], ['Stock prédictif', .4, 3, { eco: .3, v: .08 }]]],
    conseil: ['Comptoir', 'coeur', 'boite', [['Espace de confidentialité', .12, 1, { cf: 4 }], ['Piluliers personnalisés', .24, 1, { cf: 3, tf: .06 }], ['Livraison à domicile', .4, 3, { cf: 5, tf: .12, v: .1 }, 3]]],
  },
  soins: {
    chariot: ['Chariot', 'soins', 'boite', [['Chariot de soins complet', .12, 1, { v: .1 }], ['Chariot informatisé', .28, 2, { v: .17, q: .02 }], ['Dossier de soins vocal', .42, 3, { v: .29, q: .03 }, 3]]],
    plaies: ['Pansements et sutures', 'platre', 'rail', [['Pansements hydrocolloïdes', .12, 1, { q: .025 }], ['Colle cutanée', .18, 1, { v: .1, cf: 3 }], ['Traitement par pression négative', .36, 2, { q: .05, tf: .05 }], ['Substitut de peau', .52, 3, { q: .075, tf: .12 }]]],
    douleur: ['Douleur', 'coeur', 'boite', [['Gaz antalgique (MEOPA)', .16, 1, { cf: 5 }], ['Casque de réalité virtuelle', .3, 2, { cf: 8, v: .06 }]]],
    hyg: ['Hygiène', 'gel', 'rail', [['Lave-mains sans contact', .12, 1, { hy: 1 }], ['Désinfection par ultraviolets', .28, 2, { hy: 1, q: .02 }]]],
  },
  platre: {
    immo: ['Immobilisation', 'platre', 'rail', [['Attelles préformées', .13, 1, { v: .11 }], ['Résine légère', .21, 1, { cf: 5, v: .06 }], ['Orthèses imprimées en 3D', .48, 2, { cf: 6, tf: .08 }], ['Orthèses sur mesure en une heure', .56, 3, { cf: 7, tf: .13, v: .13 }, 3]]],
    reduc: ['Réduction des fractures', 'outil', 'bras', [['Table de traction', .22, 1, { q: .035 }], ['Amplificateur de brillance', .48, 2, { q: .06, v: .07 }], ['Imagerie 3D en salle', .6, 3, { q: .085, v: .14 }]]],
    retrait: ['Retrait du plâtre', 'coeur', 'boite', [['Scie oscillante silencieuse', .11, 1, { cf: 4, v: .06 }]]],
  },
  sau: {
    defib: ['Défibrillateur', 'eclair', 'boite', [['Semi-automatique', .06, 1, { cr: .06, sa: 3 }], ['Multiparamétrique', .14, 1, { cr: .1, sa: 6 }], ['Avec massage cardiaque automatisé', .3, 3, { cr: .16, sa: 11 }]]],
    diag: ['Diagnostic au lit', 'echo', 'ecran', [['Échographe portable', .16, 1, { q: .04 }], ['Analyse de sang en 5 minutes', .29, 2, { q: .05, v: .1 }], ['Scanner mobile', .42, 3, { q: .08, v: .16 }]]],
    brancard: ['Brancards', 'hospi', 'rail', [['Brancards électriques', .11, 1, { v: .07, fat: .25 }], ['Brancards radiotransparents', .24, 2, { v: .17, fat: .25 }]]],
    tri: ['Tri et suivi', 'patients', 'ecran', [['Tableau de tri', .06, 1, { v: .06 }], ['Écrans de suivi des urgences', .19, 2, { v: .11, cf: 4 }], ['Circuit court et tri assisté', .3, 3, { v: .24, cf: 6 }, 3]]],
  },
  medint: {
    lits: ['Lits', 'hospi', 'boite', [['Lits électriques', .1, 1, { cf: 3, fat: .2 }], ['Lits connectés', .24, 2, { v: .08, cf: 4, fat: .25 }]]],
    dossier: ['Dossier partagé', 'patients', 'ecran', [['Réunion de service sur écran', .09, 1, { q: .03 }], ['Avis de spécialistes à distance', .24, 2, { q: .04, v: .08 }], ['Aide au diagnostic', .4, 3, { q: .05, v: .15 }]]],
    chevet: ['Examens au lit', 'echo', 'bras', [['Analyses au lit du patient', .13, 1, { v: .08 }], ['Échographe de poche', .22, 2, { v: .13, tf: .06 }], ['Plateau d’examens mobile', .34, 3, { v: .24, tf: .1 }, 3]]],
    sejour: ['Séjour', 'coeur', 'rail', [['Télévision et wifi', .07, 1, { cf: 4 }], ['Coin des familles', .15, 2, { cf: 7, tf: .04 }]]],
  },
  hospi: {
    lits: ['Lits', 'hospi', 'boite', [['Lits électriques', .12, 1, { cf: 3, fat: .2 }], ['Matelas anti-escarres', .21, 1, { q: .035, cf: 3 }], ['Lits connectés', .44, 3, { q: .04, v: .11, fat: .3 }]]],
    moni: ['Surveillance', 'cardio', 'ecran', [['Moniteurs de chevet', .13, 1, { q: .03 }], ['Surveillance centralisée', .32, 2, { q: .04, v: .14 }], ['Surveillance continue sans fil', .42, 3, { q: .055, v: .24 }, 3]]],
    sejour: ['Séjour', 'coeur', 'ecran', [['Télévision et wifi', .08, 1, { cf: 4 }], ['Lit pour un proche', .22, 1, { cf: 6, tf: .05 }], ['Conciergerie', .4, 3, { cf: 8, tf: .09 }]]],
    perf: ['Perfusions', 'dialyse', 'bras', [['Pousse-seringues électriques', .1, 1, { v: .08 }], ['Pompes connectées', .24, 2, { v: .14, eco: .06 }]]],
  },
  labo: {
    auto: ['Automates', 'labo', 'boite', [['Centrifugeuse rapide', .11, 1, { v: .1 }], ['Automate d’hématologie', .26, 1, { v: .18 }], ['Chaîne d’analyses complète', .52, 3, { v: .31, eco: .08 }]]],
    ana: ['Analyses', 'rech', 'ecran', [['Microscope numérique', .12, 1, { q: .025 }], ['Analyseur moléculaire (PCR)', .34, 2, { q: .055 }], ['Séquençage génétique', .5, 3, { q: .085, tf: .08 }, 3]]],
    prel: ['Prélèvement', 'coeur', 'bras', [['Fauteuil inclinable', .06, 1, { cf: 3 }], ['Repère-veines infrarouge', .14, 1, { cf: 5, v: .04 }]]],
    maint: MACH('Contrôles qualité quotidiens', 'Automates télésurveillés'),
  },
  radio: {
    capt: ['Capteur', 'radio', 'ecran', [['Capteur plan numérique', .18, 1, { v: .14 }], ['Capteur sans fil', .32, 2, { v: .21, q: .02 }], ['Lecture assistée par ordinateur', .48, 3, { v: .17, q: .055 }]]],
    dose: ['Protection', 'coeur', 'rail', [['Tabliers plombés', .06, 1, { cf: 3 }], ['Système basse dose', .22, 2, { cf: 6, q: .02 }]]],
    table: ['Table', 'bouger', 'bras', [['Table élévatrice', .12, 1, { v: .07, cf: 2 }], ['Suspension plafonnière', .24, 2, { v: .13, q: .02 }], ['Salle télécommandée', .36, 3, { v: .24, q: .035 }, 3]]],
    maint: MACH('Tube longue durée', 'Tube refroidi en continu'),
  },
  cardio: {
    ecg: ['Électrocardiogramme', 'rea', 'ecran', [['Tracé 12 dérivations', .12, 1, { q: .03 }], ['Interprétation automatique', .27, 2, { q: .04, v: .14 }], ['Lecture assistée en continu', .4, 3, { q: .06, v: .25 }, 3]]],
    explo: ['Exploration', 'cardio', 'ecran', [['Holter de 24 heures', .16, 1, { q: .03 }], ['Vélo d’effort', .26, 1, { tf: .08 }], ['Échographe cardiaque', .48, 3, { q: .06, tf: .06 }]]],
    conf: ['Installation', 'coeur', 'boite', [['Électrodes textiles', .06, 1, { cf: 3, v: .04 }], ['Fauteuil d’examen chauffant', .16, 1, { cf: 6 }]]],
    maint: MACH('Étalonnage régulier', 'Appareils télésurveillés'),
  },
  echo: {
    sonde: ['Sonde', 'echo', 'bras', [['Sonde haute fréquence', .13, 1, { q: .03 }], ['Sonde matricielle 3D', .34, 2, { q: .05, tf: .06 }], ['Sonde volumique en temps réel', .46, 3, { q: .075, tf: .1 }, 3]]],
    image: ['Image', 'ecran', 'ecran', [['Doppler couleur', .13, 1, { q: .02, tf: .03 }], ['Mesures automatiques', .26, 1, { v: .18 }], ['Analyse d’image assistée', .44, 3, { v: .17, q: .04 }]]],
    conf: ['Accueil du patient', 'coeur', 'ecran', [['Gel chauffé', .04, 1, { cf: 3 }], ['Écran tourné vers le patient', .11, 1, { cf: 6 }]]],
    maint: MACH('Contrôle des sondes', 'Contrat avec sonde de secours'),
  },
  scan: {
    dete: ['Détecteur', 'scan', 'ecran', [['64 barrettes', .11, 1, { v: .14 }], ['256 barrettes', .24, 2, { v: .25, q: .02 }], ['Double énergie', .38, 3, { v: .14, q: .06 }]]],
    inj: ['Injection et dose', 'dialyse', 'bras', [['Injecteur automatique', .06, 1, { v: .08 }], ['Réduction de dose', .14, 1, { cf: 6 }]]],
    recon: ['Traitement des images', 'rech', 'ecran', [['Reconstruction 3D', .1, 1, { q: .03 }], ['Station de diagnostic à distance', .21, 2, { q: .03, tf: .06 }], ['Reconstruction par apprentissage', .32, 3, { q: .05, tf: .1, v: .1 }, 3]]],
    maint: MACH('Contrat de maintenance', 'Tube refroidi et télésurveillé'),
  },
  irm: {
    ant: ['Antennes', 'irm', 'bras', [['Antennes dédiées', .1, 1, { q: .035 }], ['Antennes souples', .21, 2, { q: .04, cf: 4 }], ['Antenne corps entier', .3, 3, { q: .06, v: .14, cf: 5 }, 3]]],
    seq: ['Séquences', 'eclair', 'ecran', [['Séquences rapides', .14, 1, { v: .17 }], ['Reconstruction intelligente', .34, 3, { v: .31, q: .02 }]]],
    conf: ['Confort dans le tunnel', 'coeur', 'ecran', [['Casque musical', .04, 1, { cf: 4 }], ['Lumière d’ambiance et film', .1, 1, { cf: 8 }]]],
    maint: ['Refroidissement', 'outil', 'boite', [['Circuit d’hélium fermé', .1, 1, { us: .5 }], ['Aimant sans perte d’hélium', .21, 2, { us: .65, eco: .1 }]]],
  },
  bloc: {
    instr: ['Instruments', 'bloc', 'bras', [['Bistouri électrique', .08, 1, { v: .1 }], ['Colonne de cœlioscopie', .22, 2, { q: .04, tf: .05 }], ['Robot chirurgical', .56, 3, { q: .06, tf: .1, v: .07 }]]],
    table: ['Table et lumière', 'ampoule', 'bras', [['Scialytique à LED', .06, 1, { q: .02 }], ['Table motorisée', .14, 1, { v: .14 }], ['Salle hybride avec imagerie', .36, 3, { v: .17, q: .04 }]]],
    anes: ['Anesthésie', 'sommeil', 'ecran', [['Respirateur d’anesthésie', .1, 1, { q: .02, cr: .06 }], ['Suivi de la profondeur du sommeil', .21, 2, { q: .03, cr: .1 }], ['Anesthésie guidée par ordinateur', .32, 3, { q: .045, cr: .15, v: .08 }, 3]]],
    air: ['Air et stérilité', 'gel', 'rail', [['Flux d’air laminaire', .11, 1, { hy: 1, q: .02 }], ['Stérilisation sur place', .22, 2, { hy: 1, q: .02, eco: .1 }]]],
    maint: MACH('Vérification avant chaque intervention', 'Contrat avec matériel de secours'),
  },
  kine: {
    app: ['Appareils', 'kine', 'rail', [['Barres et plans inclinés', .08, 1, { v: .08 }], ['Tapis de marche allégé', .26, 1, { v: .17 }], ['Exosquelette', .6, 3, { v: .17, q: .05, tf: .08 }]]],
    phys: ['Physiothérapie', 'eclair', 'boite', [['Électrostimulation', .12, 1, { q: .03 }], ['Ondes de choc', .24, 2, { q: .045, v: .07 }], ['Analyse de la marche', .42, 3, { q: .07, v: .15 }, 3]]],
    conf: ['Détente', 'aqua', 'boite', [['Table de massage', .08, 1, { cf: 4 }], ['Balnéothérapie', .4, 2, { cf: 8, tf: .08 }]]],
  },
  psy: {
    cadre: ['Cadre', 'coeur', 'rail', [['Fauteuils confortables', .08, 1, { cf: 4 }], ['Isolation phonique', .19, 1, { cf: 7 }]]],
    ther: ['Thérapies', 'psy', 'ecran', [['Luminothérapie', .13, 1, { q: .03 }], ['Exposition en réalité virtuelle', .3, 2, { q: .05, v: .08 }], ['Stimulation magnétique', .6, 3, { q: .06, tf: .1 }]]],
    suivi: ['Suivi', 'patients', 'ecran', [['Tests numériques', .13, 1, { v: .13 }], ['Suivi à distance entre les séances', .29, 2, { v: .17, cf: 3 }], ['Programme de soins personnalisé', .42, 3, { v: .26, cf: 5, q: .02 }, 3]]],
  },
  cathe: {
    imag: ['Imagerie', 'cathe', 'bras', [['Arceau numérique', .11, 1, { v: .11 }], ['Arceau biplan', .29, 2, { v: .2, q: .03 }], ['Guidage par fusion d’images', .4, 3, { v: .29, q: .05 }, 3]]],
    stent: ['Ballons et stents', 'coeur', 'boite', [['Stents actifs', .08, 1, { q: .03 }], ['Échographie intracoronaire', .22, 2, { q: .055 }]]],
    assist: ['Assistance cardiaque', 'eclair', 'boite', [['Défibrillateur externe', .05, 1, { cr: .07 }], ['Ballon de contre-pulsion', .13, 2, { cr: .12 }], ['Pompe d’assistance', .27, 3, { cr: .18, q: .02 }]]],
    maint: MACH('Contrat de maintenance', 'Tube refroidi et télésurveillé'),
  },
  dialyse: {
    gene: ['Générateurs', 'dialyse', 'ecran', [['Hémodiafiltration', .19, 1, { q: .045 }], ['Générateurs à haut débit', .32, 2, { v: .21, q: .02 }], ['Dialyse ajustée en continu', .46, 3, { v: .3, q: .05 }]]],
    eau: ['Traitement de l’eau', 'aqua', 'boite', [['Eau ultrapure', .1, 1, { us: .4, hy: 1 }], ['Osmose avec recyclage', .22, 2, { us: .6, hy: 1, eco: .12 }]]],
    conf: ['Confort des séances', 'coeur', 'ecran', [['Fauteuils inclinables', .08, 1, { cf: 5 }], ['Écrans individuels', .16, 1, { cf: 8 }]]],
    suivi: ['Suivi', 'patients', 'ecran', [['Pesée intégrée au fauteuil', .08, 1, { v: .07 }], ['Séances suivies à distance', .22, 2, { v: .11, tf: .05 }], ['Dialyse à domicile', .34, 3, { v: .2, tf: .12 }, 3]]],
  },
  rea: {
    defib: ['Défibrillateur', 'eclair', 'boite', [['Semi-automatique', .04, 1, { cr: .06 }], ['Manuel biphasique', .09, 1, { cr: .1, q: .01 }], ['Avec stimulateur cardiaque externe', .18, 2, { cr: .16, q: .02 }]]],
    respi: ['Ventilation', 'rea', 'ecran', [['Ventilation non invasive', .1, 1, { q: .02, cf: 4 }], ['Respirateur de réanimation', .21, 1, { q: .035, cr: .05 }], ['Oxygénation extracorporelle (ECMO)', .48, 3, { q: .06, cr: .14 }]]],
    moni: ['Surveillance', 'cardio', 'ecran', [['Moniteur multiparamétrique', .08, 1, { q: .02 }], ['Centrale de surveillance', .24, 2, { q: .03, v: .1, fat: .2 }], ['Alerte précoce', .34, 3, { q: .05, v: .18, fat: .3 }, 3]]],
    perf: ['Perfusions', 'dialyse', 'bras', [['Pousse-seringues électriques', .08, 1, { v: .08 }], ['Pompes connectées', .19, 2, { v: .17 }]]],
    lits: ['Lits', 'hospi', 'boite', [['Matelas à air', .08, 1, { cf: 4, fat: .15 }], ['Lits de réanimation à rotation', .22, 2, { v: .08, q: .02, fat: .3 }]]],
  },
  mater: {
    naiss: ['Naissance', 'mater', 'rail', [['Lit d’accouchement modulable', .1, 1, { v: .1 }], ['Baignoire de naissance', .21, 1, { cf: 8 }], ['Salle nature', .36, 2, { cf: 10, tf: .06 }]]],
    moni: ['Surveillance', 'cardio', 'ecran', [['Cardiotocographe', .1, 1, { q: .035 }], ['Monitoring sans fil', .21, 2, { q: .04, cf: 5 }], ['Suivi de grossesse à distance', .34, 3, { q: .06, cf: 7, tf: .06 }, 3]]],
    bebe: ['Nouveau-né', 'coeur', 'boite', [['Table chauffante', .08, 1, { q: .02 }], ['Couveuse', .21, 1, { q: .035, cr: .06 }], ['Couveuse de transport et soins intensifs', .4, 3, { q: .05, cr: .1, tf: .05 }]]],
    douleur: ['Antidouleur', 'soins', 'bras', [['Pompe de péridurale', .11, 1, { cf: 5, v: .06 }]]],
  },
  onco: {
    perf: ['Perfusions', 'dialyse', 'bras', [['Pompes programmables', .08, 1, { v: .1 }], ['Diffuseurs portables', .21, 2, { v: .2 }]]],
    trait: ['Traitements', 'onco', 'rail', [['Hotte de préparation', .1, 1, { q: .025 }], ['Dosage personnalisé', .26, 2, { q: .045, eco: .08 }], ['Thérapie cellulaire', .52, 3, { q: .06, tf: .1 }]]],
    conf: ['Bien-être', 'coeur', 'boite', [['Casque réfrigérant', .06, 1, { cf: 5 }], ['Fauteuils et lumière naturelle', .14, 1, { cf: 8 }]]],
    moni: ['Suivi', 'patients', 'ecran', [['Suivi des effets secondaires', .08, 1, { q: .02 }], ['Hospitalisation à domicile', .24, 2, { v: .11, cf: 4 }], ['Réunion de spécialistes en ligne', .36, 3, { v: .2, cf: 6, q: .03 }, 3]]],
  },
  rech: {
    pail: ['Paillasse', 'rech', 'boite', [['Microscope confocal', .16, 1, { v: .1 }], ['Séquenceur', .4, 3, { v: .22 }]]],
    calc: ['Calcul', 'ecran', 'ecran', [['Station de calcul', .13, 1, { v: .08 }], ['Grappe de calcul', .32, 2, { v: .16 }]]],
    calme: ['Conditions de travail', 'repos', 'rail', [['Bases documentaires', .06, 1, { v: .04 }], ['Espace calme', .13, 1, { v: .04, fat: .35 }]]],
  },
  form: {
    simu: ['Simulation', 'patients', 'boite', [['Mannequin de soins', .16, 1, { v: .15 }], ['Mannequin haute fidélité', .4, 2, { v: .3 }]]],
    supp: ['Supports', 'ecran', 'ecran', [['Tableau interactif', .11, 1, { v: .1 }], ['Casques de réalité virtuelle', .3, 2, { v: .22 }]]],
  },
  repos: {
    siege: ['Repos', 'repos', 'rail', [['Fauteuils relax', .16, 1, { rec: .15 }], ['Cabines de sieste', .44, 2, { rec: .35 }]]],
    cuis: ['Coin repas', 'cafe', 'boite', [['Machine à café', .08, 1, { mo: .3 }], ['Cuisine équipée', .32, 1, { mo: .6, rec: .05 }]]],
    amb: ['Ambiance', 'plante', 'ecran', [['Lumière douce', .08, 1, { rec: .08 }], ['Espace détente et jeux', .24, 1, { mo: .5 }]]],
  },
  wc: {
    lava: ['Lavabos', 'gel', 'rail', [['Robinets sans contact', .16, 1, { v: .15 }], ['Sèche-mains rapides', .28, 1, { v: .3 }]]],
    acces: ['Confort', 'coeur', 'boite', [['Barres d’appui', .12, 1, { cf: 1 }], ['Cabine accessible et table à langer', .36, 2, { cf: 3 }]]],
  },
  cafe: {
    cuis: ['Cuisine', 'cafe', 'boite', [['Four professionnel', .13, 1, { tf: .12 }], ['Cuisine sur place', .36, 2, { tf: .28, cf: 1 }]]],
    serv: ['Service', 'euro', 'ecran', [['Caisse rapide', .08, 1, { v: .12 }], ['Bornes de commande', .21, 2, { v: .28 }]]],
    salle: ['Salle', 'plante', 'rail', [['Mobilier confortable', .1, 1, { cf: 2 }], ['Verrière et plantes', .28, 1, { cf: 4, tf: .06 }]]],
  },
};
const COUL_EQ = [0xb5562b, 0x2f7fb5, 0x3a8a52, 0xa9507a, 0x7560ac]; // une couleur par ligne, dans la fiche et sur les murs
const pct = x => Math.round(x * 100) + '\u00a0%';
const effets = (e, t) => { // ce que l'équipement apporte, en clair
  const P = PIECES[t], soin = P.cat === 'soin', l = [], a = (k, f) => { if (e[k]) l.push(f(e[k])); };
  a('cr', x => `Cas critiques : gestes ${pct(x)} plus efficaces`); a('sa', x => `Santé +${x} points au passage`);
  a('v', x => ({ rech: 'Recherche ', form: 'Formations ', wc: 'Passage ', cafe: 'Service ', accueil: 'Enregistrement ' }[t] || 'Actes ') + pct(x) + (t === 'form' ? ' plus rapides' : t in { rech: 1, wc: 1, cafe: 1, accueil: 1 } ? ' plus rapide' : ' plus rapides'));
  a('q', x => soin ? `Réussite des soins +${(x * 100).toFixed(1).replace('.0', '').replace('.', ',')} point${x < .02 ? '' : 's'}` : `Diagnostic +${Math.round(x * (P.cat === 'diag' ? 200 : 150))} points`);
  a('tf', x => `Recettes +${pct(x)}`); a('cf', x => `Satisfaction +${x}`); a('pat', x => `Impatience −${pct(x)}`); a('eco', x => `Consommables −${pct(x)}`); a('us', x => `Usure et pannes −${pct(x)}`);
  a('fat', x => `Fatigue de l’équipe −${pct(x)}`); a('rec', x => `Récupération +${pct(x)}`); a('mo', x => `Moral regagné +${pct(x)}`); a('hy', () => 'Protège des infections'); return l;
};
R.D = { PNIV, EQUIP, COUL_EQ, effets, JOUR, MOIS, LARG, PROF, AILES, ENTREE, ZE, ROLES, SPECS, TRAITS, PIECES, CATS, OBJETS, MALADIES, RECHERCHES, NIVEAUX, PLANS, AMPLEURS, EVENEMENTS, PRENOMS, NOMS, SAISONS, MOISN, MODES };
})(typeof window !== 'undefined' ? window : globalThis);
