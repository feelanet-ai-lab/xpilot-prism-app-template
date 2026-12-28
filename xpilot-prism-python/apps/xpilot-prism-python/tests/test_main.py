import threading
from urllib.request import urlopen

from xpilot_prism_python.main import create_server


def test_root_returns_hello_world() -> None:
    # 포트 0 은 비어 있는 포트를 운영체제가 고르게 한다.
    server = create_server(0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with urlopen(f"http://127.0.0.1:{server.server_port}/") as response:
            assert response.status == 200
            assert response.read() == b"Hello World!"
    finally:
        server.shutdown()
        server.server_close()
