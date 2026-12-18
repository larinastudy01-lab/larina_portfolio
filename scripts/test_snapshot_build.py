"""Rehearse migration and retraction against anonymous PostgreSQL seed output."""
import json
import os
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import cms
from app import app
from build_pages import build
from content import public_projects,search_documents

base='https://larinastudy01-lab.github.io/larina_portfolio'
seed=json.loads((cms.ROOT/'tmp/v2-seed-snapshot.json').read_text(encoding='utf-8'))
path=cms.ROOT/'tmp/v2-build-fixture.json'
results=[]
previous=os.environ.get('PORTFOLIO_CMS_SNAPSHOT')
try:
    for name,records in [('migrated',seed['content']),
                         ('retracted',[r for r in seed['content'] if r['slug'] not in {'executive-function','behavior-before-score'}]),
                         ('empty',[])]:
        fixture=dict(seed,content=records,announcements=[])
        path.write_text(json.dumps(fixture),encoding='utf-8')
        os.environ['PORTFOLIO_CMS_SNAPSHOT']=str(path)
        build(base)
        with app.test_client() as client:
            assert client.get('/admin/').status_code==200
            if name=='migrated':assert len(public_projects())==14
            else:
                assert client.get('/projects/executive-function/').status_code==404
                assert client.get('/garden/behavior-before-score/').status_code==404
                assert not (cms.ROOT/'_site/projects/executive-function/index.html').exists()
                assert not (cms.ROOT/'_site/garden/behavior-before-score/index.html').exists()
                assert not any(r['id']=='executive-function' for r in search_documents())
        results.append(dict(name=name,status='PASS'))
        print('PASS snapshot:',name)
finally:
    if previous is None:os.environ.pop('PORTFOLIO_CMS_SNAPSHOT',None)
    else:os.environ['PORTFOLIO_CMS_SNAPSHOT']=previous
    build(base)
(cms.ROOT/'reports/v2-static-migration.json').write_text(json.dumps(dict(cloudVerified=False,results=results),indent=2),encoding='utf-8')
