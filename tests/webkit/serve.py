"""Test web server: python3 serve.py PORT /address/=FOLDER ...   A line "/address/=FOLDER2" on POST /__map changes a folder; an empty folder answers 404."""
import http.server, os, sys, urllib.parse
maps = dict(a.split('=', 1) for a in sys.argv[2:]); state = {'off': False}
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json', '.js': 'text/javascript', '.mp4': 'video/mp4', '.woff2': 'font/woff2'}
    def log_message(self, *a): pass
    def translate_path(self, p):
        p = urllib.parse.unquote(p.split('?')[0].split('#')[0])
        for pre in sorted(maps, key=len, reverse=True):
            if p.startswith(pre) and maps[pre]: return os.path.normpath(os.path.join(maps[pre], p[len(pre):])) + ('/' if p.endswith('/') else '')
        return '/nonexistent'
    def do_GET(self):
        if state['off']: self.close_connection = True; return   # no internet: the connection just drops
        super().do_GET()
    def do_POST(self):
        t = self.rfile.read(int(self.headers.get('Content-Length', 0))).decode()
        if t in ('off', 'on'): state['off'] = t == 'off'
        else: k, v = t.split('=', 1); maps[k] = v
        self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers()
    def end_headers(self): self.send_header('Cache-Control', 'max-age=600'); super().end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
