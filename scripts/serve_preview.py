"""Serve the exported site at its real GitHub Pages repository path."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse

ROOT = Path(__file__).resolve().parent.parent / '_site'


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path == '/':
            self.send_response(302)
            self.send_header('Location', '/larina_portfolio/home/')
            self.end_headers()
            return
        if not self.path.startswith('/larina_portfolio/'):
            self.send_error(404)
            return
        self.path = self.path[len('/larina_portfolio'):]
        super().do_GET()

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=5070)
    args = parser.parse_args()
    print(f'Preview: http://127.0.0.1:{args.port}/larina_portfolio/home/', flush=True)
    ThreadingHTTPServer(('127.0.0.1', args.port), Preview).serve_forever()
