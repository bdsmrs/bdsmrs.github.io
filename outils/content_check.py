"""Vérifie le contenu du site (content/*.json) : renvoie la liste des problèmes trouvés, en français.
Le site supporte un contenu imparfait (il ignore ce qui manque) ; ces vérifications servent à repérer les oublis.
Deux sortes de problèmes (voir split) :
  - bloquants : un fichier de contenu illisible ou une image introuvable (une page serait cassée) ;
  - à vérifier : le reste (date, couleur, lien, jour mal écrit…), le site l'ignore proprement.
python3 outils/content_check.py [dossier-du-site]"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cms_config import identifier  # noqa: E402

DATE = re.compile(r'^\d{4}-\d{2}-\d{2}')
COLOR = re.compile(r'^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$')
LINK = re.compile(r'^(https?://|mailto:|tel:|#|img/)', re.I)
DAYS = {'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'week-end', 'weekend'}


BLOCKING = ('illisible', 'image introuvable', 'forme inattendue')


def split(problems):
    """(bloquants, à vérifier)"""
    errors = [p for p in problems if any(k in p for k in BLOCKING)]
    return errors, [p for p in problems if p not in errors]


def check(site):
    """Liste des problèmes du contenu. Un contenu de forme inattendue (une liste remplacée par un texte, par exemple
    après une modification à la main sur GitHub) est signalé clairement au lieu de faire planter la vérification."""
    problems = []
    try:
        return _check(site, problems)
    except (AttributeError, TypeError, KeyError) as e:
        problems.append(f'contenu de forme inattendue : un champ n\'a pas le bon type ({e}). '
                        'Vérifie la dernière modification faite à la main sur GitHub, ou annule-la.')
        return problems


def _check(site, problems):
    content = {}
    for name in ['accueil', 'agenda', 'sports', 'projets', 'mandat-bds']:
        try:
            content[name] = json.load(open(os.path.join(site, 'content', name + '.json'), encoding='utf-8'))
        except Exception as e:  # fichier illisible : le site affichera un message d'erreur
            problems.append(f'{name}.json illisible ({e})')
            content[name] = [] if name in ('agenda', 'sports', 'projets') else {}
    images = set('img/' + f for f in os.listdir(os.path.join(site, 'img')))

    def image(where, value):
        if value and str(value).strip() and str(value).strip() not in images:
            problems.append(f'{where} : image introuvable « {value} »')

    def link(where, value):
        if value and str(value).strip() and not LINK.match(str(value).strip()):
            problems.append(f'{where} : lien à vérifier « {value} » (il doit commencer par https://)')

    def color(where, colors):
        for k in ('fond', 'accent'):
            v = (colors or {}).get(k)
            if v and not COLOR.match(str(v).strip()):
                problems.append(f'{where} : couleur « {v} » ignorée (format attendu #12ab34 ou #fff)')

    def training(where, slots):
        for s in slots or []:
            if s and str(s.get('jour', '')).lower() not in DAYS:
                problems.append(f'{where} : jour d\'entraînement « {s.get("jour")} » inconnu')

    def photos(where, raw):
        image(where + ' (logo)', raw.get('logo'))
        image(where + ' (grande photo)', raw.get('photo_une'))
        for p in raw.get('photos') or []:
            image(where + ' (galerie)', (p or {}).get('image'))

    ids, names = {}, {}
    for kind, items in (('sport', content['sports']), ('projet', content['projets'])):
        for raw in items or []:
            if not isinstance(raw, dict):
                continue
            i = identifier(raw.get('id') or raw.get('nom'))
            where = f'{kind} « {raw.get("nom") or "?"} »'
            if not i:
                problems.append(f'{where} : nom manquant (il est ignoré)')
                continue
            if i in ids:
                problems.append(f'{where} : même identifiant « {i} » que {ids[i]}')
            ids[i] = where
            names[identifier(raw.get('nom'))] = i
            photos(where, raw)
            color(where, raw.get('couleurs'))
            training(where, raw.get('entrainements'))
            link(where + ' (Instagram)', raw.get('instagram') if str(raw.get('instagram', '')).startswith('http') else '')
            for team in raw.get('equipes') or []:
                image(where + ' (logo d\'équipe)', (team or {}).get('logo'))
            for board in [raw.get('mandat')] + list(raw.get('anciens_mandats') or []):
                for g in (board or {}).get('poles') or []:
                    image(where + ' (mandat)', (g or {}).get('photo'))
                    for m in (g or {}).get('membres') or []:
                        image(where + ' (mandat)', (m or {}).get('photo'))
            for e in raw.get('evenements') or []:
                image(where + ' (événement)', (e or {}).get('photo'))

    for e in content['agenda'] or []:
        if not isinstance(e, dict):
            continue
        where = f'agenda « {e.get("nom") or "?"} »'
        if not e.get('nom') or not e.get('date'):
            problems.append(f'{where} : nom ou date manquant (ignoré)')
            continue
        if not DATE.match(str(e['date'])):
            problems.append(f'{where} : date « {e["date"]} » au mauvais format')
        if e.get('date_fin') and str(e['date_fin'])[:10] < str(e['date'])[:10]:
            problems.append(f'{where} : la date de fin est avant la date de début')
        owner = identifier(e.get('projet_autre')) or identifier(e.get('projet')) or 'bds'
        if owner not in ids and owner not in ('bds', 'all') and owner not in names:
            problems.append(f'{where} : sport ou projet « {owner} » inconnu')
        link(where, e.get('lien_billetterie'))

    home = content['accueil'] or {}
    for p in home.get('photos') or []:
        image('accueil (photos)', (p or {}).get('image'))
    image('accueil (prochain événement)', (home.get('prochain_evenement') or {}).get('photo'))
    link('accueil (prochain événement)', (home.get('prochain_evenement') or {}).get('lien_billetterie'))
    for p in home.get('partenaires') or []:
        image('partenaire « %s »' % (p or {}).get('nom'), (p or {}).get('logo'))
        link('partenaire « %s »' % (p or {}).get('nom'), (p or {}).get('lien'))
    for k in ('lien_app_store', 'lien_google_play'):
        link('appli KRT', (home.get('krt') or {}).get(k))
    link('licence (Lydia)', (home.get('licence') or {}).get('lien_lydia'))
    legal = home.get('mentions_legales') or {}
    missing = [label for key, label in (('denomination', 'dénomination'), ('rna', 'numéro RNA'), ('adresse', 'adresse du siège'),
                                        ('telephone', 'téléphone'), ('responsables', 'directeurs de la publication'),
                                        ('qualite', 'leur qualité'), ('conservation', 'durée de conservation'))
               if not str(legal.get(key) or '').strip()]
    if missing:
        problems.append('mentions légales à compléter dans le CMS (Accueil) : ' + ', '.join(missing))
    for g in (content['mandat-bds'] or {}).get('poles') or []:
        for m in (g or {}).get('membres') or []:
            image('mandat du BDS', (m or {}).get('photo'))
    for old in (content['mandat-bds'] or {}).get('anciens_mandats') or []:
        for m in (old or {}).get('membres') or []:
            image('ancien mandat du BDS « %s »' % (old or {}).get('titre', '?'), (m or {}).get('photo'))
    for f in unused_images(site):
        problems.append(f'img/{f} n\'est utilisée nulle part : tu peux la supprimer (Pages CMS > Media)')
    return problems


def unused_images(site):
    """Images du dossier img/ citées ni dans le contenu, ni dans la page, les styles ou le code."""
    text = open(os.path.join(site, 'index.html'), encoding='utf-8').read()
    for folder in ('content', 'assets'):
        for root, _, files in os.walk(os.path.join(site, folder)):
            for f in files:
                if f != 'image-sizes.js' and f.endswith(('.json', '.js', '.css')):
                    text += open(os.path.join(root, f), encoding='utf-8').read()
    return sorted(f for f in os.listdir(os.path.join(site, 'img')) if not f.startswith('.') and f not in text)


if __name__ == '__main__':
    site = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    errors, warnings = split(check(site))
    for p in errors:
        print('BLOQUANT :', p)
    for p in warnings:
        print('À vérifier :', p)
    if not errors and not warnings:
        print('Contenu OK')
    sys.exit(1 if errors else 0)
