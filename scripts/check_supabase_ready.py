"""Read-only checks for the dedicated project's first activation. Never uses admin keys."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import cms


def run(output):
    config = cms.public_config()
    report = {'project_url': config['url'], 'checked_at_utc': datetime.now(timezone.utc).isoformat(),
              'access': 'publishable key; anonymous, read-only API requests', 'checks': []}

    def record(name, passed, status, detail):
        row = {'name': name, 'status': 'PASS' if passed else 'BLOCKED', 'http_status': status, 'detail': detail}
        report['checks'].append(row)
        print(json.dumps(row, ensure_ascii=False), flush=True)

    def fetch(path, payload=None):
        if not config['configured']:
            return None, {'message': 'Public configuration is incomplete'}
        request = Request(config['url'] + path, headers={'apikey': config['key'], 'Content-Type': 'application/json', 'Cache-Control': 'no-cache'},
                          data=json.dumps(payload).encode() if payload is not None else None)
        try:
            with urlopen(request, timeout=20) as response:
                return response.status, json.load(response)
        except HTTPError as error:
            try:
                data = json.loads(error.read())
            except (ValueError, UnicodeError):
                data = {}
            return error.code, {'code': data.get('code') or data.get('error_code'), 'message': data.get('message', 'HTTP error')}
        except (URLError, TimeoutError, ValueError):
            return None, {'message': 'Network or JSON response error; retry when the service is available'}

    status, data = fetch('/auth/v1/settings?activation_check=' + str(datetime.now(timezone.utc).timestamp()))
    record('Auth endpoint accepts the supplied public key', status == 200, status, 'Auth reachable' if status == 200 else data)
    record('Public signup disabled', status == 200 and data.get('disable_signup') is True, status,
           {'observed_disable_signup': data.get('disable_signup'),
            'meaning': 'Expected true; Dashboard confirmation is recorded separately from this API observation'})

    status, data = fetch('/rest/v1/rpc/journal_list', {'p_category': '', 'p_tag': '', 'p_query': '', 'p_offset': 0})
    ok = status == 200 and isinstance(data, dict) and isinstance(data.get('items'), list)
    record('Journal metadata RPC installed', ok, status, {'total': data.get('total')} if ok else data)
    if ok:
        record('Listing does not include complete article bodies', all('body' not in row and 'journal_html' not in (row.get('data') or {}) for row in data['items']),
               status, 'Metadata-only listing')

    query = '/rest/v1/content_items?kind=eq.article&status=eq.published&visibility=eq.public&published_at=lte.' + datetime.now(timezone.utc).isoformat().replace('+', '%2B') + '&limit=100'
    status, rows = fetch(query)
    expected = json.loads((ROOT / 'data/journal_seed.json').read_text(encoding='utf-8'))
    if status == 200 and isinstance(rows, list):
        live = {row.get('slug'): row for row in rows}
        matches = []
        for original in expected:
            current = live.get(original['slug'], {})
            fields = ['title', 'summary', 'body', 'category', 'tags', 'author_name']
            equal = all(current.get(field) == original.get(field) for field in fields)
            equal = equal and (current.get('cover_url') or '') == (original.get('cover_url') or '')
            equal = equal and all(current.get('data', {}).get(field) == original.get('data', {}).get(field)
                                  for field in ['subtitle', 'references', 'v73_summary'])
            try:
                equal = equal and datetime.fromisoformat(current['published_at'].replace('Z', '+00:00')) == datetime.fromisoformat(original['published_at'].replace('Z', '+00:00'))
            except (KeyError, ValueError):
                equal = False
            matches.append({'slug': original['slug'], 'original_fields_match': equal})
        record('Three original articles migrated without changing source fields', all(row['original_fields_match'] for row in matches), status, matches)
    else:
        record('Three original articles migrated without changing source fields', False, status, rows)

    status, data = fetch('/rest/v1/journal_media?select=id&limit=1')
    record('Journal media schema installed', status == 200 and isinstance(data, list), status,
           'Media metadata endpoint reachable; private binary access requires authenticated testing' if status == 200 else data)

    for label, path in [
        ('Anonymous cannot read drafts', '/rest/v1/content_items?kind=eq.article&status=eq.draft&select=id&limit=1'),
        ('Anonymous cannot read private articles', '/rest/v1/content_items?kind=eq.article&visibility=eq.private&select=id&limit=1'),
        ('Anonymous cannot read working copies', '/rest/v1/journal_working_copies?select=article_id&limit=1'),
        ('Anonymous cannot read revisions', '/rest/v1/article_revisions?select=id&limit=1'),
        ('Anonymous cannot read administrator roles', '/rest/v1/admin_roles?select=user_id&limit=1'),
    ]:
        status, data = fetch(path)
        denied = status in (401, 403) or (status == 200 and data == [])
        record(label, denied, status, 'Access denied or no visible rows; no private row values are recorded' if denied else
               {'message': 'Schema missing, endpoint unavailable, or unexpected visible rows', 'code': data.get('code') if isinstance(data, dict) else None})

    report['authenticated_tests'] = {'status': 'BLOCKED', 'reason': 'A real administrator must be created and authorized in Dashboard; no password or private key is requested by this script',
                                     'tests': ['sign in/out and recovery email delivery', 'article create/edit/publish/withdraw/delete', 'private image upload/download', 'cross-device editing and conflicts']}
    report['ready_for_public_build'] = all(row['status'] == 'PASS' for row in report['checks'])
    report['public_content_checks_pass'] = all(row['status'] == 'PASS' for row in report['checks']
                                               if row['name'] != 'Public signup disabled')
    target = Path(output)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return 0 if report['ready_for_public_build'] else 2


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', default='reports/supabase-live/readiness.json')
    raise SystemExit(run(parser.parse_args().output))
