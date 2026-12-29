# RayShift

[Play now](https://rainy321.github.io/rayshift-arcade/) · [Watch a 47-second demo](https://youtu.be/EBMsAk0qMY8) · [Download the offline game](https://raw.githubusercontent.com/rainy321/rayshift-arcade/main/docs/index.html) · [How the game was built](TOOLING.md) · [MIT license](LICENSE)

![A rotating green mirror steers a beam toward a gold receiver.](docs/playfield.png)

A one-button optical timing game for a crowded booth. The player gets one tap for each of twelve moving beams. Line up the moving aim mark with the gold receiver. No accounts, remote assets, recorded voices or music are required. You can switch between English and simplified Chinese.

## Start a run

Open the standalone file `docs/index.html`, or open `project/web/index.html`. The game is designed for a modern Chromium browser. Use the mouse, touch the playfield or press Space. Press P to pause. A regular hit scores 60, a bullseye scores 100 and consecutive hits add up to 50 points each. All twelve bullseyes score 1,650.

Every player faces the same course. A hands-off run ends after 30.37 seconds of game time. The result resets automatically after 20 seconds. The next player can also start directly from the score screen. A paused run left unattended for a minute resets. File mode uses local browser storage if available and falls back to the current session if that fails.

## Two screens on one computer

With Python 3.10 or later, open a terminal in the `project` folder and run:

```text
python -m booth
```

Open [the playfield](http://127.0.0.1:8756/) and [the second display](http://127.0.0.1:8756/?board=1) in two windows on the same computer. Move the second window to the booth's other monitor. The optional service listens only on the loopback interface. It uses the standard library and shows the top ten scores for the computer's current local day. The display checks for changes about every 2.4 seconds. Press Ctrl+C in the terminal to stop.

The game sends the twelve shot offsets and an anonymous per-run ID to the local service, which recomputes the score. SQLite stores the run ID, day, rank input and score counts, never raw reaction times, browser histories or player names. Prior days are excluded from the list and removed when a new score is recorded. The default database is `~/.rayshift/scores.sqlite3`. Supply `--db` to use a different file. Use one mode throughout an event. A run saved locally while the scoreboard service is unavailable does not sync to that service later.

## How it works

Each target has a normalized height and radius. The optical assembly receives an upward beam. The mirror tangent bisects the incoming and outgoing headings. The same normalized location is converted to a different mirror angle when the board changes from landscape to portrait. Players see the same timing windows on either screen. The game scores the most recently displayed aim position. The timer pauses on focus loss and exceptionally long frame gaps.

Python evaluates possible sweep phases, rejecting starts that offer an immediate free hit and levels without two full opportunities. The first course has a minimum complete window of 86 ms and a median of 137.5 ms. These are computed intervals, not evidence of usability across all audiences.

## Reproduce the checks

From the `project` directory:

```text
python -m booth.course
python -m booth.check_booth
```

From the repository root, with Node 24 and Python 3.12:

```text
node tests/runs.cjs
python tests/compare.py
```

The optional visual checks require @napi-rs/canvas 0.1.100. Install that development dependency locally or set CANVAS_PACKAGE to its path. Run `node tests/harness.cjs` and `node tests/render.cjs`. To recreate the silent English video, set FFMPEG_EXE to an FFmpeg executable with libx264 and run `node tests/demo.cjs --video`. The replay calls the actual game renderer and timing engine with explicitly simulated taps. Its side panel illustrates the two runs. The live second-monitor table is part of the local web app.

The tests cover automated input and timing, the loopback service and local rendering. A real player test with touch hardware and separate physical monitors is still needed. This is a local event game with no identity checks or tamper-proof ranking. Avoid using the score table to allocate valuables.

## Tooling

PyCharm Community Edition 2020.2.2 was used through its offline inspection and formatting tools on the Python course generator, scoring service and integration checks. The inspection profile and a short reproducibility note are included. AI-assisted programming and test design were used. All playfield drawings are generated with code. The implementation uses no licensed game art, real player data, or game-specific third-party APIs.

## License

[MIT](LICENSE) · Wenjie Zhang (rainy321).
