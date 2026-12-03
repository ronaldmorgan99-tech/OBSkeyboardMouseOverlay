"""Local OBS Browser Source and Valve GSI companion. Python 3.10+, no pip packages."""
import argparse
from collections import deque
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
import os
from pathlib import Path
import secrets
import sys
import threading
import time
from urllib.parse import urlsplit, unquote

PORT=4457
HOST=f"127.0.0.1:{PORT}"
ORIGIN=f"http://{HOST}"
ROOT=Path(__file__).resolve().parents[1]
FRESH=5
WEAPON_CATALOG=json.loads((ROOT/"weapon-catalog.json").read_text(encoding="utf-8"))
CFG=(Path(__file__).with_name("gamestate_integration_obs_overlay.example.cfg")).read_text(encoding="ascii")

def equipped(data):
    if not isinstance(data,dict):
        return None
    provider=data.get("provider")
    player=data.get("player")
    if not isinstance(player,dict) or not isinstance(provider,dict):
        return None
    if provider.get("appid")!=730 or not provider.get("steamid") or player.get("steamid")!=provider["steamid"]:
        return None  # Do not show a spectated or another player's rifle.
    inventory=player.get("weapons")
    if not isinstance(inventory,dict): return None
    active=[w.get("name") for w in inventory.values() if isinstance(w,dict) and w.get("state") in ("active","reloading")]
    if len(active)!=1 or not isinstance(active[0],str): return None
    name=WEAPON_CATALOG["aliases"].get(active[0],active[0])
    return name if name in WEAPON_CATALOG["labels"] else None

class State:
    def __init__(self,token):
        self.token=token
        self.lock=threading.Lock()
        self.points=deque(maxlen=256)
        self.events=deque(maxlen=180)
        self.seq=0
        self.weapon=None
        self.updated=0
        self.buttons=[]
        self.capture=False
    def emit(self,data):
        self.seq+=1
        self.events.append((self.seq,data))
    def motion(self,dx,dy,firing):
        with self.lock: self.points.append((dx,dy,firing))
    def set_buttons(self,buttons):
        with self.lock:
            self.buttons=buttons
            self.emit({"type":"buttons","buttons":buttons})
    def set_capture(self,ready):
        with self.lock:
            self.capture=ready
            self.emit({"type":"capture","ready":ready})
    def wheel(self,direction):
        with self.lock: self.emit({"type":"wheel","direction":direction})
    def set_weapon(self,weapon):
        with self.lock:
            self.weapon=weapon
            self.updated=time.monotonic()
            self.emit({"type":"weapon","weapon":weapon})
    def pump(self):
        while True:
            time.sleep(.016)
            with self.lock:
                if self.points:
                    self.emit({"type":"motion","points":list(self.points)})
                    self.points.clear()
                if self.weapon and time.monotonic()-self.updated>FRESH:
                    self.weapon=None
                    self.emit({"type":"weapon","weapon":None})

class Handler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.request.settimeout(5)
    def log_message(self,*_):
        pass
    def trusted(self):
        if self.headers.get("Host")==HOST and self.headers.get("Origin") in (None,ORIGIN):
            return True
        self.send_error(403)
        return False
    def do_GET(self):
        if not self.trusted(): return
        path=unquote(urlsplit(self.path).path)
        if path=="/events":
            self.event_stream()
            return
        dist=ROOT/"dist"
        target=(dist/("index.html" if path=="/" else path.lstrip("/"))).resolve()
        if not target.is_relative_to(dist) or not target.is_file():
            self.send_error(404,"Build the overlay with npm run build")
            return
        body=target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type",mimetypes.guess_type(target)[0] or "application/octet-stream")
        self.send_header("Content-Length",str(len(body)))
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(body)
    def event_stream(self):
        state=self.server.state
        self.send_response(200)
        self.send_header("Content-Type","text/event-stream")
        self.send_header("Cache-Control","no-store")
        self.send_header("Cross-Origin-Resource-Policy","same-origin")
        self.end_headers()
        def send(data):
            self.wfile.write(b"data: "+json.dumps(data,separators=(",",":")).encode()+b"\n\n")
        try:
            with state.lock:
                cursor=state.seq
                current=state.weapon if time.monotonic()-state.updated<=FRESH else None
                buttons=state.buttons
                ready=state.capture
            send({"type":"capture","ready":ready})
            send({"type":"weapon","weapon":current})
            send({"type":"buttons","buttons":buttons})
            self.wfile.flush()
            heartbeat=time.monotonic()+2
            while True:
                with state.lock: events=[(seq,e) for seq,e in state.events if seq>cursor]
                for cursor,event in events: send(event)
                if time.monotonic()>=heartbeat:
                    self.wfile.write(b": heartbeat\n\n")
                    heartbeat=time.monotonic()+2
                self.wfile.flush()
                time.sleep(.016)
        except (OSError, ValueError):
            pass
    def do_POST(self):
        if not self.trusted(): return
        if urlsplit(self.path).path!="/gsi":
            self.send_error(404)
            return
        try:
            size=int(self.headers.get("Content-Length","0"))
            if not 0<size<=65536:
                self.send_error(413)
                return
            data=json.loads(self.rfile.read(size))
            auth=data.get("auth") if isinstance(data,dict) else None
            token=auth.get("token") if isinstance(auth,dict) else None
            if not isinstance(token,str) or not secrets.compare_digest(token.encode(),self.server.state.token.encode()):
                self.send_error(403)
                return
        except (ValueError, OSError, RecursionError):
            self.send_error(400)
            return
        self.server.state.set_weapon(equipped(data))
        self.send_response(204)
        self.end_headers()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--install-gsi",type=Path,metavar="CS2_CFG_FOLDER")
    parser.add_argument("--gsi-only",action="store_true",help="Do not register Windows mouse input")
    args=parser.parse_args()
    folder=Path(os.getenv("LOCALAPPDATA") or Path.home())/"OBS-CS2-Overlay"
    folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    token_file=folder/"gsi-token"
    if not token_file.exists():
        try:
            with token_file.open("x",encoding="ascii") as f: f.write(secrets.token_hex(24))
        except FileExistsError:
            pass
    token=token_file.read_text(encoding="ascii").strip()
    if args.install_gsi:
        if not args.install_gsi.is_dir(): parser.error("Choose the existing CS2 game/csgo/cfg folder.")
        target=args.install_gsi/"gamestate_integration_obs_overlay.cfg"
        target.write_text(CFG.replace("TOKEN",token),encoding="ascii")
        print(f"Wrote {target}. Restart CS2 after setting up a GSI cfg.")
        return
    if not (ROOT/"dist"/"index.html").is_file(): parser.error("Run npm run build first.")
    state=State(token)
    with ThreadingHTTPServer(("127.0.0.1",PORT),Handler) as server:
        server.state=state
        threading.Thread(target=state.pump,daemon=True).start()
        if sys.platform=="win32" and not args.gsi_only:
            from raw_mouse import run
            def mouse():
                try:
                    def ready():
                        state.set_capture(True)
                        print("Windows mouse input ready: only CS2 foreground movement is forwarded.",flush=True)
                    run(state.motion,state.set_buttons,state.wheel,lambda:state.set_buttons([]),ready)
                except OSError as error:
                    print(f"Windows mouse input failed: {error}. GSI remains available.",file=sys.stderr,flush=True)
                finally:
                    state.set_capture(False)
                    state.set_buttons([])
            threading.Thread(target=mouse,daemon=True).start()
        else:
            print("Raw Windows mouse input is disabled; GSI only.",flush=True)
        print(f"OBS browser source: {ORIGIN}/?mode=overlay&transparent=1&companion=1",flush=True)
        try: server.serve_forever()
        except KeyboardInterrupt: pass

if __name__=="__main__":
    main()
