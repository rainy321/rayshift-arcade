"""End-to-end scoring and kiosk acceptance checks. Launch a transient local server."""
import http.client
import json
import sqlite3
import tempfile
import threading
from contextlib import closing
from datetime import date, timedelta
from pathlib import Path
from .course import LIMIT_MS, make_course, windows, tally
from .server import Booth, MODEL, FILES, rank


def api(port, path, data=None):
    address = "127.0.0.1:" + str(port)
    with closing(http.client.HTTPConnection("127.0.0.1", port, timeout=6)) as conn:
        if data is not None:
            conn.request("POST", path, json.dumps(data),
                         {"Content-Type": "application/json", "Origin": "http://" + address})
        else:
            conn.request("GET", path)
        response = conn.getresponse()
        result = response.read()
        assert response.status == 200, response.status
        return result


def scores(port, data=None) -> dict:
    value = json.loads(api(port, "/scores", data))
    assert isinstance(value, dict) and set(value) == {"day", "count", "top"}
    return value


def test_kiosk():
    assert make_course() == MODEL
    times = []
    for level in MODEL["levels"]:
        intervals = windows(level)
        assert len(intervals) >= 2
        assert all(end - begin + 1 >= 70 for begin, end in intervals)
        start, end = intervals[0]
        times.append((start + end) // 2)
    gold = tally(MODEL, times)
    assert gold == dict(score=1650, hits=12, centers=12, streak=12)
    assert tally(MODEL, [None] * 12)["score"] == 0
    for invalid in (True, LIMIT_MS, -1, "89", 5.5):
        try:
            tally(MODEL, [invalid] * 12)
        except ValueError:
            continue
        raise AssertionError("non-integer input accepted")
    with tempfile.TemporaryDirectory() as directory:
        database = Path(directory) / "fixture.sqlite3"
        with Booth(0, database) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            port = server.server_port
            try:
                assert scores(port)["top"] == []
                for f in FILES:
                    assert api(port, "/" + f)
                assert api(port, "/") == api(port, "/?board=1")
                first = {"id": "testbeam00001", "course": "FS01", "shots": times}
                play = scores(port, first)
                assert play["count"] == 1
                assert play["top"][0]["score"] == 1650
                assert scores(port, first) == play
                for i in range(2, 26):
                    data = {"id": "testbeam" + str(i).zfill(5), "course": "FS01",
                            "shots": [None] * (i % 12) + times[i % 12:]}
                    scores(port, data)
                current = scores(port)
                assert current["count"] == 25 and len(current["top"]) == 10
                assert current["top"][0]["n"] == 1
                assert current["top"][1]["n"] == 12
                assert json.dumps(current).find("testbeam") == -1
            finally:
                server.shutdown()
                thread.join(timeout=4)
        day = date.today()
        assert rank(database, day.isoformat()) == current
        tomorrow = str(day + timedelta(days=1))
        assert not rank(database, tomorrow)["top"]
        fresh = rank(database, tomorrow, dict(first, id="newround01"))
        assert fresh["count"] == 1
        with closing(sqlite3.connect(database)) as conn:
            assert conn.execute("SELECT count(*) FROM plays").fetchone()[0] == 1
            fields = [t[1] for t in conn.execute("PRAGMA table_info(plays)")]
            assert fields == ["n", "event_day", "nonce", "score", "hits", "centers", "streak"]
    print(
        "Verified 12 targets, separate screen, 25 runs, tied-score order, duplicate handling, restart, daily rollover and input boundaries.")


if __name__ == "__main__":
    test_kiosk()
