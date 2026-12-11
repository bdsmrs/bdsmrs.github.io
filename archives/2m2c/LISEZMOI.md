# 2M2C – Marseille Montréal – Challenge Caribou (archivé)

Page de projet créée en test en décembre 2026, puis retirée du site. Ce dossier n'est **pas mis en ligne** : le robot ne publie que `index.html`, `assets`, `content` et `img`.

## Ce qu'il contient

- `projet.json` : la fiche complète du projet, prête à remettre dans `content/projets.json`. Elle contient le nom, le sigle, le logo rond, les couleurs (fond #113d64, boutons #c8262f), le mot de Mathilde et Eliot et le mandat 2026-2027 (6 cartes).
- `img/` : le logo, les 6 photos de l'équipe (Mathilde, Eliot, Mathias, EG, Iliana, Samuel) et la forêt québécoise dessinée pour le fond (`2m2c_foret.svg`).
- `fond.css` : le style qui met la forêt en fond de cette page seulement.

## Pour remettre la page en ligne

1. Déplacer les fichiers de `archives/2m2c/img/` vers `img/`.
2. Ajouter le contenu de `projet.json` à la fin de la liste de `content/projets.json`. Ne pas oublier la virgule après le projet précédent.
3. Recopier `fond.css` dans `assets/css/style.css`, juste avant la règle `body[data-p="vdk"] #detail .pp`.
4. Envoyer : le robot convertit, vérifie et met en ligne. La page revient à l'adresse `#2m2c`.

On peut aussi demander à Claude : « remets la 2M2C ».
