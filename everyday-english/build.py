"""Puts the pictures and the font into one file: python3 build.py -> Everyday_English_Ex2.html"""
import base64, pathlib, re
here = pathlib.Path(__file__).parent
kinds = {'.webp': 'image/webp', '.woff2': 'font/woff2'}
def data(m):
    f = here / 'assets' / m.group(1)
    return f'data:{kinds[f.suffix]};base64,' + base64.b64encode(f.read_bytes()).decode()
page = re.sub(r'@@([\w.-]+)@@', data, (here / 'src/index.html').read_text('utf-8'))
page += '\n<!-- Font: Onest, Copyright 2021 The Onest Project Authors (https://github.com/simpals/onest), SIL Open Font License 1.1, https://scripts.sil.org/OFL -->\n'
out = here / 'Everyday_English_Ex2.html'
out.write_text(page, 'utf-8')
print(out.name, round(len(page) / 1024), 'KB')
