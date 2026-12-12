"""Bundle the 3D preview as a portable HTML file."""
import base64,subprocess
from pathlib import Path
src=Path(__file__).parent.resolve()
project=src.parent
model=base64.b64encode((project/'Pip-and-Peep.glb').read_bytes()).decode()
js=subprocess.check_output([str(src/'node_modules/.bin/esbuild'),str(src/'main.js'),'--bundle','--minify','--legal-comments=none'],text=True)
assert js.count('MODEL_BYTES')==1
page=(src/'page.html').read_text().replace('/*BUNDLE*/',js.replace('MODEL_BYTES',model).replace('</script','<\\/script'))
(project/'Pip-and-Peep.html').write_text('<!--\n'+(src/'THREE-LICENSE.txt').read_text()+'-->\n'+page)
