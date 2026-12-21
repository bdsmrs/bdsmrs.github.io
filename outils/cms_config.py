"""Met à jour les listes déroulantes de Pages CMS (.pages.yml) à partir du contenu.

Agenda → « Sport ou projet concerné » : liste des sports et projets du CMS (plus « BDS » et « Tout le BDS »).
Un sport ou projet ajouté depuis le CMS peut être choisi tout de suite grâce au champ « Autre »,
puis apparaît dans la liste dès que le robot GitHub (outils/build.py) a tourné, une à deux minutes après.
"""
import json
import os
import unicodedata
import re

import yaml

FIXED_OWNERS = [
    {'name': 'bds', 'label': 'BDS (événement du bureau)'},
    {'name': 'all', 'label': 'Tout le BDS (affiché avec tous les filtres)'},
]


def identifier(value):
    s = unicodedata.normalize('NFD', str(value or '').strip().lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9-]', '', s)


class _Dumper(yaml.SafeDumper):
    def ignore_aliases(self, data):
        return True


def _field(fields, name):
    return next((f for f in fields if f.get('name') == name), None)


def owners(site):
    load = lambda n: json.load(open(os.path.join(site, 'content', n + '.json'), encoding='utf-8'))
    out = list(FIXED_OWNERS)
    for p in load('projets'):
        i = identifier(p.get('id') or p.get('nom'))
        if i:
            out.append({'name': i, 'label': f"Projet · {p.get('nom') or i}"})
    for s in load('sports'):
        i = identifier(s.get('id') or s.get('nom'))
        if i:
            out.append({'name': i, 'label': f"Sport · {s.get('nom') or i}"})
    return out


MASTER = os.path.join('outils', 'pages-cms.yml')


def sync(site):
    """Réécrit .pages.yml. La copie visible outils/pages-cms.yml fait foi : elle part dans le zip envoyé sur GitHub,
    alors que .pages.yml, fichier caché, n'y est pas. Le robot recrée donc les formulaires du CMS tout seul."""
    path = os.path.join(site, '.pages.yml')
    master = os.path.join(site, MASTER)
    text = open(master if os.path.exists(master) else path, encoding='utf-8').read()
    current = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
    head = ''.join(l for l in text.splitlines(True) if l.startswith('#'))
    conf = yaml.safe_load(text)
    blocks = {c['name']: c for c in conf['content']}

    agenda = blocks['agenda']['fields']
    i = next(k for k, f in enumerate(agenda) if f['name'] == 'projet')
    agenda[i] = {
        'name': 'projet',
        'label': 'Sport ou projet concerné',
        'type': 'select',
        'description': "Un match choisi avec un sport apparaît aussi sur la page de ce sport (« Prochains matchs »). "
                       "Un événement d'un projet apparaît sur la page du projet "
                       "(« Billetterie ouverte » s'il a un lien).",
        'options': {'values': owners(site), 'placeholder': 'Choisir dans la liste'},
    }
    other = {
        'name': 'projet_autre',
        'label': "Autre (seulement s'il n'est pas dans la liste)",
        'type': 'string',
        'description': "Pour un sport ou un projet ajouté récemment et pas encore dans la liste : "
                       "écris son nom. Laisse vide sinon.",
    }
    if _field(agenda, 'projet_autre'):
        agenda[[f['name'] for f in agenda].index('projet_autre')] = other
    else:
        agenda.insert(i + 1, other)
    blocks['agenda']['description'] = ("Les événements passés disparaissent tout seuls. "
                                       "Choisis le sport ou le projet concerné dans la liste : "
                                       "un match apparaît aussi sur la page de son sport.")

    licence = _field(blocks['accueil']['fields'], 'licence')
    if licence and not _field(licence['fields'], 'saison'):
        licence['fields'].insert(0, {'name': 'saison', 'label': 'Saison (ex. 2026-2027)', 'type': 'string',
                                     'description': "Apparaît dans l'e-mail de demande de licence. "
                                                    "À changer chaque été."})

    for name, what in (('sports', 'sport'), ('projets', 'projet')):
        f = _field(blocks[name]['fields'], 'id')
        f['label'] = 'Identifiant technique (facultatif)'
        f['required'] = False
        f['description'] = (f"Laisse vide pour un nouveau {what} : il est créé à partir du nom. "
                            f"Ne le change jamais pour un {what} existant (c'est l'adresse de sa page).")
        f['pattern'] = {'regex': '^[a-z0-9-]*$',
                        'message': 'Uniquement des lettres minuscules sans accent, des chiffres ou des tirets.'}

    out = yaml.dump(conf, Dumper=_Dumper, allow_unicode=True, sort_keys=False, width=100)
    out = head + '\n' + out.replace('\n- name: ', '\n\n- name: ')
    if os.path.exists(master) and out != text:
        open(master, 'w', encoding='utf-8').write(out)
    if out != current:
        open(path, 'w', encoding='utf-8').write(out)
        return True
    return False


if __name__ == '__main__':
    import sys
    here = os.path.dirname(os.path.abspath(__file__))
    site = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(here), 'site')
    print('mis à jour' if sync(site) else 'déjà à jour')
