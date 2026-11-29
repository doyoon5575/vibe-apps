"""
data/apps.json 과 data/research.json 을 읽어
로컬(file://)에서도 즉시 동작하는 data/catalog.js 를 자동 생성하는 동기화 스크립트.
새 앱을 data/apps.json에 추가한 뒤 이 스크립트만 실행하면 바로 반영됩니다.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / 'data'

apps = json.loads((DATA_DIR / 'apps.json').read_text(encoding='utf-8'))
research = json.loads((DATA_DIR / 'research.json').read_text(encoding='utf-8'))

bundle = {
    'apps': apps,
    'research': research,
}
js_out = 'window.DOYOON_CATALOG = ' + json.dumps(bundle, ensure_ascii=False, indent=2) + ';\n'
(DATA_DIR / 'catalog.js').write_text(js_out, encoding='utf-8')
print(f'Synced data/catalog.js: {len(apps)} apps, {len(research)} research notes.')
