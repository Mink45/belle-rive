# Belle-Rive

Jeu de gestion d'hôpital en 3D pour iPhone, iPad et ordinateur, dans l'esprit des classiques du genre, en plus réaliste. On construit, on recrute, on soigne, on cherche, on s'agrandit et on répond aux urgences.

## Jouer
- **iPhone, iPad** : ouvrir la page GitHub Pages du dépôt dans **Safari**, puis Partager → « Sur l'écran d'accueil ». Le jeu marche ensuite sans internet.
- **Ordinateur** : ouvrir la même page. Flèches pour se déplacer, molette pour zoomer, clic droit pour tourner, espace pour la pause.

Trois parties libres possibles, plus une par poste de la carrière, sauvegardées sur l'appareil. Le menu donne un code pour en copier une ailleurs.

## Contenu
27 pièces, 54 maladies (dont 14 urgences), 24 recherches, 9 ailes, 6 certifications, plans blancs, saisons et événements à choix. Trois niveaux de difficulté.
Dès le niveau 2, un patient consulte, passe un ou plusieurs examens, revoit un médecin si le résultat est douteux, et peut s'aggraver en route (urgences, réanimation, puis reprise du parcours). Les salles utiles entre elles gagnent en rapidité quand leurs portes sont à 10 pas ou moins.
Équipements propres à chaque type de pièce (99 lignes, 222 modèles, tableau `EQUIP` de `donnees.js`) : un modèle au choix par ligne, uniquement des effets favorables, les plus avancés demandant une pièce de niveau 2 ou 3. Ils sont visibles sur les murs. La porte d'une pièce se place où l'on veut. On peut copier une pièce entière, ou ses équipements vers les autres pièces du même type.
Service d’ambulances : appels sur la carte de la ville, régulation à la main ou automatique, 4 places de garage, 2 pistes, 8 modèles d’ambulance, 6 hélicoptères (3 légers, 3 lourds), 14 équipements, échange et revente. Urgences à domicile et accidents, transferts depuis les établissements voisins ou vers eux pour un patient couché que l’on ne peut pas soigner, et de temps en temps une grande intervention qui mobilise la flotte. L’activité alterne périodes calmes, normales et soutenues. Les équipages progressent et se spécialisent, cinq secteurs gagnent des étoiles, le service monte sept grades, avec exercices, missions spéciales et défi du mois.
Flux : affluence qui change selon le jour, les vagues annoncées, les accalmies et de rares crises (trois fois plus de patients). Salles en double ouvertes, fermées ou automatiques, avec un cadre de santé. Personnel libre au repos, en renfort, en formation, à la recherche ou en automatique.
Mérite : de une à cinq étoiles par service, qui ouvrent les meilleurs équipements ; huit grands projets en trois étapes avec des conditions à tenir ; trois objectifs par an, sans fin.
Cas critiques : de temps en temps, un patient grave ne se stabilise pas. On choisit les services qui se relaient (ou on laisse l’équipe décider), on cherche la cause, on transfère s’il le faut.
Carrière : huit établissements à diriger, du cabinet de village au CHU, avec des objectifs et jusqu’à trois étoiles. La partie continue ensuite aussi longtemps qu’on le souhaite.
Les soins sont simplifiés pour le jeu : ce n'est pas une source médicale.

## Fichiers
- `donnees.js` : tout le contenu et les réglages (prix, durées, maladies, recherches, objectifs, événements).
- `plans.js` : aménagement automatique des pièces. `moteur.js` : règles, sans affichage.
- `parcours.js` (règles), `parcours-jeu.js` (écrans) : examens et retours chez le médecin, état des patients, aggravations, priorité, médecine interne, voisinage des salles. `S.pc` garde la façon de diagnostiquer et les chiffres du mois.
- `salles-jeu.js` : performances d’une pièce sur sa fiche, niveau suivant chiffré et nouveaux équipements. Les règles sont dans `moteur.js` (`perf`, `allure`, `pniv`) et les gains par niveau dans `PNIV` (`donnees.js`).
- `labo.js` (règles), `labo-jeu.js` (écrans) : études cliniques, programmes d’excellence, virus et publications, dès le niveau 4. `S.lab` garde l’étude, les paliers et la renommée ; `S.rech.cours` vaut une recherche, `e`, `p:service` ou `v:épidémie`.
- `flux.js` (règles), `flux-jeu.js` (écrans) : affluence, crises, salles, personnel libre, étoiles, projets, objectifs de l’année.
- `smur.js` (règles), `smur-vue.js` (3D), `smur-jeu.js` (carte et panneau) : service d’ambulances.
- `critique.js` (règles), `critique-jeu.js` (écrans) : cas critiques. `carriere.js` (postes et objectifs), `carriere-jeu.js` (écrans) : carrière.
- `modeles.js`, `vue.js` : modèles et affichage 3D. `jeu.js`, `style.css`, `icones.js`, `son.js` : interface.
- `sw.js` : fonctionnement hors ligne. **Changer `VERSION` à chaque mise à jour du jeu.**

## Essais
- `node essais/plans.js` : chaque poste de chaque pièce est accessible.
- `sh essais/lot.sh 24 "calme normal dur"` : un robot joue plusieurs parties pour vérifier l'équilibre.
- `node essais/parcours.js partie.json` : règles du parcours des patients et du voisinage. `node essais/parcours-ecran.js partie.json [largeur,hauteur] [dossier]` : leurs écrans.
- `node essais/salles.js partie.json` : ce qu’apporte chaque niveau de pièce. `node essais/salles-ecran.js partie.json [largeur,hauteur] [dossier]` : la fiche.
- `node essais/labo.js partie.json` : règles du laboratoire. `node essais/labo-ecran.js partie.json [largeur,hauteur] [dossier]` : ses écrans.
- `node essais/ampleur.js partie.json [secondes]` : tailles des plans blancs et des grandes interventions, et part de blessés sauvés.
- `node essais/flux.js [partie.json]` : règles des flux, des étoiles, des projets et de l’année. `node essais/flux-ecran.js partie.json [largeur,hauteur]` : leurs écrans. `FX=0` fait jouer le robot sans.
- `node essais/options.js partie.json` : mesure l’effet des équipements sur un même hôpital.
- `node essais/equipement.js` : choisir, changer, retirer un équipement, copier une pièce ou ses équipements, reprise des anciennes parties.
- `node essais/smur.js partie.json 4 6 0,secours,secours+transport,secours+hirondelle` : ce que rapporte une flotte à un même hôpital (`GROS=0` sans les grandes interventions). `SMUR=0` fait jouer le robot sans ambulances.
- `SCEN=perdition node essais/robot.js normal 20` : le robot joue un poste de la carrière (`cabinet`, `tilleuls`, `col`, `maternite`, `port`, `institut`, `perdition`, `chu`).
- `node essais/critique.js partie.json 20 equipe` (ou `joueur`) : fréquence et issue des cas critiques.
- `node essais/recherche.js partie.json` : vitesse de recherche mesurée et annoncée, et gain réel de chaque conseil.
- `node essais/service.js partie.json` : rythme, équipages, exercices, missions spéciales, défis, grades et reprise des anciennes parties.
- `node essais/absence.js` : la partie s’arrête quand on quitte le jeu ou après trois minutes sans toucher l’écran.
- `node essais/accueil.js` : les formes de l'accueil et leurs guichets.
- `node essais/portes.js [dossier] [largeur] [hauteur]` : choisir la porte d'une pièce (la glisser, toucher un mur, le bouton), avant ou après la construction.
- `node essais/attente.js mid.json` : l'onglet Attente (une partie enregistrée ou un poste de la carrière).
- `node essais/ecran.js` : le jeu remplit l'écran quand il est lancé depuis l'icône, même si iOS annonce une page trop courte.
- `node essais/temps.js mid.json` : les temps d'attente par patient, comparés à un comptage à part.
- `node essais/echange.js partie.json` : changer de modèle ou revendre un véhicule en intervention, l'échange se fait au retour.
- `node essais/personnel.js partie.json` : l'onglet Besoins de l'équipe, ses verdicts et l'effet d'une embauche.
- `node essais/trajets.js partie.json` : la file ne compte que les patients arrivés, et un guichet n'attend pas quelqu'un encore dans la rue.
- `node essais/meubles.js` : déplacer un meuble depuis sa fiche.
- `node essais/gestes.js` : un doigt « oublié » par le navigateur ne bloque pas la vue.
- `SAUVE=/tmp/p.json node essais/robot.js calme 7` puis `node essais/secousses.js /tmp/p.json` (ou le nom d’un poste) : malmène une partie pour chercher des blocages.

Bibliothèque three.js et police Figtree : voir les fichiers LICENCE.
