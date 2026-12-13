"""Local helper for Tally (started by "Open Tally.cmd").

Serves the page at http://127.0.0.1:8765/tally.html (this computer only)
and writes the page's daily backups to backups/tally-backup-YYYY-MM-DD.json.
Browsers don't let a page opened straight from a file write to folders,
which is why this helper exists.

    python tools/serve.py          # run the helper
    python tools/serve.py --open   # run it (if not already running) and open the page
"""
import json
import os
import re
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
import datetime as dt

ROOT = Path(__file__).resolve().parent.parent
BACKUPS = Path(os.environ.get("TALLY_BACKUP_DIR") or ROOT / "backups")  # override is for testing
HOST = "127.0.0.1"
PORT = int(os.environ.get("TALLY_PORT") or 8765)  # override is for testing
ORIGIN = f"http://{HOST}:{PORT}"
PAGE_URL = f"{ORIGIN}/tally.html"
KEEP = 30
MAX_BODY = 20 * 1024 * 1024
NAME_RE = re.compile(r"^(tally|todo)-backup-\d{4}-\d{2}-\d{2}\.json$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
HIDDEN = ("/backups", "/tools", "/.git", "/.claude")

handoff = {"data": None}  # tasks passed over from a file:// copy of the page


def all_backups():
    """Backup files, oldest first."""
    return sorted((p for p in BACKUPS.glob("*-backup-*.json") if NAME_RE.match(p.name)), key=lambda p: (p.name[-15:], p.name.startswith("tally")))  # same day: current name counts as newer


def latest_backup():
    files = all_backups()
    return files[-1] if files else None


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass  # keep quiet

    def end_headers(self):
        # Always serve the latest page/code after edits.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _host_ok(self):
        return self.headers.get("Host") in (f"{HOST}:{PORT}", f"localhost:{PORT}")

    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > MAX_BODY:
            raise ValueError("bad size")
        return self.rfile.read(n)

    def do_GET(self):
        if not self._host_ok():
            return self._json(403, {"error": "forbidden"})
        path = urlparse(self.path).path
        if path == "/":
            self.send_response(302)
            self.send_header("Location", "/tally.html")
            self.end_headers()
            return
        if path == "/api/ping":
            return self._json(200, {"ok": True})
        if path == "/api/backup/latest":
            f = latest_backup()
            if not f:
                return self._json(404, {"error": "no backups"})
            return self._json(200, json.loads(f.read_text(encoding="utf-8")))
        if path == "/api/backups":
            return self._json(200, [{"name": p.name, "date": p.name[-15:-5], "size": p.stat().st_size} for p in reversed(all_backups())])
        if path.startswith("/api/backups/"):
            name = path[len("/api/backups/"):]
            f = BACKUPS / name
            if not NAME_RE.match(name) or not f.is_file():
                return self._json(404, {"error": "no such backup"})
            return self._json(200, json.loads(f.read_text(encoding="utf-8")))
        if path == "/api/handoff":
            data, handoff["data"] = handoff["data"], None
            return self._json(200, data) if data else self._json(404, {"error": "nothing waiting"})
        if path.startswith(HIDDEN) or path.endswith(".xlsx"):
            return self._json(404, {"error": "not found"})
        return super().do_GET()

    def do_POST(self):
        if not self._host_ok():
            return self._json(403, {"error": "forbidden"})
        url = urlparse(self.path)
        origin = self.headers.get("Origin")
        try:
            if url.path == "/api/backup":
                if origin != ORIGIN:
                    return self._json(403, {"error": "forbidden"})
                data = json.loads(self._read_body())
                if not isinstance(data, dict) or not isinstance(data.get("tasks"), dict):
                    return self._json(400, {"error": "not a Tally backup"})
                date = (parse_qs(url.query).get("date") or [""])[0]
                if not DATE_RE.match(date):
                    date = dt.date.today().isoformat()
                BACKUPS.mkdir(exist_ok=True)
                target = BACKUPS / f"tally-backup-{date}.json"
                tmp = target.with_suffix(".tmp")
                tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
                tmp.replace(target)
                for p in all_backups()[:-KEEP]:
                    p.unlink()
                return self._json(200, {"ok": True, "file": target.name})

            if url.path == "/api/handoff":
                # A form post from the file:// copy of the page (its Origin is "null").
                if origin not in ("null", ORIGIN):
                    return self._json(403, {"error": "forbidden"})
                fields = parse_qs(self._read_body().decode("utf-8"))
                data = json.loads(fields["data"][0])
                if not isinstance(data, dict) or not isinstance(data.get("tasks"), dict):
                    return self._json(400, {"error": "not Tally data"})
                handoff["data"] = data
                self.send_response(303)
                self.send_header("Location", "/tally.html?handoff=1")
                self.end_headers()
                return
        except (ValueError, KeyError, json.JSONDecodeError) as e:
            return self._json(400, {"error": str(e)})
        return self._json(404, {"error": "not found"})


class Server(ThreadingHTTPServer):
    # On Windows "reuse address" lets a second copy share the port, so copies
    # pile up (e.g. Open Tally.cmd plus the Startup shortcut). Claim it exclusively
    # instead, so a second copy sees the port is taken and bows out.
    allow_reuse_address = sys.platform != "win32"

    def server_bind(self):
        if sys.platform == "win32":
            import socket
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def handle_error(self, request, client_address):
        # A browser cancelling a download mid-way isn't an error worth printing.
        if not isinstance(sys.exc_info()[1], (ConnectionAbortedError, ConnectionResetError, BrokenPipeError)):
            super().handle_error(request, client_address)


def main():
    open_page = "--open" in sys.argv
    try:
        server = Server((HOST, PORT), Handler)
    except OSError:
        # Port taken: normally the helper is already running, so just open the page.
        if open_page:
            webbrowser.open(PAGE_URL)
            return
        sys.exit(f"Port {PORT} is already in use (is the Tally helper already running?)")
    if open_page:
        webbrowser.open(PAGE_URL)
    print(f"Tally helper running at {PAGE_URL} (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
