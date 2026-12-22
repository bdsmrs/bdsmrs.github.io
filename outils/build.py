"""Prépare le site après une modification du contenu, du code ou des images (le robot GitHub la lance à chaque fois).

    python3 outils/build.py            → met à jour le site (tailles d'images, listes du CMS, numéros de version)
    python3 outils/build.py --preview out/apercu.html
                                        → en plus, crée l'aperçu en un seul fichier (contenu, styles et code intégrés)

Ce que fait la commande :
  1. assets/js/image-sizes.js : largeur et hauteur de chaque image de img/ (équilibre des galeries) ;
  2. .pages.yml : la liste déroulante « Sport ou projet concerné » de l'agenda reprend les sports et projets du CMS ;
  3. index.html : numéro de version des fichiers style.css et main.js (le navigateur recharge la nouvelle version) ;
  4. vérifie le contenu (content/*.json) : une erreur bloquante (fichier illisible, image introuvable) fait échouer
     la commande, et donc le robot (le site en ligne ne change pas) ; les simples oublis sont signalés sans bloquer.
"""
import hashlib
import json
import os
import re
import subprocess
import sys

from PIL import Image

OUTILS = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(OUTILS)  # le dossier outils/ est à la racine du site
JS = os.path.join(SITE, 'assets', 'js')
CONTENT = ['accueil', 'agenda', 'sports', 'projets', 'mandat-bds']
sys.path.insert(0, OUTILS)
import content_check  # noqa: E402
import cms_config  # noqa: E402
import rapport as report  # noqa: E402


def write_if_changed(path, text):
    old = open(path, encoding='utf-8').read() if os.path.exists(path) else None
    if old != text:
        open(path, 'w', encoding='utf-8').write(text)
        return True
    return False


def image_sizes():
    sizes = {}
    img = os.path.join(SITE, 'img')
    for f in sorted(os.listdir(img)):
        if f.lower().endswith(('.webp', '.jpg', '.jpeg', '.png', '.gif', '.avif')):
            with Image.open(os.path.join(img, f)) as im:
                sizes['img/' + f] = [im.width, im.height]
    # deux affiches dont la proportion historique (arrondie) est gardée pour ne rien décaler
    legacy = json.load(open(os.path.join(OUTILS, 'legacy_ratios.json')))
    for k, ratio in legacy.items():
        sizes[k] = [1000, round(ratio * 1000)]
    lines = ['/* Fichier créé automatiquement par outils/build.py :',
             '   largeur et hauteur de chaque image du dossier img/. Ne pas modifier à la main. */',
             'export const IMAGE_SIZES = {']
    lines += [f'  {json.dumps(k)}: [{w}, {h}],' for k, (w, h) in sorted(sizes.items())]
    lines.append('};\n')
    write_if_changed(os.path.join(JS, 'image-sizes.js'), '\n'.join(lines))
    return len(sizes)


VERSION = re.compile(r'\?v=[0-9a-f]+')
IMPORT = re.compile(r"""(from\s+['"]\./[\w-]+\.js)(\?v=[0-9a-f]+)?(['"])""")


def stamp_versions():
    """?v=… sur style.css, main.js et chaque import entre modules : change dès que le code change.
    Ainsi un visiteur ne mélange jamais l'ancien et le nouveau code, et chaque module n'est chargé qu'une fois."""
    h = hashlib.sha1()
    files = []
    for root, _, names in os.walk(os.path.join(SITE, 'assets')):
        for f in sorted(names):
            if f.endswith(('.js', '.css')):  # le code et les styles (pas les icônes de assets/icones)
                files.append(os.path.join(root, f))
    for p in sorted(files):
        h.update(VERSION.sub('', open(p, encoding='utf-8').read()).encode())
    v = h.hexdigest()[:10]
    for p in files:
        if p.endswith('.js'):
            s = open(p, encoding='utf-8').read()
            write_if_changed(p, IMPORT.sub(lambda m: f'{m.group(1)}?v={v}{m.group(3)}', s))
    p = os.path.join(SITE, 'index.html')
    s = open(p, encoding='utf-8').read()
    s2 = re.sub(r'(assets/css/style\.css|assets/js/main\.js)(\?v=[0-9a-f]+)?"', lambda m: f'{m.group(1)}?v={v}"', s)
    # tous les modules demandés d'un coup, avec la feuille de style, au lieu de vagues successives (ouverture plus rapide)
    preload = ''.join(f'<link rel="preload" href="content/{name}.json" as="fetch" crossorigin>\n' for name in CONTENT)
    preload += ''.join(f'<link rel="modulepreload" href="assets/js/{os.path.basename(f)}?v={v}">\n'
                       for f in sorted(files) if f.endswith('.js') and not f.endswith('main.js'))
    s2 = re.sub(r'<link rel="(modulepreload|preload" href="content/)[^\n]*\n', '', s2)
    s2 = re.sub(r'<link rel="stylesheet" href="assets/css/style\.css[^\n]*\n', lambda m: m.group(0) + preload, s2,
                count=1)
    write_if_changed(p, s2)
    return v


def preview(out):
    page = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read()
    css = open(os.path.join(SITE, 'assets', 'css', 'style.css'), encoding='utf-8').read()
    bundle = out + '.bundle.js'
    subprocess.run(['node', os.path.join(OUTILS, 'bundle.js'), JS, 'main.js', bundle], check=True)
    code = open(bundle, encoding='utf-8').read()
    os.remove(bundle)
    content = {n: json.load(open(os.path.join(SITE, 'content', n + '.json'), encoding='utf-8')) for n in CONTENT}
    data = json.dumps(content, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    page, n1 = re.subn(r'<link rel="stylesheet" href="assets/css/style\.css(\?v=[0-9a-f]+)?">',
                       lambda m: '<style>\n' + css + '</style>', page)
    inline = '<script>window.BDS_CONTENT=' + data + ';</script>\n<script>' + code + '</script>'
    script = r'<script type="module" src="assets/js/main\.js(\?v=[0-9a-f]+)?"></script>'
    page, n2 = re.subn(script, lambda m: inline, page)
    assert n1 == 1 and n2 == 1, 'index.html : feuille de style ou script introuvable'
    open(out, 'w', encoding='utf-8').write(page)
    return len(page)


if __name__ == '__main__':
    errors, warnings = content_check.split(content_check.check(SITE))
    for p in errors:
        report.error('Contenu', p)
    for p in warnings:
        report.warning('Contenu', p)
    n = image_sizes()
    changed = cms_config.sync(SITE)
    v = stamp_versions()
    print(f'images {n} · liste du CMS {"mise à jour" if changed else "à jour"} · version {v}')
    lines = [f'❌ {p}' for p in errors] + [f'⚠️ {p}' for p in warnings]
    report.summary('Contenu', lines or ['✅ Contenu vérifié, rien à signaler.'])
    if changed:
        report.summary('Pages CMS', ['La liste « Sport ou projet concerné » de l\'agenda a été mise à jour.'])
    if '--preview' in sys.argv:
        out = sys.argv[sys.argv.index('--preview') + 1]
        print('aperçu', preview(out), 'octets →', out)
    if errors:
        sys.exit(1)
