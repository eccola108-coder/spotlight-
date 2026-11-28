"""Round-4: draw the meadow over the bamboo stalks so they are planted in the grass."""
import os
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pandas', 'index.html')
s = open(p).read()
a = s.index('      <svg class="abs meadow"')
b = s.index('      <svg class="abs bam bam--1"')
meadow = s[a:b]
s = s[:a] + s[b:]
anchor = '      <chubby-panda data-mascot class="abs parallax" id="hero-panda"'
assert anchor in s
s = s.replace(anchor, meadow + anchor, 1)
open(p, 'w').write(s)
print('ok')
