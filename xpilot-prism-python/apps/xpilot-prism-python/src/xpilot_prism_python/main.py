import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from xpilot_prism_python.hello import get_hello

# 표준 라이브러리만으로 띄운 시작용 서버다. 템플릿이 프레임워크를 정해 두지 않으려고 이렇게 했다.
# ponytail: 경로 구분 · 요청 본문 검증이 없다.
# 프레임워크(FastAPI 등)를 고르면 이 파일을 그 프레임워크의 시작 코드로 바꾼다.


class HelloHandler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        body = get_hello().encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def create_server(port: int) -> ThreadingHTTPServer:
    return ThreadingHTTPServer(("0.0.0.0", port), HelloHandler)


def main() -> None:
    create_server(int(os.environ.get("PORT", "8000"))).serve_forever()


if __name__ == "__main__":
    main()
