from pathlib import Path
import base64, json,subprocess,sys
src=Path(__file__).resolve().parent
proj=src.parent
p=src/'node_modules'
def enc(path):
 return base64.b64encode(path.read_bytes()).decode('ascii')
def font(name,lang):
 return enc(p/'@fontsource-variable'/name/'files'/(name+'-'+lang+'-wght-normal.woff2'))
def bank(dirname,glob):
 return json.dumps({a.stem:enc(a) for a in sorted((src/dirname).glob(glob))},separators=(',',':'))
bld='snap' if 'snap' in sys.argv else 'lesson'
js=subprocess.check_output([p/'.bin/esbuild',src/(bld+'.js'),'--bundle','--minify','--legal-comments=none'],text=True)
assert js.count('MODEL_BYTES')==1
page=(src/('snap.html' if bld=='snap' else 'page.html')).read_text()
if bld!='snap':
 page=page.replace('FREDOKA',font('fredoka','latin')).replace('NUNITO_CYR',font('nunito','cyrillic')).replace('NUNITO_EN',font('nunito','latin'))
 page=page.replace('/*CSS*/',(src/'look.css').read_text())
 page=page.replace('AUDIO_JSON',bank('voices','*.mp3')).replace('STILLS_JSON',bank('fallback','*.webp'))
lic='\n'.join((p/d/'LICENSE').read_text() for d in ['three','@fontsource-variable/fredoka','@fontsource-variable/nunito'])
js=js.replace('MODEL_BYTES',enc(proj.parent/'pip-and-peep'/'Pip-and-Peep.glb')).replace('</script','<\\/script')
page=page.replace('/*BUNDLE*/',js).replace('LICENCE_FONTS_AND_THREE',lic)
(proj/('snap.html' if bld=='snap' else 'This_That_These_Those_3D.html')).write_text(page)
