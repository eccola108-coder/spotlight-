"""Round-3 fixes: bamboo stalks rooted in the meadow, quiz card height, CHINA label."""
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pandas')


def patch(name, pairs):
    p = os.path.join(D, name)
    s = open(p).read()
    for old, new in pairs:
        assert old in s, (name, old[:80])
        s = s.replace(old, new)
    open(p, 'w').write(s)


patch('slides.css', [
    # stalk bottoms sink ~15px below the meadow surface at their x (meadow: y≈958 at x 980, ≈915 at x 1890, ≈908 at x 1625)
    ('.bam--1 { left: 1000px; top: -70px; width: 110px; height: 1008px; --t: 6.5s; }',
     '.bam--1 { left: 925px; top: -30px; width: 110px; height: 1008px; --t: 6.5s; }'),
    ('.bam--2 { left: 1846px; top: 120px; width: 86px; height: 788px; --t: 5.2s; animation-delay: -2s; }',
     '.bam--2 { left: 1846px; top: 142px; width: 86px; height: 788px; --t: 5.2s; animation-delay: -2s; }'),
    ('.bam--3 { left: 1590px; top: 230px; width: 70px; height: 642px; --t: 7s; animation-delay: -4s; opacity: .9; }',
     '.bam--3 { left: 1590px; top: 280px; width: 70px; height: 642px; --t: 7s; animation-delay: -4s; opacity: .9; }'),
    ('.quiz-box { left: 140px; top: 300px; width: 1180px; min-height: 560px;',
     '.quiz-box { left: 140px; top: 300px; width: 1180px; min-height: 470px;'),
])
patch('scenes.js', [
    ("x: proj([86.0, 38.6])[0], y: proj([86.0, 38.6])[1]", "x: proj([87.6, 38.6])[0], y: proj([87.6, 38.6])[1]"),
])
print('ok')
