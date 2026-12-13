import json
h=open('deck.html').read().replace('%%PEEP%%',open('peep_imgs.json').read())
open('Frank_and_Harry.html','w').write(h)
