"""Test de outils/photos.py : une photo est convertie une fois,
puis laissée telle quelle aux passages suivants du robot.

    python3 outils/tests/photos_test.py
"""
import json
import os
import random
import sys
import tempfile

from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import photos  # noqa: E402

with tempfile.TemporaryDirectory() as site:
    photos.IMG, photos.CONTENT = os.path.join(site, 'img'), os.path.join(site, 'content')
    os.makedirs(photos.IMG)
    os.makedirs(photos.CONTENT)
    json.dump([{'photo': 'img/bruit.png'}], open(os.path.join(photos.CONTENT, 'sports.json'), 'w'))
    rng = random.Random(1)  # bruit : une photo que la compression n'arrive pas à rendre légère
    Image.frombytes('RGB', (1200, 900), bytes(rng.getrandbits(8) for _ in range(1200 * 900 * 3))).save(
        os.path.join(photos.IMG, 'bruit.png'))
    photos.main()
    webp = os.path.join(photos.IMG, 'bruit.webp')
    assert os.listdir(photos.IMG) == ['bruit.webp'], os.listdir(photos.IMG)
    assert 'img/bruit.webp' in open(os.path.join(photos.CONTENT, 'sports.json')).read()
    first = open(webp, 'rb').read()
    assert len(first) > photos.MAX_BYTES  # le cas à surveiller : toujours au-dessus de 300 Ko
    photos.main()
    assert open(webp, 'rb').read() == first, 'photo réenregistrée au deuxième passage'
print('PHOTOS OK')
