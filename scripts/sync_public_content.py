"""Fetch a public-only snapshot with a publishable key; fail closed on errors."""
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request,urlopen
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import cms

def main():
    config=cms.public_config()
    target=Path(os.environ.get('PORTFOLIO_CMS_SNAPSHOT') or 'tmp/public-cms.json')
    resolved=target.resolve()
    if not resolved.is_relative_to(cms.ROOT.resolve()):raise ValueError('Snapshot must remain in the repository workspace')
    resolved.parent.mkdir(parents=True,exist_ok=True)
    if not config['url'] and not config['key']:
        resolved.write_text('{}\n',encoding='utf-8')
        print('Supabase not configured; retaining approved repository content.')
        return
    if not config['configured'] or not config['key'].startswith('sb_publishable_'):
        raise ValueError('Both dedicated project URL and modern publishable key are required')
    def rows(table,filters=None):
        result=[]
        for offset in range(0,100000,1000):
            query=urlencode(dict(filters or {},limit=1000,offset=offset))
            with urlopen(Request(config['url']+'/rest/v1/'+table+'?'+query,headers={'apikey':config['key']}),timeout=30) as response:
                batch=json.load(response)
            if not isinstance(batch,list):raise ValueError('Invalid public API response')
            result.extend(batch)
            if len(batch)<1000:return result
        raise ValueError('Snapshot exceeds safe pagination limit')
    records=rows('content_items',{'kind':'eq.article','visibility':'eq.public','status':'eq.published','published_at':'lte.'+cms.datetime.now(cms.timezone.utc).isoformat()})
    if any(not cms.is_public(r) for r in records):raise ValueError('Non-public row returned by anonymous API')
    # This connection manages Journal only. The existing portfolio pages remain
    # file-backed instead of disappearing when the new DB has no project rows.
    snapshot={'format':'larina-public-v2','scope':'journal','content':records}
    resolved.write_text(json.dumps(snapshot,ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'Saved {len(records)} anonymous public records to {target}. No private tables were queried.')

if __name__=='__main__':main()
