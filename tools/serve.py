"""Local helper for Tally (started by "Open Tally.cmd").

Serves the page at http://127.0.0.1:8765/tally.html (this computer only)
and writes the page's daily backups to backups/tally-backup-YYYY-MM-DD.json.
Browsers don't let a page opened straight from a file write to folders,
which is why this helper exists.

It also keeps the copy the PC page and the phone (mobile.html) sync through,
in data/sync.json. The phone reaches it through Tailscale ("tailscale serve"),
which only your own devices can use; the helper itself only listens on this
computer.

    python tools/serve.py          # run the helper
    python tools/serve.py --open   # run it (if not already running) and open the page
"""
import json
import os
import re
import secrets
import sys
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse
import datetime as dt

ROOT = Path(__file__).resolve().parent.parent
BACKUPS = Path(os.environ.get("TALLY_BACKUP_DIR") or ROOT / "backups")  # override is for testing
DATA = Path(os.environ.get("TALLY_DATA_DIR") or ROOT / "data")  # the synced copy (overridable for testing)
SYNC_FILE = DATA / "sync.json"
HOST = "127.0.0.1"
PORT = int(os.environ.get("TALLY_PORT") or 8765)  # override is for testing
ORIGIN = f"http://{HOST}:{PORT}"
PAGE_URL = f"{ORIGIN}/tally.html"
KEEP = 30
MAX_BODY = 20 * 1024 * 1024
NAME_RE = re.compile(r"^(tally|todo)-backup-\d{4}-\d{2}-\d{2}\.json$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
# The only files served: the pages and what's in assets/. Everything else in the
# folder (backups, data, spreadsheets, .git) stays private, however it's spelled.
PAGES = {"/tally.html", "/mobile.html", "/quick.html", "/index.html", "/sw.js"}
ASSET_RE = re.compile(r"^/assets/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.(?:js|css|svg|png|ico|webmanifest)$")
# Tailscale names look like pc-name.tailnet-name.ts.net
TS_HOST_RE = re.compile(r"^[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net(:\d+)?$", re.I)
sync_lock = threading.Lock()

handoff = {"data": None}  # tasks passed over from a file:// copy of the page


def read_sync():
    """The synced copy: {"version": n, "state": {...} or None}."""
    try:
        return json.loads(SYNC_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"version": 0, "state": None}


def new_id():
    """An id like the page makes: time in base 36 plus a few random characters."""
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    n, out = int(dt.datetime.now().timestamp() * 1000), ""
    while n:
        n, r = divmod(n, 36)
        out = digits[r] + out
    return out + "".join(secrets.choice(digits) for _ in range(6))


def write_sync(doc):
    DATA.mkdir(exist_ok=True)
    tmp = SYNC_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(doc, ensure_ascii=False), encoding="utf-8")
    tmp.replace(SYNC_FILE)


def all_backups():
    """Backup files, oldest first."""
    return sorted((p for p in BACKUPS.glob("*-backup-*.json") if NAME_RE.match(p.name)), key=lambda p: (p.name[-15:], p.name.startswith("tally")))  # same day: current name counts as newer


def latest_backup():
    files = all_backups()
    return files[-1] if files else None


class Handler(SimpleHTTPRequestHandler):
    # Don't trust the Windows registry for these: the phone's service worker
    # must be served as JavaScript.
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".webmanifest": "application/manifest+json",
                      ".svg": "image/svg+xml", ".png": "image/png"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass  # keep quiet

    def end_headers(self):
        # Always serve the latest page/code after edits.
        self.send_header("Cache-Control", "no-cache")
        # Other websites can't load these files or show the page inside theirs.
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def _host_ok(self):
        host = self.headers.get("Host") or ""
        return host in (f"{HOST}:{PORT}", f"localhost:{PORT}") or bool(TS_HOST_RE.match(host))

    def _origin_ok(self):
        """Writes come from the PC page or the phone page (through Tailscale): the
        very address this request went to, not just any *.ts.net site."""
        origin = (self.headers.get("Origin") or "").lower()
        host = (self.headers.get("Host") or "").lower()
        return origin == ORIGIN or (bool(TS_HOST_RE.match(host)) and origin == f"https://{host}")

    def _from_elsewhere(self):
        """Another website asking for something in the background (opening the page is fine)."""
        return (self.headers.get("Sec-Fetch-Site") in ("cross-site", "same-site")
                and self.headers.get("Sec-Fetch-Mode") != "navigate")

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

    def do_HEAD(self):
        self._json(405, {"error": "not supported"})

    def do_GET(self):
        if not self._host_ok() or self._from_elsewhere():
            return self._json(403, {"error": "forbidden"})
        path = urlparse(self.path).path
        if path == "/":
            self.send_response(302)
            self.send_header("Location", "/tally.html")
            self.end_headers()
            return
        if path == "/api/ping":
            return self._json(200, {"ok": True})
        if path == "/api/sync/version":
            return self._json(200, {"version": read_sync().get("version", 0)})
        if path == "/api/sync":
            return self._json(200, read_sync())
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
        name = unquote(path)
        if name not in PAGES and not ASSET_RE.match(name):
            return self._json(404, {"error": "not found"})
        return super().do_GET()

    def do_POST(self):
        if not self._host_ok():
            return self._json(403, {"error": "forbidden"})
        url = urlparse(self.path)
        origin = self.headers.get("Origin")
        try:
            if url.path == "/api/sync":
                # Save a new synced copy, but only on top of the version the
                # sender last saw; otherwise send back the newer one to merge with.
                if not self._origin_ok():
                    return self._json(403, {"error": "forbidden"})
                body = json.loads(self._read_body())
                state = body.get("state") if isinstance(body, dict) else None
                if not isinstance(state, dict) or not isinstance(state.get("tasks"), dict):
                    return self._json(400, {"error": "not Tally data"})
                with sync_lock:
                    doc = read_sync()
                    if body.get("version") != doc.get("version", 0):
                        return self._json(409, doc)
                    doc = {"version": doc.get("version", 0) + 1, "state": state,
                           "at": dt.datetime.now().isoformat(timespec="seconds")}
                    write_sync(doc)
                return self._json(200, {"version": doc["version"]})

            if url.path == "/api/quick-note":
                # A sticky from the Quick Sticky window (the hotkey): added straight to
                # the synced copy in one go, so it's saved even if the window is closed
                # right away. Open pages pick it up on their next sync.
                if not self._origin_ok():
                    return self._json(403, {"error": "forbidden"})
                body = json.loads(self._read_body())
                text = body.get("text") if isinstance(body, dict) else None
                if not isinstance(text, str) or not text.strip():
                    return self._json(400, {"error": "empty"})
                tag = body.get("tag")
                tag = tag if isinstance(tag, str) and 0 < len(tag) <= 40 else "normal"
                with sync_lock:
                    doc = read_sync()
                    state = doc.get("state")
                    if not isinstance(state, dict):
                        return self._json(409, {"error": "Open Tally once first, so there is something to add the sticky to."})
                    notes = state.get("notes") if isinstance(state.get("notes"), dict) else {}
                    items = notes.get("items") if isinstance(notes.get("items"), list) else []
                    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
                    items.append({"id": new_id(), "kind": "sticky", "folder": None, "starred": bool(body.get("starred")),
                                  "tag": tag, "text": text.rstrip(), "created": now, "updated": now})
                    notes["items"] = items
                    state["notes"] = notes
                    doc = {"version": doc.get("version", 0) + 1, "state": state,
                           "at": dt.datetime.now().isoformat(timespec="seconds")}
                    write_sync(doc)
                return self._json(200, {"ok": True})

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
