"""Select a reproducible timing course. The same normalized optics drive the game and scoring."""
import json
import math
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "web" / "course.js"
POSITIONS = (-.32, .52, -.55, .18, .64, -.50, .09, -.68, .35, -.14, .58, -.38)
LIMIT_MS = 2100
HOLD_MS = 360


def normalized_height(spec, elapsed_ms):
    return math.sin(spec["phase"] + (2 * math.pi * elapsed_ms) / spec["period"])


def windows(spec):
    """Enumerate disjoint intervals where a tap can hit. Use integer milliseconds."""
    groups = []
    active = None
    for t in range(LIMIT_MS):
        if abs(normalized_height(spec, t) - spec["y"]) <= spec["radius"]:
            if active is None:
                active = [t, t]
                groups.append(active)
            active[1] = t
        else:
            active = None
    return [g for g in groups if g[0] > 0 and g[1] < LIMIT_MS - 1]


def make_course():
    levels = []
    for i, target in enumerate(POSITIONS):
        radius = round(.226 - i * .006, 3)
        period = 2170 - i * 56
        # Alternate primary sweep direction and vary the first crossing. Require
        # two complete chances so missing the first one isn't a forced miss.
        choices = []
        for direction in (1, -1):
            at = math.asin(target)
            if direction < 0:
                at = math.pi - at
            for crossing in range(375, 806, 25):
                phase = at - 2 * math.pi * crossing / period
                item = dict(y=target, radius=radius, period=period, phase=round(phase, 10))
                if abs(normalized_height(item, 0) - target) < .36:
                    continue
                spans = windows(item)
                if len(spans) < 2 or spans[0][0] < 260:
                    continue
                widths = [b - a + 1 for a, b in spans]
                if min(widths) < 70:
                    continue
                quality = (abs(crossing - (525 + (i * 89) % 240)) +
                           80 * int(direction != (1 if i % 2 else -1)) +
                           60 * int(len(spans) != 2))
                choices.append((quality, item))
        if not choices:
            raise ValueError("No accessible aim window for level " + str(i + 1))
        levels.append(min(choices, key=lambda pair: pair[0])[1])
    return dict(id="FS01", limit=LIMIT_MS, hold=HOLD_MS, levels=levels)


def hit_result(level, ms, streak):
    if ms is None:
        return "late", 0
    if type(ms) is not int or not 0 <= ms < LIMIT_MS:
        raise ValueError("unexpected timing")
    distance = abs(normalized_height(level, ms) - level["y"]) / level["radius"]
    if distance > 1:
        return "miss", 0
    centered = distance <= .34
    return ("center" if centered else "hit"), (100 if centered else 60) + min(streak, 5) * 10


def tally(course, times):
    if not isinstance(times, list) or len(times) != len(course["levels"]):
        raise ValueError("expected one timing per shot")
    score = hits = centers = chain = longest = 0
    for spec, ms in zip(course["levels"], times):
        grade, points = hit_result(spec, ms, chain)
        if points:
            hits += 1
            chain += 1
        else:
            chain = 0
        centers += int(grade == "center")
        score += points
        longest = max(longest, chain)
    return dict(score=score, hits=hits, centers=centers, streak=longest)


def main():
    course = make_course()
    DATA.parent.mkdir(exist_ok=True, parents=True)
    js = 'globalThis.RAY_COURSE=' + json.dumps(course, separators=(',', ':')) + ';\n'
    DATA.write_bytes(js.encode("ascii"))
    aggregate = []
    for index, item in enumerate(course["levels"]):
        spans = windows(item)
        widths = [b - a + 1 for a, b in spans]
        print(index + 1, spans, "width", min(widths))
        aggregate.extend(widths)
    print("Median window in ms", median(aggregate))


if __name__ == "__main__":
    main()
