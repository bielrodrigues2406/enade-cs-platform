"""Servidor local do laboratório: arquivos de design/lab/site e /api/ repassado à API.

Uso: python3 design/lab/tools/serve.py [--port 4500] [--api http://127.0.0.1:4391]
Serve só em 127.0.0.1. As imagens das questões vêm da API, pelo repasse de /api/.
"""
import argparse
import functools
import http.server
import pathlib
import urllib.error
import urllib.request

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"


def handler_for(api: str):
    class Handler(http.server.SimpleHTTPRequestHandler):
        def do_GET(self) -> None:
            if not self.path.startswith("/api/"):
                super().do_GET()
                return
            try:
                with urllib.request.urlopen(api + self.path) as response:
                    body = response.read()
                    self.send_response(response.status)
                    self.send_header("Content-Type", response.headers.get("Content-Type", "application/octet-stream"))
                    self.send_header("Content-Length", str(len(body)))
                    self.send_header("Cache-Control", "max-age=3600")
                    self.end_headers()
                    self.wfile.write(body)
            except (urllib.error.URLError, OSError) as error:
                self.send_error(502, f"API indisponível: {error}")

        def log_message(self, *args) -> None:
            pass

    return Handler


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4500)
    parser.add_argument("--api", default="http://127.0.0.1:4391")
    args = parser.parse_args()
    handler = functools.partial(handler_for(args.api.rstrip("/")), directory=str(SITE))
    print(f"laboratório em http://127.0.0.1:{args.port}/ (API {args.api})")
    http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler).serve_forever()


if __name__ == "__main__":
    main()
