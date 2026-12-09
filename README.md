# Site du BDS Kedge Marseille

| Fichier ou dossier | Rôle | Qui le modifie |
| --- | --- | --- |
| `content/*.json` | **Tout le contenu** : accueil, agenda, sports, projets, mandat du BDS. C'est la seule source : rien n'est recopié ailleurs. | Le pôle com, avec Pages CMS (https://app.pagescms.org) |
| `img/` | Photos et logos | Pages CMS (bouton Upload) |
| `index.html` | Structure de la page | Quelqu'un qui code |
| `assets/css/style.css` | Styles, rangés par composant | Quelqu'un qui code |
| `assets/js/` | Code du site, un fichier par rôle (navigation, agenda, galeries, mandat, licence, traductions…) | Quelqu'un qui code |
| `.pages.yml` | Formulaires de Pages CMS | Quelqu'un qui code |
| `outils/` | Outils du robot : préparation des photos, vérification du contenu, tests | Personne au quotidien |
| `.github/workflows/robot.yml` | Le robot du site | Personne au quotidien |

Au chargement, `assets/js/main.js` lit les fichiers de `content/`, puis dessine les pages.
Chaque texte a sa traduction anglaise juste à côté (champs « … en anglais ») : corriger le français ne fait pas disparaître l'anglais.
Les textes du CMS sont affichés de façon sécurisée : un caractère spécial (< > " &) ne peut pas casser une page.

## Le robot du site

À chaque modification (Pages CMS ou GitHub), le robot (onglet **Actions**) :

1. prépare les photos envoyées : réduites à 1600 pixels sans recadrage, converties en WebP, remises dans le bon sens,
   sans position GPS (`outils/photos.py`) ;
2. met à jour la taille des images, la liste des sports et projets de l'agenda dans Pages CMS et les numéros de version,
   puis vérifie le contenu (`outils/build.py`) ;
3. si le code a changé : vérifie le code (eslint) et lance les tests de sécurité, du CMS et des matchs ;
4. vérifie que chaque onglet et chaque fiche s'affichent sans erreur, en français et en anglais, sur téléphone et
   ordinateur (`outils/tests/fumee.js`) ;
5. enregistre les fichiers qu'il a retouchés, puis met le site en ligne (3 à 4 minutes en tout).

Si une étape échoue (image introuvable, contenu abîmé, page qui ne s'affiche plus…), **le site en ligne ne change pas**
et GitHub envoie un e-mail. Le résumé en bas de l'exécution, dans l'onglet Actions, dit en français ce qui ne va pas.
Réglage nécessaire une seule fois : Settings > Pages > Source : **GitHub Actions**.

Les outils de développement (captures de non-régression, nettoyage des styles, aperçu) sont dans le kit développeur
fourni à part.
