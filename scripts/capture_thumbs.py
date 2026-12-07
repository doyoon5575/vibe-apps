"""
도윤랩(edu.doyoonlab.xyz) 모든 등록 앱의 실제 실행 화면을 Chrome Headless로 캡처해
thumbs/<id>.jpg (640x400, 고화질 경량화) 썸네일로 자동 생성하는 스크립트.
- 기본: 로컬 임시 HTTP 서버에서 미생성 썸네일(또는 지정한 ID)을 즉시 캡처 (배포 전에도 동작!)
- --all 옵션: 전체 재캡처
- --profile 옵션: 워크스페이스 프로필_정면_사진.png -> thumbs/profile.jpg 최적화 생성
"""
import concurrent.futures, http.server, json, pathlib, socketserver, subprocess, sys, tempfile, threading
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_APPS = ROOT / 'data' / 'apps.json'
THUMBS_DIR = ROOT / 'thumbs'
THUMBS_DIR.mkdir(parents=True, exist_ok=True)

CHROME_CANDIDATES = [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
]
BROWSER = next((c for c in CHROME_CANDIDATES if pathlib.Path(c).exists()), None)
if not BROWSER:
    raise RuntimeError('Chrome or Edge executable not found.')


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        pass


def build_profile():
    src = ROOT.parent.parent / '프로필_정면_사진.png'
    if not src.exists():
        print(f'[SKIP] profile source not found: {src}')
        return
    im = Image.open(src).convert('RGB')
    w, h = im.size
    side = min(w, h)
    left = (w - side) // 2
    top = int((h - side) * 0.22)
    im = im.crop((left, top, left + side, top + side)).resize((400, 400), Image.Resampling.LANCZOS)
    out = THUMBS_DIR / 'profile.jpg'
    im.save(out, 'JPEG', quality=88, optimize=True, progressive=True)
    print(f'[OK] profile -> thumbs/profile.jpg ({out.stat().st_size // 1024} KB)')


def capture_one(app_id: str, url: str, base_url: str):
    full_url = url if url.startswith('http') else base_url + url.lstrip('/')
    out_jpg = THUMBS_DIR / f'{app_id}.jpg'
    with tempfile.TemporaryDirectory() as td:
        raw_png = pathlib.Path(td) / f'{app_id}.png'
        cmd = [
            BROWSER,
            '--headless=new',
            '--disable-gpu',
            '--no-sandbox',
            '--hide-scrollbars',
            '--force-device-scale-factor=1',
            '--window-size=1280,800',
            '--virtual-time-budget=3500',
            f'--screenshot={raw_png}',
            full_url,
        ]
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=45)
        if not raw_png.exists():
            print(f'[FAIL] {app_id} ({full_url})')
            return False
        img = Image.open(raw_png).convert('RGB')
        img = img.resize((640, 400), Image.Resampling.LANCZOS)
        img.save(out_jpg, 'JPEG', quality=86, optimize=True, progressive=True)
        print(f'[OK] {app_id} -> thumbs/{app_id}.jpg ({out_jpg.stat().st_size // 1024} KB)')
        return True


def main():
    args = sys.argv[1:]
    force_all = '--all' in args
    do_profile = '--profile' in args
    only = {a for a in args if not a.startswith('--')}

    if do_profile:
        build_profile()

    apps = json.loads(DATA_APPS.read_text(encoding='utf-8'))
    if only:
        targets = [a for a in apps if a['id'] in only]
    elif force_all:
        targets = apps
    else:
        targets = [a for a in apps if not (THUMBS_DIR / f"{a['id']}.jpg").exists()]

    if not targets:
        print('All thumbnails already exist.')
        return

    httpd = socketserver.TCPServer(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = f'http://127.0.0.1:{port}/'

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
            results = list(ex.map(lambda a: capture_one(a['id'], a['url'], base_url), targets))
        print(f'Captured {sum(1 for r in results if r)}/{len(targets)} thumbnails.')
    finally:
        httpd.shutdown()


if __name__ == '__main__':
    main()
