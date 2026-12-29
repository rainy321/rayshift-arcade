"""Replay actual JavaScript grade decisions independently in Python."""
from pathlib import Path
import json
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'project' / 'booth'))
from course import tally, hit_result, make_course

folder = HERE.parent / 'checks'
game = make_course()
observed = (folder / 'hit-zones.txt').read_text(encoding='utf8')
expect = ''.join(hit_result(s, t, 0)[0][0] for s in game['levels'] for t in range(game['limit']))
assert observed == expect and len(expect) == 25200
cases = json.loads((folder / 'cross-tests.json').read_bytes())
for case in cases:
    shots = case.pop('played')
    case.pop('chain')
    assert tally(game, shots) == case
print('Python and JS agreed on all 25,200 timestamps and',len(cases),'full games.')
