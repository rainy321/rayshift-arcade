"""Optional self-contained two-screen booth. No sign-in, network service or tracking."""
import argparse
import json
import re
import sqlite3
from contextlib import closing
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import cast
from urllib.parse import urlsplit

from .course import DATA, ROOT, tally

FILES = frozenset(("index.html", "ui.css", "engine.js", "course.js", "draw.js", "app.js"))
MODEL = json.loads(DATA.read_text(encoding="ascii").split("=", 1)[1].rstrip(";\n"))
RUN_ID = re.compile(r'[0-9a-z]{9,32}\Z')


def default_db():
    return Path.home() / ".rayshift" / "scores.sqlite3"


def connect(file):
    return sqlite3.connect(str(file), timeout=3)


def setup(db):
    db.parent.mkdir(parents=True, exist_ok=True)
    with closing(connect(db)) as conn, conn:
        conn.execute("CREATE TABLE IF NOT EXISTS plays (n INTEGER PRIMARY KEY, "
                     "event_day TEXT NOT NULL, nonce TEXT UNIQUE NOT NULL, "
                     "score INTEGER, hits INTEGER, centers INTEGER, streak INTEGER)")


def rank(db, day, entry=None):
    """Keep score only, not participant names or raw reaction times."""
    with closing(connect(db)) as conn, conn:
        conn.row_factory = sqlite3.Row
        if entry is not None:
            if not isinstance(entry, dict) or set(entry) != {"id", "course", "shots"}:
                raise ValueError("bad submission")
            nonce = entry["id"]
            if not isinstance(nonce, str) or RUN_ID.fullmatch(nonce) is None or entry["course"] != MODEL['id']:
                raise ValueError("incompatible entry")
            points = tally(MODEL, entry["shots"])
            conn.execute("INSERT OR IGNORE INTO plays(event_day,nonce,score,hits,centers,streak) "
                         "VALUES(?,?,?,?,?,?)", (day, nonce, points['score'], points['hits'],
                                                 points['centers'], points['streak']))
            conn.execute("DELETE FROM plays WHERE event_day != ?", (day,))
        total = conn.execute("SELECT count(*) FROM plays WHERE event_day = ?", (day,)).fetchone()[0]
        top = conn.execute("SELECT n,score,hits,centers,streak FROM plays WHERE event_day = ? "
                           "ORDER BY score DESC, centers DESC, streak DESC, n ASC LIMIT 10", (day,))
        return {"day": day, "count": total, "top": [dict(row) for row in top]}


def today():
    return datetime.now().strftime("%Y-%m-%d")


class BoothHandler(BaseHTTPRequestHandler):
    @property
    def booth(self) -> "Booth":
        return cast("Booth", self.server)

    def log_message(self, *_unused):
        """Override the standard handler to avoid visitor or request logs."""

    def _write(self, code, body, kind):
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; object-src 'none'; "
                                                    "frame-ancestors 'none'; base-uri 'none'; form-action 'none'; "
                                                    "img-src 'self' data:; style-src 'self' 'unsafe-inline'")
        self.end_headers()
        self.wfile.write(body)

    def respond(self, status, value):
        self._write(status, json.dumps(value).encode("utf8"), "application/json; charset=utf-8")

    def origin(self):
        return "127.0.0.1:" + str(self.booth.server_port)

    def do_GET(self):
        if self.headers.get("Host") != self.origin():
            return self.respond(400, {"error": "local scoreboard only"})
        part = urlsplit(self.path).path
        name = "index.html" if part == "/" else part[1:]
        if part == "/scores":
            return self.respond(200, rank(self.booth.scores, today()))
        if name not in FILES:
            return self.respond(404, {"error": "unknown page"})
        content_type = {".html": "text/html", ".css": "text/css", ".js": "text/javascript"}[Path(name).suffix]
        return self._write(200, (ROOT / "web" / name).read_bytes(), content_type + "; charset=utf-8")

    def do_POST(self):
        expected = "http://" + self.origin()
        if self.headers.get("Host") != self.origin() or self.headers.get("Origin") != expected:
            return self.respond(403, {"error": "local game required"})
        if self.path != "/scores" or self.headers.get_content_type() != "application/json":
            return self.respond(400, {"error": "expected a score"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 1 <= length <= 512:
                raise ValueError("invalid play size")
            entry = json.loads(self.rfile.read(length))
            result = rank(self.booth.scores, today(), entry)
        except (TypeError, ValueError, RecursionError):
            return self.respond(400, {"error": "invalid play"})
        return self.respond(200, result)


class Booth(ThreadingHTTPServer):
    def __init__(self, port, db):
        self.scores = db
        setup(db)
        super().__init__(("127.0.0.1", port), BoothHandler)


def main():
    parser = argparse.ArgumentParser(description="RayShift offline booth and scoreboard")
    parser.add_argument("--port", type=int, default=8756)
    parser.add_argument("--db", default=str(default_db()))
    args = parser.parse_args()
    with Booth(args.port, Path(args.db)) as server:
        base = "http://127.0.0.1:" + str(server.server_port)
        print("Play    ", base + "/")
        print("Display ", base + "/?board=1")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Booth stopped.")


if __name__ == "__main__":
    main()
