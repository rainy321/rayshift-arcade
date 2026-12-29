# Can the player and the scoreboard disagree?

**RayShift · Event Mini Game · Workflow case study**

The booth PC has two views. A player sees the bright ring on one screen. People in line see a score on another. If a last-millisecond shot counts on one and misses on the other, even a beautiful game loses credibility.

I used an AI coding assistant to implement a browser game and a separate Python scorer. The design decision was to pass twelve integer shot times to the local scorer. A player name, final score and video recording are all unnecessary. The scorer reconstructs each hit against the same fixed course.

## Where PyCharm changed the implementation

The build used PyCharm Community Edition 2020.2.2's offline formatter and project inspector on the Python package with a [project inspection profile](project/.idea/inspectionProfiles/RayShift.xml). A test helper initially returned either raw file bytes or a decoded scoreboard depending on the requested path. Several tests treated both return types as dictionaries. Those tests happened to pass when the correct path was used.

PyCharm raised seven string-indexing warnings in the test client. The assistant used those findings to separate fetching a file from validating a scoreboard. The [score reader](project/booth/check_booth.py) now checks for the day, count and top rows before callers use them.

```python
def scores(port, data=None) -> dict:
    value = json.loads(api(port, "/scores", data))
    assert isinstance(value, dict) and set(value) == {"day", "count", "top"}
    return value
```

The inspector also highlighted an assumption in the [HTTP handler](project/booth/server.py). The standard library knows only about a generic server. The next revision made the concrete booth type explicit and moved the Python modules into a package. The code now runs from the project directory with `python -m booth`.

The [inspection log summary](checks/ide-issues.json) shows eight type notices in the second pass and zero in the final pass. Several early references were missing because the isolated IDE setup lacked interpreter or stub paths. The isolated inspection configuration was corrected first, so setup errors could be distinguished from project issues. The final pass still flagged the two HTTP method names and six spelling items. Those correspond to required names, headers and test identifiers. [Tool and version notes](TOOLING.md) document the exact scope of this check.

## How I tested the result

The assistant generated a runner for every integer millisecond of all twelve sweeps. A separate Python test compares its answer with the JavaScript result. Three checks answer three different questions.

| Question | Reproduction | Observed |
| --- | --- | --- |
| Do the two scorers agree? | [JavaScript runner](tests/runs.cjs) and [Python comparison](tests/compare.py) | 25,200 shot positions and 128 full replays agreed. |
| Does one player inherit another's score? | Restart the same state machine 10,000 times. | All 120,000 simulated shots completed. Each new run began empty. |
| What happens when the same result arrives twice? | [Send the same run ID twice](project/booth/check_booth.py), then test 25 distinct runs and a day change. | One row for the duplicate, top ten in a stable order, new day starts empty. |

These tests measure software behavior. They leave an important booth question open. Can a first-time visitor identify the right moment on a real touchscreen? My next experiment would measure how many visitors need a hint, and try wider timing windows if touch latency makes the last few shots feel unfair.

[Play RayShift](https://rainy321.github.io/rayshift-arcade/) · [Watch two simulated rounds](https://youtu.be/EBMsAk0qMY8) · [Run the checks](README.md#reproduce-the-checks)

*This was a solo, AI-assisted build. The JetBrains tool used was PyCharm. AI helped generate the implementation, tests and write-up. All numbers above come from local software runs.*
