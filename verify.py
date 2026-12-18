"""Run route, template, data and local-asset smoke checks with no extra packages."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from app import app, public_projects, read_data
import content
import cms
from content import public_notes, search_documents, evidence_skills


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in ('href', 'src') and value and value.startswith('/'):
                self.urls.append(urlsplit(value).path)


def verify():
    app.config['TESTING'] = True
    projects = public_projects()
    assert len({p['id'] for p in projects}) == len(projects), 'Duplicate project IDs'
    routes = ['/', '/home', '/about', '/research', '/projects', '/publications', '/journey', '/contact']
    routes += ['/works', '/lab', '/garden', '/cv', '/now']
    routes += ['/projects/' + p['id'] for p in projects]
    routes += ['/garden/' + note['id'] for note in public_notes()]
    assets = set()
    with app.test_client() as client:
        for route in routes:
            response = client.get(route)
            assert response.status_code == 200, route
            html = response.get_data(as_text=True)
            assert '<html lang="zh-Hant">' in html, route
            assert '<title>' in html and 'id="main"' in html, route
            parser = Links()
            parser.feed(html)
            assets.update(parser.urls)
            print('PASS', route)
            if route != '/':
                assert client.get(route + '/').status_code == 200, 'Trailing slash route failed: ' + route
        for url in sorted(assets):
            assert client.get(url).status_code == 200, 'Broken local link: ' + url
        archived = [p for p in read_data('projects') if not p.get('published', True)]
        for project in archived:
            assert client.get('/projects/' + project['id']).status_code == 404
            assert '/projects/' + project['id'] not in assets, 'Archived project is still linked'
        if 'content' not in cms.snapshot():
            core = [p['id'] for p in projects if p.get('core')]
            assert set(core) == {'executive-function','ai-writing-feedback','collocation-errors','unfinished-tales','nba-through-ages','oneday'}
            assert 'chatgpt-usage' in [p['id'] for p in projects if p.get('featured')]
            assert 'id="persuade"' in client.get('/research').get_data(as_text=True)
            assert read_data('publications')[0]['status'] == 'Invitation to submit an extended paper'
        entrance = client.get('/welcome/').get_data(as_text=True)
        assert 'id="intro-enter"' in entrance and 'href="/home/"' in entrance
        assert 'class="hero container"' in client.get('/').get_data(as_text=True), 'Root must open the portfolio without a forced intro'
        assert 'class="hero container"' in client.get('/home').get_data(as_text=True)
        avatar = client.get('/asset/icon.webp')
        assert avatar.mimetype == 'image/png' and avatar.data.startswith(b'\x89PNG\r\n\x1a\n')
        for url in ['/does-not-exist', '/projects/does-not-exist']:
            response = client.get(url)
            assert response.status_code == 404
        assert client.post('/contact').status_code == 405
        # New JSON entries must use the generic route and template without HTML edits.
        source_loader = content.read_data
        prototype = dict(projects[0] if projects else {'type':'Project','tags':[],'title':'','summary':'','id':''}, id='new-project-check', title='New project check')
        content.read_data = lambda name: projects + [prototype] if name == 'projects' else source_loader(name)
        try:
            assert client.get('/projects/new-project-check').status_code == 200
        finally:
            content.read_data = source_loader
        index = client.get('/search-index.json').get_json()
        assert index and len({doc['id'] for doc in index}) == len(index), 'Search IDs must be unique'
        indexed = {doc['id'] for doc in index}
        assert not any(p['id'] in indexed for p in archived), 'Archived content leaked to search'
        for skill in evidence_skills():
            if 'content' not in cms.snapshot():assert skill['projects'], 'Evidence skill has no public project'
        for note in public_notes():
            assert note['publish'] is True and note['status'] == 'published'
            if 'content' not in cms.snapshot():
                assert set(note['projects']).issubset({p['id'] for p in projects})
                assert note['backlinks'], 'Published note must retain its documented backlinks'
        assert b'og:image' in client.get('/home/').data
        assert b'rel="canonical"' in client.get('/cv/').data
    for path in (Path(__file__).parent / 'data').glob('*.json'):
        read_data(path.stem)
    print(f'PASS: {len(routes)} pages, {len(assets)} local links/assets, custom 404s, JSON extension, static route POST disabled; live contact uses Edge Functions.')


if __name__ == '__main__':
    verify()
