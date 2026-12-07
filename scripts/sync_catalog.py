"""
data/apps.json, data/research.json, data/news.json 을 읽어
로컬(file://)에서도 즉시 동작하는 data/catalog.js 와 sitemap.xml 을 자동 동기화하는 스크립트.
새 앱을 data/apps.json에 추가한 뒤 이 스크립트만 실행하면 바로 반영됩니다.
"""
import json, pathlib
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / 'data'
BASE = 'https://edu.doyoonlab.xyz/'

apps = json.loads((DATA_DIR / 'apps.json').read_text(encoding='utf-8'))
research = json.loads((DATA_DIR / 'research.json').read_text(encoding='utf-8'))
news_path = DATA_DIR / 'news.json'
news = json.loads(news_path.read_text(encoding='utf-8')) if news_path.exists() else []

bundle = {
    'apps': apps,
    'research': research,
    'news': news,
}
js_out = 'window.DOYOON_CATALOG = ' + json.dumps(bundle, ensure_ascii=False, indent=2) + ';\n'
(DATA_DIR / 'catalog.js').write_text(js_out, encoding='utf-8')

# sitemap.xml 자동 갱신
today = date.today().isoformat()
urls = [
    (BASE, today, '1.0'),
    (BASE + 'about.html', today, '0.8'),
]
for a in apps:
    u = a.get('url', '')
    if u and not u.startswith('http'):
        urls.append((BASE + u.lstrip('/'), a.get('updated') or today, '0.7'))

lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for loc, lastmod, prio in urls:
    lines.append(f'  <url><loc>{loc}</loc><lastmod>{lastmod}</lastmod><priority>{prio}</priority></url>')
lines.append('</urlset>')
(ROOT / 'sitemap.xml').write_text('\n'.join(lines) + '\n', encoding='utf-8')

print(f'Synced data/catalog.js & sitemap.xml: {len(apps)} apps, {len(research)} research notes, {len(news)} news items.')
