"""Public content adapters shared by Flask, static export, search, and evidence views."""
import json
import re
from pathlib import Path
from html import escape, unescape
from urllib.parse import urlsplit
import markdown
import yaml
from markupsafe import Markup

ROOT = Path(__file__).resolve().parent


def safe_note_html(rendered):
    """Raw HTML is already escaped; reject unsafe Markdown URL protocols as well."""
    def safe_attribute(match):
        value = unescape(match[2])
        if re.search(r'[\x00-\x20]', value) or urlsplit(value).scheme.lower() not in {'', 'http', 'https', 'mailto'}:
            return match[1] + '"#"'
        return match[0]
    cleaned = re.sub(r'((?:href|src)=)"([^"]*)"', safe_attribute, rendered)
    return Markup(cleaned.replace('<pre>', '<pre tabindex="0">'))


def read_data(name):
    return json.loads((ROOT / 'data' / f'{name}.json').read_text(encoding='utf-8'))


def public_projects():
    supplements = {p['id']: p for p in read_data('project_details')}
    projects = []
    for source in read_data('projects'):
        if not source.get('published', True) or source.get('status') == 'draft':
            continue
        project = dict(source, **{k: v for k, v in supplements.pop(source['id'], {}).items() if k != 'id'})
        if project.get('status') in {'draft', 'archived'} or project.get('published') is False:
            continue
        projects.append(project)
    projects.extend(p for p in supplements.values() if p.get('status') == 'published')
    for project in projects:
        project.setdefault('status', 'published')
        project.setdefault('stage', 'Course project' if 'Course' in project['type'] else 'Research prototype')
        project.setdefault('technologies', [])
        project.setdefault('perspectives', ['All', 'Engineering'])
        project.setdefault('categories', project['tags'])
        project.setdefault('short_title', project['title'].split('|')[0].strip())
        project.setdefault('source_note', 'Portfolio source record; contribution and limitations are described below.')
        project.setdefault('core', False)
        project['sort_year'] = (re.search(r'20\d{2}', project.get('year', '')) or [''])[0]
    return sorted(projects, key=lambda p: p.get('priority', 100))


def public_notes():
    notes = []
    for source in sorted((ROOT / 'content' / 'notes').glob('*.md')):
        raw = source.read_text(encoding='utf-8')
        if not raw.startswith('---\n'):
            continue
        _, frontmatter, body = raw.split('---', 2)
        meta = yaml.safe_load(frontmatter)
        if meta.get('publish') is not True or meta.get('status') != 'published':
            continue
        if not re.fullmatch(r'[a-z0-9-]+', meta.get('id', '')):
            raise ValueError(f'Invalid public note id: {source.name}')
        meta.update(body=body.strip(), links=re.findall(r'\[\[([a-z0-9-]+)\]\]', body))
        meta['reading_time'] = max(1, round(len(body.split()) / 180))
        notes.append(meta)
    lookup = {note['id']: note for note in notes}
    for note in notes:
        def wiki(match):
            target = lookup.get(match[1])
            return f'[{target["title"]}](../{target["id"]}/)' if target else escape(match[1])
        body = re.sub(r'\[\[([a-z0-9-]+)\]\]', wiki, escape(note['body']))
        note['html'] = safe_note_html(markdown.markdown(body, extensions=['fenced_code', 'tables', 'footnotes']))
        note['backlinks'] = [n for n in notes if note['id'] in n['links']]
        note['related_notes'] = [lookup[k] for k in note['links'] if k in lookup]
    return sorted(notes, key=lambda n: n['updated'], reverse=True)


def evidence_skills(projects=None):
    projects = projects or public_projects()
    by_id = {p['id']: p for p in projects}
    return [dict(skill, projects=[by_id[i] for i in skill['project_ids'] if i in by_id])
            for skill in read_data('skills') if skill.get('status') == 'published']


def searchable_text(value):
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        return ' '.join(searchable_text(v) for v in value)
    if isinstance(value, dict):
        return ' '.join(searchable_text(v) for k, v in value.items() if k not in {'url', 'src', 'src_en', 'html'})
    return ''


def search_documents():
    """No filesystem crawl or vault import: only explicitly public adapters enter search."""
    documents = []
    for endpoint, title, zh in [('home', 'Home', '首頁'), ('research', 'Research', '研究'),
                               ('works', 'Works', '作品'), ('lab', 'Lab', '實驗室'),
                               ('garden', 'Garden', '知識花園'), ('about', 'About', '關於'),
                               ('cv', 'CV & Contact', '履歷聯絡'), ('now', 'Now', '近況'),
                               ('publications', 'Publications', '論文研究發表')]:
        documents.append(dict(id='page-' + endpoint, title=title, kind='Page', text=zh, url='/' + endpoint + '/'))
    for project in public_projects():
        documents.append(dict(id=project['id'], title=project['title'], kind='Project',
                              text=searchable_text(project), summary=project['summary'],
                              url='/projects/' + project['id'] + '/'))
    for research in read_data('research'):
        documents.append(dict(id=research['id'], title=research['title'], kind='Research',
                              text=searchable_text(research), summary=research['description'],
                              url='/research/#' + research['id']))
    for index, publication in enumerate(read_data('publications')):
        documents.append(dict(id='publication-' + str(index), title=publication['title'], kind='Publication',
                              text=searchable_text(publication), summary=publication['note'],
                              url='/publications/#' + publication['project_id']))
    for note in public_notes():
        documents.append(dict(id=note['id'], title=note['title'], kind='Note', text=note['body'] + ' ' + ' '.join(note['tags']),
                              summary=note['summary'], url='/garden/' + note['id'] + '/'))
    for skill in evidence_skills():
        documents.append(dict(id=skill['id'], title=skill['title'], kind='Skill', text=skill['evidence'],
                              summary=skill['evidence'], url='/about/#skill-' + skill['id']))
    for index, item in enumerate(read_data('timeline')):
        documents.append(dict(id='experience-' + str(index), title=item['title'], kind='Experience',
                              text=item['description'], summary=item['description'], url='/journey/'))
    return documents
