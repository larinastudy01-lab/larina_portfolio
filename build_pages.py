"""Export the Flask portfolio as a static GitHub Pages site."""
import argparse
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
from urllib.parse import quote, unquote, urlsplit, urlunsplit

import json
from app import ROOT, app, public_projects, read_data
from content import public_notes, search_documents
import cms
import universe

URL_ATTRIBUTES = {'href', 'src', 'action', 'poster', 'data-dictionary',
                  'data-svg-zh', 'data-svg-en', 'data-search-index'}
ATTRIBUTE = re.compile(
    r'(?P<attribute>\b(?:href|src|action|poster|content|data-dictionary|data-svg-zh|data-svg-en|data-search-index)\s*=\s*)'
    r'(?P<quote>[\"\'])(?P<url>/(?!/)[^\"\']*)(?P=quote)')


class LocalLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        self.urls.extend(value for name, value in attrs
                         if name in URL_ATTRIBUTES and value)
        self.ids.update(value for name, value in attrs if name == 'id' and value)


def build(base_url):
    parsed = urlsplit(base_url)
    if parsed.scheme not in {'http', 'https'} or not parsed.netloc or parsed.query or parsed.fragment:
        raise ValueError('--base-url must be an absolute HTTP(S) site URL')
    base_path = parsed.path.rstrip('/')
    origin = urlunsplit((parsed.scheme, parsed.netloc, '', '', ''))
    base_url = origin + base_path
    routes = ['/', '/home', '/about', '/research', '/projects',
              '/publications', '/journey', '/contact', '/works', '/lab', '/garden', '/cv', '/now',
              '/journal', '/journal/article', '/ideas', '/ideas/view', '/admin', '/privacy', '/welcome']
    routes += ['/projects/' + project['id'] for project in public_projects()]
    routes += ['/garden/' + note['id'] for note in public_notes()]
    routes += ['/journal/article/' + item['slug'] for item in cms.public_items('article', listed=False)]
    routes += ['/ideas/view/' + item['slug'] for item in cms.public_items('idea', listed=False)]
    route_set = set(routes)
    output = ROOT / '_site'
    # Always rebuild the generated tree: unpublished notes/assets must not survive an earlier export.
    if output.is_symlink() or output.resolve() != ROOT.resolve() / '_site':
        raise ValueError('Build output must resolve to the repository _site directory')
    if output.exists():
        shutil.rmtree(output)
    output.mkdir(exist_ok=True)

    # A repeated local export must not retain an archived project's generated page.
    for project in read_data('projects'):
        if not project.get('published', True):
            archived_page = (output / 'projects' / project['id'] / 'index.html').resolve()
            if not archived_page.is_relative_to(output.resolve() / 'projects'):
                raise ValueError('Archived project path escapes the build directory')
            archived_page.unlink(missing_ok=True)

    def published_path(route):
        return base_path + (route.rstrip('/') + '/' if route != '/' else '/')

    def rewrite(match):
        url = urlsplit(unescape(match['url']))
        normalized = url.path.rstrip('/') or '/'
        path = published_path(normalized) if normalized in route_set else base_path + url.path
        value = urlunsplit(('', '', path, url.query, url.fragment))
        return match['attribute'] + match['quote'] + value + match['quote']

    app.config['TESTING'] = True
    with app.test_client() as client:
        for route in routes + ['/__static_404__']:
            response = client.get(route, base_url=origin)
            expected = 404 if route == '/__static_404__' else 200
            if response.status_code != expected:
                raise RuntimeError(f'Cannot render {route}: HTTP {response.status_code}')
            html = ATTRIBUTE.sub(rewrite, response.get_data(as_text=True))
            canonical = base_url + '/404.html' if expected == 404 else origin + published_path(route)
            html = re.sub(r'(<meta property="og:url" content=")[^"]*(">)',
                          lambda match: match[1] + canonical + match[2], html)
            html = re.sub(r'(<link rel="canonical" href=")[^"]*(">)',
                          lambda match: match[1] + (base_url + '/works/' if route == '/projects' else canonical) + match[2], html)
            target = output / '404.html' if expected == 404 else output / route.strip('/') / 'index.html'
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(html, encoding='utf-8')

    for folder in ['static', 'asset']:
        shutil.copytree(ROOT / folder, output / folder, dirs_exist_ok=True)
    universe.export(output)
    translations=json.loads((output/'static/i18n/translations.json').read_text(encoding='utf-8'))
    for item in cms.snapshot().get('content',[]):
        for field in ['title','summary','seo_title','seo_description']:
            value=item.get(field,{})
            if isinstance(value,dict) and value.get('en') and value.get('zh'):
                translations.append([value['en'],value['zh']])
    (output/'static/i18n/translations.json').write_text(json.dumps(translations,ensure_ascii=False),encoding='utf-8')
    search_rows = search_documents()
    if cms.public_config()['configured']:
        search_rows = [r for r in search_rows if r['kind'] not in {'Article', 'Note'}]
    (output / 'search-index.json').write_text(json.dumps(search_rows, ensure_ascii=False), encoding='utf-8')
    (output / '.nojekyll').touch()
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    excluded = {'/admin', '/journal/article', '/ideas/view'}
    for kind, prefix in [('article', '/journal/article/'), ('idea', '/ideas/view/')]:
        excluded.update(prefix + item['slug'] for item in cms.public_items(kind, listed=False)
                        if not item.get('allow_index', True) or not item.get('show_in_list', True))
    sitemap += [f'  <url><loc>{origin}{quote(published_path(route), safe="/")}</loc></url>'
                for route in routes if route not in excluded]
    sitemap.append('</urlset>')
    (output / 'sitemap.xml').write_text('\n'.join(sitemap) + '\n', encoding='utf-8')
    (output / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {base_url}/sitemap.xml\n', encoding='utf-8')

    # Check the actual exported pages, including alternate-language diagrams and fetch URLs.
    checked = set()
    anchors = {}
    for page in output.rglob('*.html'):
        parser = LocalLinks()
        parser.feed(page.read_text(encoding='utf-8'))
        anchors[page.resolve()] = parser.ids
    for page in output.rglob('*.html'):
        parser = LocalLinks()
        parser.feed(page.read_text(encoding='utf-8'))
        for value in parser.urls:
            url = urlsplit(value)
            if url.scheme or url.netloc:
                continue
            if not url.path and url.fragment:
                if unquote(url.fragment) not in parser.ids:
                    raise RuntimeError(f'Broken page anchor in {page}: {value}')
                continue
            if not url.path.startswith('/'):
                continue
            if base_path and not url.path.startswith(base_path + '/'):
                raise RuntimeError(f'Link escapes the site path in {page}: {value}')
            relative = unquote(url.path[len(base_path):]).lstrip('/')
            target = output / relative
            if target.is_dir():
                target /= 'index.html'
            if not target.is_file():
                raise RuntimeError(f'Broken exported link in {page}: {value}')
            if url.fragment and target.suffix == '.html' and unquote(url.fragment) not in anchors[target.resolve()]:
                raise RuntimeError(f'Broken exported anchor in {page}: {value}')
            checked.add(url.path)
    print(f'Exported {len(routes)} pages and custom 404 to {output}')
    print(f'Verified {len(checked)} local page, image, stylesheet, script, and data URLs')
    print(f'Site URL: {base_url}/')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', required=True, help='Public URL, including the repository path')
    build(parser.parse_args().base_url)
