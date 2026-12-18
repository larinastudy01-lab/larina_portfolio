"""Record a reproducible, read-only inventory before the V2 migration."""
import hashlib
import json
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import app, ROOT
from content import public_projects, public_notes, read_data


def main():
    files = {}
    for directory in ['data', 'content', 'templates', 'static', 'asset', '.github']:
        for path in sorted((ROOT / directory).rglob('*')):
            if path.is_file():
                raw=path.read_bytes()
                files[path.relative_to(ROOT).as_posix()] = {
                    'bytes': path.stat().st_size,
                    'sha256': hashlib.sha256(raw).hexdigest()}
                try:
                    raw.decode('utf-8')
                except UnicodeDecodeError:
                    pass  # Binary assets always retain strict byte hashes.
                else:
                    files[path.relative_to(ROOT).as_posix()]['text_lf_sha256']=hashlib.sha256(raw.replace(b'\r\n',b'\n')).hexdigest()
    routes = sorted({r.rule for r in app.url_map.iter_rules()
                     if '<' not in r.rule and r.rule != '/static/<path:filename>'})
    routes += ['/projects/' + p['id'] + '/' for p in public_projects()]
    routes += ['/garden/' + n['id'] + '/' for n in public_notes()]
    with app.test_client() as client:
        responses = {r: client.get(r).status_code for r in routes}
    import re
    urls = sorted(set(re.findall(r'https?://[^\s"<>\\]+',
                  '\n'.join((ROOT / p).read_text(encoding='utf-8') for p in files if p.startswith('data/') and p.endswith('.json')))))

    def probe(url):
        try:
            with urlopen(Request(url, headers={'User-Agent': 'Larina-Portfolio-Link-Audit/2'}), timeout=12) as res:
                return {'url': url, 'status': res.status, 'final_url': res.url}
        except HTTPError as exc:
            return {'url': url, 'status': exc.code, 'note': 'Access restriction or unavailable resource; retained for owner review.'}
        except Exception as exc:
            return {'url': url, 'status': None, 'note': type(exc).__name__}

    external = list(ThreadPoolExecutor(max_workers=8).map(probe, urls)) if '--links' in sys.argv else []
    report = {'baseline': '62592aa', 'date': '2026-12-18', 'files': files,
              'routes': responses, 'projects': [p['id'] for p in public_projects()],
              'research_count': len(read_data('research')),
              'publication_count': len(read_data('publications')),
              'note_count': len(public_notes()), 'external_links': external}
    target = ROOT / 'reports/v2-baseline.json'
    target.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Inventoried {len(files)} source/assets, {len(responses)} routes, {len(urls)} external URLs.')
    print('External results:', {str(s): sum(x['status'] == s for x in external) for s in {x['status'] for x in external}})


if __name__ == '__main__':
    main()
