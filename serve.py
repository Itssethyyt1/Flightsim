#!/usr/bin/env python3
"""Serves this folder at http://localhost:8000 (only visible to your own computer)."""
import http.server
import os
from functools import partial


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".glb": "model/gltf-binary",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # always pick up new versions
        super().end_headers()


if __name__ == "__main__":
    folder = os.path.dirname(os.path.abspath(__file__))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 8000), partial(Handler, directory=folder))
    print("Flight simulator running at http://localhost:8000  (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
