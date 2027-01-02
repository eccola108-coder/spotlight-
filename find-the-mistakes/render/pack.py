"""python pack.py RENDER_DIR PACK_DIR  — PNG → WebP. The pictures as in correct-order/render/pack.py (the still one and, for every frame, only the part
that differs from it; s_… the same small, for the windows of the clock). clock.bin: the body of the clock and its movable parts."""
import sys, os, json, concurrent.futures as cf
here = os.path.dirname(os.path.abspath(__file__))
sys.path[0] = os.path.join(here, '../../correct-order/render')
import pack as P
NAMES = ['term', 'santa', 'five', 'mum', 'hot']


def clock():
    def part(n, q, k):
        a = P.load(f'{P.src}/{n}.png')
        a[a[..., 3] < 2] = 0
        im = P.im8(a)
        return P.webp(im.resize((round(im.width * k), round(im.height * k)), P.Image.LANCZOS) if k < 1 else im, q, 92)
    return P.write('clock', [part('clock_still', 86, 1)] + [part('part_' + n, 88, 1) for n in ('bell0', 'bell1', 'ham', 'hand', 'cog')])


if __name__ == '__main__':
    P.read(here + '/pictures.py')
    print('clock', clock() // 1000, 'KB')
    json.dump(json.load(open(f'{P.src}/clock.json')), open(f'{P.dst}/clock.json', 'w'))
    with cf.ProcessPoolExecutor(int(os.environ.get('JOBS', 4))) as ex:
        res = list(ex.map(P.one, NAMES))
    json.dump({k: v for _, _, i in res for k, v in i.items()}, open(f'{P.dst}/clips.json', 'w'))
    for n, r, _ in res:
        print(n, r[0] // 1000, 'KB, small', r[1] // 1000, 'KB', f'({r[2]} frames missing)' if r[2] else '')
