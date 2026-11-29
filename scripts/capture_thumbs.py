"""
도윤랩(edu.doyoonlab.xyz) 모든 등록 앱의 실제 실행 화면을 Chrome Headless로 캡처해
thumbs/<id>.jpg (640x400, 고화질 경량화) 썸네일로 자동 생성하는 스크립트.
새 앱을 data/apps.json에 추가한 뒤 실행하면 썸네일이 자동 생성됩니다.
"""
import concurrent.futures, json, pathlib, subprocess, sys, tempfile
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

BASE_URL = 'https://edu.doyoonlab.xyz/'

def capture_one(app_id: str, url: str):
    full_url = url if url.startswith('http') else BASE_URL + url.lstrip('/')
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
            '--virtual-time-budget=4500',
            f'--screenshot={raw_png}',
            full_url,
        ]
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=40)
        if not raw_png.exists():
            print(f'[FAIL] {app_id} ({full_url})')
            return False
        img = Image.open(raw_png).convert('RGB')
        img = img.resize((640, 400), Image.Resampling.LANCZOS)
        img.save(out_jpg, 'JPEG', quality=86, optimize=True, progressive=True)
        print(f'[OK] {app_id} -> thumbs/{app_id}.jpg ({out_jpg.stat().st_size // 1024} KB)')
        return True

def main():
    only = set(sys.argv[1:])
    apps = json.loads(DATA_APPS.read_text(encoding='utf-8'))
    ok_cnt = 0
    targets = [a for a in apps if not only or a['id'] in only]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        results = list(ex.map(lambda a: capture_one(a['id'], a['url']), targets))
    ok_cnt = sum(1 for r in results if r)
    print(f'Captured {ok_cnt}/{len(targets)} thumbnails.')

if __name__ == '__main__':
    main()
