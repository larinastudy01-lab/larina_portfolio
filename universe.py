"""V8 source-preserving frontend and public-only, offline Journal fallback."""
import json
import re
from pathlib import Path
import cms

ROOT = Path(__file__).resolve().parent


def render(default_hash=''):
    html = (ROOT / 'content/universe.html').read_text(encoding='utf-8').replace(
        '__CMS_CONFIG__', json.dumps(cms.public_config()).replace('<', '\\u003c'))
    if default_hash:
        html = html.replace('<script src="/static/js/universe-0.js">', '<script>if(!location.hash)history.replaceState(null,"",' + json.dumps(default_hash) + ');</script><script src="/static/js/universe-0.js">')
    return html


def seed_articles():
    return json.loads((ROOT / 'data/journal_seed.json').read_text(encoding='utf-8'))


def public_articles():
    # No static article copies when Auth/DB is configured: revocation must be live.
    if cms.public_config()['configured']:
        return []
    return [r for r in seed_articles() if cms.is_public(r)]


def summary(row):
    return {k: v for k, v in row.items() if k not in {'body', 'data'}} | {
        'data': {k: v for k, v in row.get('data', {}).items()
                 if k in {'subtitle', 'reading_time'}}}


def export(output):
    folder = Path(output) / 'journal-data'
    folder.mkdir(parents=True, exist_ok=True)
    rows = public_articles()
    (folder / 'index.json').write_text(json.dumps([summary(r) for r in rows], ensure_ascii=False), encoding='utf-8')
    for row in rows:
        if not re.fullmatch('[a-z0-9-]{1,100}', row['slug']):
            raise ValueError('Unsafe fallback article slug')
        (folder / (row['slug'] + '.json')).write_text(json.dumps(row, ensure_ascii=False), encoding='utf-8')
