"""Photos envoyées depuis Pages CMS : redimensionnées et converties en WebP
(le robot GitHub le lance à chaque modification).

    python3 outils/photos.py

Une image du dossier img/ est retouchée si elle n'est pas en WebP (photo de téléphone en JPEG, PNG, HEIC d'iPhone),
si elle pèse plus de 300 Ko, ou si son plus grand côté dépasse 1600 pixels. Elle est alors :
  - tournée dans le bon sens (photos de téléphone prises en hauteur) ;
  - réduite à 1600 pixels au plus, sans recadrage : toute l'image est gardée, filigrane compris ;
  - enregistrée en WebP (transparence gardée pour les logos) et allégée de ses métadonnées, dont la position GPS.
Les fichiers de content/*.json qui la citent sont mis à jour (img/photo.jpg → img/photo.webp).
Les images déjà légères ne sont jamais réenregistrées, ni un WebP que la compression n'allège presque pas
(sinon il perdrait un peu de qualité à chaque passage du robot). Les GIF (souvent animés) et SVG ne sont pas touchés.
"""
import json
import os
import sys

from PIL import Image, ImageOps

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rapport  # noqa: E402

try:  # photos d'iPhone (HEIC) : lisibles si pillow-heif est installé (c'est le cas sur le robot)
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(SITE, 'img')
CONTENT = os.path.join(SITE, 'content')
MAX_SIDE = 1600
MAX_BYTES = 300_000
QUALITIES = (82, 76, 70)  # on baisse un peu la qualité si la photo reste trop lourde
CONVERTED = ('.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif', '.tif', '.tiff', '.bmp')


def needs_work(path, im):
    ext = os.path.splitext(path)[1].lower()
    return ext != '.webp' or os.path.getsize(path) > MAX_BYTES or max(im.size) > MAX_SIDE


def free_name(base, current):
    """img/<base>.webp, ou <base>-2.webp… si ce nom est déjà pris par une autre image."""
    name, k = base + '.webp', 2
    while os.path.exists(os.path.join(IMG, name)) and name != current:
        name, k = f'{base}-{k}.webp', k + 1
    return name


def save_webp(im, path, icc):
    for quality in QUALITIES:
        # pas de métadonnées (exif=b'') ; le profil de couleurs est gardé (couleurs fidèles des photos d'iPhone)
        im.save(path, 'WEBP', quality=quality, method=6, exif=b'', icc_profile=icc or None)
        if os.path.getsize(path) <= MAX_BYTES:
            break
    return os.path.getsize(path)


def replace_references(old, new):
    """Remplace « img/old » par « img/new » dans content/*.json, sans toucher au reste du fichier."""
    changed = []
    for f in sorted(os.listdir(CONTENT)):
        if not f.endswith('.json'):
            continue
        p = os.path.join(CONTENT, f)
        text = open(p, encoding='utf-8').read()
        out = text
        for ascii_only in (False, True):  # le CMS peut écrire « é » tel quel ou en é
            before, after = (json.dumps('img/' + name, ensure_ascii=ascii_only) for name in (old, new))
            out = out.replace(before, after)
        if out != text:
            open(p, 'w', encoding='utf-8').write(out)
            changed.append(f)
    return changed


def main():
    done, failed = [], []
    for f in sorted(os.listdir(IMG)):
        path = os.path.join(IMG, f)
        base, ext = os.path.splitext(f)
        if not os.path.isfile(path) or ext.lower() not in CONVERTED:
            continue
        try:
            with Image.open(path) as original:
                if not needs_work(path, original):
                    continue
                before = os.path.getsize(path)
                resized = max(original.size) > MAX_SIDE
                icc = original.info.get('icc_profile')
                im = ImageOps.exif_transpose(original)
                has_alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
                im = im.convert('RGBA' if has_alpha else 'RGB')
                im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
                name = free_name(base, f)
                tmp = os.path.join(IMG, '.robot-' + name)
                after = save_webp(im, tmp, icc)
        except Exception as e:  # fichier abîmé ou format inconnu : signalé, le reste continue
            failed.append(f)
            rapport.error('Photos', f'img/{f} : image illisible ({e}). Renvoie-la en JPEG ou en PNG.')
            continue
        if ext.lower() == '.webp' and not resized and after > before * 0.9:  # déjà compressée : on garde l'original
            os.remove(tmp)
            continue
        os.replace(tmp, os.path.join(IMG, name))
        files = []
        if name != f:
            os.remove(path)
            files = replace_references(f, name)
        line = f'img/{f} → img/{name} : {before // 1000} Ko → {after // 1000} Ko, {im.width}×{im.height}'
        if files:
            line += ' (mis à jour dans ' + ', '.join(files) + ')'
        done.append(line)
        print('photo', line)
    rapport.summary('Photos', done or ['Aucune photo à retoucher.'])
    if not done and not failed:
        print('photos : rien à retoucher')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
