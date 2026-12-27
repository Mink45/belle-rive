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
  { id: 6, nom: 'Pavillon nord-ouest', x: 6, z: 9, w: 14, d: 12, prix: 75000, niv: 4 },
  { id: 7, nom: 'Institut central', x: 20, z: 0, w: 20, d: 9, prix: 110000, niv: 4 },
  { id: 8, nom: 'Institut est', x: 40, z: 0, w: 14, d: 9, prix: 120000, niv: 5 },
  { id: 9, nom: 'Institut ouest', x: 6, z: 0, w: 14, d: 9, prix: 120000, niv: 5 },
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
  rech: { nom: 'Recherche', cat: 'serv', prix: 14000, min: [4, 4], max: [8, 5], t: 0, tarif: 0, staff: [{ r: 'med', spec: 'rch', par: 1 }], niv: 2, coul: 0x5b55b5, d: 'Les chercheurs mettent au point de nouveaux protocoles et équipements.' },
  form: { nom: 'Formation', cat: 'serv', prix: 9000, min: [4, 4], max: [6, 5], t: 0, tarif: 0, staff: [], niv: 3, coul: 0x9a7d45, d: 'Fait progresser le personnel et permet d’acquérir une spécialité.' },
  cafe: { nom: 'Cafétéria', cat: 'serv', prix: 7500, min: [4, 4], max: [8, 6], t: 7, tarif: 22, staff: [], niv: 3, coul: 0xb5694a, repas: 9, d: 'Les patients y passent quand l’attente est longue ou avant de rentrer, le personnel y reprend des forces. Plus elle est grande, plus elle a de places.' },
  cardio: { nom: 'Cardiologie', cat: 'diag', prix: 11000, min: [3, 3], max: [5, 5], t: 6.5, tarif: 320, staff: [{ r: 'med', aide: 'car', par: 1 }], rech: 'cardio', mach: 1, coul: 0xc95f7b, d: 'Électrocardiogramme et exploration du cœur.' },
  echo: { nom: 'Échographie', cat: 'diag', prix: 11500, min: [3, 3], max: [5, 5], t: 6.5, tarif: 340, staff: [{ r: 'med', aide: 'img', par: 1 }], rech: 'echographie', mach: 1, coul: 0x4f86b0, d: 'Examine les organes et suit les grossesses.' },
  scan: { nom: 'Scanner', cat: 'diag', prix: 32000, min: [5, 4], max: [6, 5], t: 7, tarif: 620, staff: [{ r: 'med', spec: 'img', par: 1 }], rech: 'scanner', mach: 1, coul: 0x4a64a8, d: 'Diagnostic rapide des urgences et des lésions internes.' },
  irm: { nom: 'IRM', cat: 'diag', prix: 52000, min: [5, 4], max: [6, 5], t: 9, tarif: 900, staff: [{ r: 'med', spec: 'img', par: 1 }], rech: 'irm', mach: 1, coul: 0x3d4f94, d: 'L’imagerie la plus fine : cerveau, articulations, tumeurs.' },
  bloc: { nom: 'Bloc opératoire', cat: 'soin', prix: 38000, min: [5, 5], max: [7, 6], t: 16, tarif: 3300, staff: [{ r: 'med', spec: 'chi', par: 1 }, { r: 'inf', par: 1 }], rech: 'chirurgie', mach: 1, coul: 0x2f9e8f, d: 'Interventions chirurgicales. Réclame un chirurgien et un infirmier.' },
  kine: { nom: 'Rééducation', cat: 'soin', prix: 9500, min: [4, 4], max: [8, 5], t: 13, tarif: 480, staff: [{ r: 'inf', par: 3 }], rech: 'reeducation', coul: 0x7fa650, d: 'Kinésithérapie après une opération, un AVC ou un traumatisme.' },
  psy: { nom: 'Psychiatrie', cat: 'soin', prix: 6500, min: [3, 3], max: [5, 5], t: 12, tarif: 420, staff: [{ r: 'med', spec: 'psy', par: 1 }], rech: 'psychiatrie', coul: 0xa77bb0, d: 'Consultations et suivi psychologique.' },
  cathe: { nom: 'Coronarographie', cat: 'soin', prix: 46000, min: [5, 5], max: [6, 6], t: 13, tarif: 3000, staff: [{ r: 'med', spec: 'car', par: 1 }, { r: 'inf', par: 1 }], rech: 'angioplastie', mach: 1, coul: 0xb8405f, d: 'Débouche les artères du cœur en urgence.' },
  dialyse: { nom: 'Dialyse', cat: 'soin', prix: 24000, min: [4, 3], max: [10, 5], t: 20, tarif: 1150, staff: [{ r: 'inf', par: 4 }], rech: 'nephrologie', mach: 1, coul: 0x5b84a0, d: 'Épure le sang des insuffisants rénaux.' },
  rea: { nom: 'Réanimation', cat: 'soin', prix: 42000, min: [4, 4], max: [10, 5], t: 24, tarif: 2700, staff: [{ r: 'med', aide: 'urg', par: 5 }, { r: 'inf', par: 2 }], rech: 'reanimation', coul: 0xa83f3f, d: 'Soins intensifs : maintient en vie les patients les plus graves.' },
  mater: { nom: 'Maternité', cat: 'soin', prix: 26000, min: [4, 4], max: [10, 5], t: 20, tarif: 1900, staff: [{ r: 'med', par: 4 }, { r: 'inf', par: 2 }], rech: 'maternite', coul: 0xd98aa5, d: 'Accouchements et suites de naissance.' },
  onco: { nom: 'Oncologie', cat: 'soin', prix: 40000, min: [4, 4], max: [10, 5], t: 22, tarif: 1750, staff: [{ r: 'med', spec: 'onc', par: 5 }, { r: 'inf', par: 3 }], rech: 'oncologie', coul: 0x8a5a9a, d: 'Chimiothérapie, immunothérapie et thérapies ciblées.' },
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
  equip2: { nom: 'Équipement niveau 2', br: 'Organisation', cout: 300, niv: 3, pre: ['dossier'], d: 'Permet de moderniser les pièces : plus rapides, plus fiables, une option de plus.' },
  ergonomie: { nom: 'Qualité de vie au travail', br: 'Organisation', cout: 320, niv: 3, pre: ['hygiene'], d: 'Le personnel se fatigue 30 % moins vite.' },
  samu: { nom: 'Régulation SAMU', br: 'Organisation', cout: 420, niv: 3, pre: ['dossier'], d: 'Patients d’urgence plus stables à l’arrivée, plans blancs 40 % plus longs, plus d’appels pour vos ambulances.' },
  heliporte: { nom: 'Secours héliporté', br: 'Organisation', cout: 560, niv: 4, pre: ['samu'], d: 'Permet d’acheter votre propre hélicoptère, une fois l’hélistation construite.' },
  predictif: { nom: 'Maintenance prédictive', br: 'Organisation', cout: 480, niv: 4, pre: ['equip2'], d: 'Les machines s’usent deux fois moins vite.' },
  ambulatoire: { nom: 'Chirurgie ambulatoire', br: 'Organisation', cout: 700, niv: 4, pre: ['chirurgie', 'equip2'], d: 'Hospitalisations 35 % plus courtes.' },
  equip3: { nom: 'Équipement niveau 3', br: 'Organisation', cout: 1000, niv: 5, pre: ['equip2', 'predictif'], d: 'Le meilleur matériel disponible, et une troisième option par pièce.' },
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

const PLANS = [ // afflux massifs : maladies possibles selon ce que l'hôpital sait traiter
  { nom: 'Collision d’autocars', d: 'Un autocar s’est couché sur la départementale.', mal: ['trauma', 'plaie', 'polytrau'], niv: 2 },
  { nom: 'Incendie d’immeuble', d: 'Les pompiers évacuent un immeuble du centre-ville.', mal: ['monox', 'plaie', 'asthmeg'], niv: 2 },
  { nom: 'Coup de chaleur au festival', d: 'Le concert a tourné au malaise collectif.', mal: ['deshy', 'anaph'], niv: 2, sais: 1 },
  { nom: 'Accident sur un chantier', d: 'Un échafaudage s’est effondré.', mal: ['trauma', 'plaie', 'polytrau'], niv: 2 },
  { nom: 'Fuite de gaz dans une école', d: 'Élèves et enseignants sont incommodés.', mal: ['monox', 'asthmeg'], niv: 2 },
  { nom: 'Carambolage dans le brouillard', d: 'Une vingtaine de véhicules impliqués.', mal: ['trauma', 'polytrau', 'plaie'], niv: 4, gros: 1 },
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
// Options d'équipement : autant par pièce que son niveau. prix = part du prix de la pièce. v = vitesse, us = usure, plus/moins = textes de la fiche.
const EUR = v => Math.round(v).toLocaleString('fr-FR') + ' €';
const OPTIONS = {
  vite: { nom: 'Cadence rapide', ic: 'eclair', coul: 0xb97a0e, prix: .3, v: 1.2, us: 1.5, plus: () => 'Actes 20 % plus rapides', moins: P => P.mach ? 'S’use 50 % plus vite' : 'Patients un peu moins satisfaits' },
  robuste: { nom: 'Matériel robuste', ic: 'outil', coul: 0x5d6a72, prix: .15, v: 1, us: .33, plus: () => 'Usure et pannes divisées par trois', moins: () => 'N’accélère pas les actes' },
  precis: { nom: 'Haute précision', ic: 'oeil', coul: 0x2f7fb5, prix: .3, v: .95, us: 1, plus: P => (P.cat === 'soin' ? 'Moins d’échecs de soin' : 'Diagnostic nettement plus sûr') + ', meilleure réputation', moins: () => 'Actes 5 % plus lents' },
  confort: { nom: 'Confort', ic: 'coeur', coul: 0xc05a78, prix: .3, v: 1, us: 1, plus: P => P.tarif ? 'Actes facturés 8 % de plus, patients plus satisfaits' : 'Patients plus satisfaits', moins: P => 'Entretien : ' + EUR(P.prix * .07) + ' de plus par mois' },
  econome: { nom: 'Équipement économe', ic: 'euro', coul: 0x3a8a52, prix: .3, v: 1, us: 1, plus: () => 'Matériel 15 % moins cher, entretien divisé par deux', moins: () => 'N’améliore pas les soins' },
};
R.D = { OPTIONS, JOUR, MOIS, LARG, PROF, AILES, ENTREE, ZE, ROLES, SPECS, TRAITS, PIECES, CATS, OBJETS, MALADIES, RECHERCHES, NIVEAUX, PLANS, EVENEMENTS, PRENOMS, NOMS, SAISONS, MOISN, MODES };
})(typeof window !== 'undefined' ? window : globalThis);
