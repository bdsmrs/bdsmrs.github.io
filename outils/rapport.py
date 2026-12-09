"""Messages des outils : en texte simple sur un ordinateur, en annotations et en résumé lisible quand le robot GitHub tourne
(onglet Actions > la dernière exécution : le résumé s'affiche en bas de la page)."""
import os

ON_GITHUB = os.environ.get('GITHUB_ACTIONS') == 'true'


def _clean(text):
    return str(text).replace('%', '%25').replace('\r', '').replace('\n', ' ')


def error(title, message):
    """Problème bloquant : le site en ligne ne sera pas mis à jour."""
    print(f'::error title={_clean(title)}::{_clean(message)}' if ON_GITHUB else f'ERREUR ({title}) : {message}')


def warning(title, message):
    """À vérifier, sans bloquer la mise en ligne."""
    print(f'::warning title={_clean(title)}::{_clean(message)}' if ON_GITHUB else f'À vérifier ({title}) : {message}')


def summary(title, lines):
    """Paragraphe du résumé de l'exécution (rien hors de GitHub)."""
    path = os.environ.get('GITHUB_STEP_SUMMARY')
    if not path:
        return
    with open(path, 'a', encoding='utf-8') as f:
        f.write(f'### {title}\n\n' + ''.join(f'- {line}\n' for line in lines) + '\n')
