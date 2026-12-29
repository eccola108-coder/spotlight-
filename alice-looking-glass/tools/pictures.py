# The five paintings -> webp for the deck, plus two round faces for the speaker names.
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
names = {'29c830d9':'cravat','5ed81a46':'king-queen','6bda44d4':'unbirthday','d814ad7f':'paper','038f93b6':'presents'}
for k,n in names.items():
    im = Image.open(f'{src}/{k}-image.png').convert('RGB')
    im.save(f'{out}/{n}.webp', quality=88, method=6)
def face(k, box, name):
    im = Image.open(f'{src}/{k}-image.png').convert('RGB').crop(box).resize((168,168), Image.LANCZOS)
    im.save(f'{out}/{name}.webp', quality=88, method=6)
face('29c830d9', (735,185,925,375), 'face-alice')
face('29c830d9', (1170,20,1490,340), 'face-humpty')
