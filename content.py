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
    import cms
    snapshot = cms.snapshot()
    if snapshot.get('scope') == 'journal':
        snapshot = {}  # Only Journal is managed by this dedicated connection.
    if 'content' in snapshot and name == 'updates':
        updates=[]
        now=cms.datetime.now(cms.timezone.utc)
        for row in snapshot.get('announcements',[]):
            try:
                start=cms.datetime.fromisoformat(row['starts_at'].replace('Z','+00:00'))
                end=cms.datetime.fromisoformat(row['ends_at'].replace('Z','+00:00')) if row.get('ends_at') else None
                if row.get('enabled') and start<=now and (end is None or end>now):
                    updates.append(dict(date=row['starts_at'][:10],title=cms.text(row['title']),body=cms.text(row.get('summary')),url=cms.safe_url(row.get('url')) or '/now/',kind='Portfolio'))
            except (ValueError,TypeError,KeyError):continue
        return updates
    if 'content' in snapshot and name in {'research_updates','changelogs'}:
        original=json.loads((ROOT/'data'/f'{name}.json').read_text(encoding='utf-8'))
        projects={p['slug'] for p in cms.public_items('project')}
        return ([r for r in original if 'ai-writing-feedback' in projects] if name=='research_updates'
                else [r for r in original if r.get('project_id')=='portfolio' or r.get('project_id') in projects])
    mapping = {'projects':'project','research':'research','publications':'publication','timeline':'milestone','skills':'skill'}
    if 'content' in snapshot and name in mapping:
        rows = cms.public_items(mapping[name])
        result = []
        for row in rows:
            data = dict(row.get('data') or {})
            data.update(id=data.get('id', row['slug']), title=cms.text(row['title']))
            if name == 'projects':
                data.update(summary=cms.text(row['summary']), featured=row.get('featured', False),
                            stage=row.get('stage', ''), status='published', published=True,
                            priority=row.get('sort_order',0),tags=row.get('tags',[]),cover_url=cms.safe_url(row.get('cover_url')))
                for key,default in {'short_title':cms.text(row['title']),'type':'Project','year':'','role':'','visual':'study','links':[],'process':[],'sections':[],'gallery':[],'technologies':[]}.items():
                    data.setdefault(key, default)
                for field,label in [('demo_url','Live Demo'),('github_url','GitHub')]:
                    if field in data:
                        data['links']=[link for link in data['links'] if link.get('label')!=label]
                        if cms.safe_url(data[field]):data['links'].append({'label':label,'url':cms.safe_url(data[field])})
                data.setdefault('categories',data['tags'])
            elif name == 'research':
                data['description']=cms.text(row['summary']) or data.get('description','')
                data['cms_body']=row.get('body',{})
                for key,default in {'short':cms.text(row['summary']),'related':[],'keywords':[],'symbol':'◎'}.items():data.setdefault(key,default)
            elif name == 'timeline':
                data.setdefault('year','');data['description']=cms.text(row['summary']) or data.get('description','')
            elif name == 'publications':
                for key in ['year','authors','venue','conference','role','presentation','status','status_note','project_id','paper_url','slides_url','location','note','paper_file','presentation_story','citation']:
                    data.setdefault(key,'')
                data.setdefault('gallery',[])
                if row.get('stage'):data['status']=row['stage']
            elif name == 'skills':
                data.setdefault('category','Research & Design');data.setdefault('project_ids',[]);data.setdefault('evidence',cms.text(row['summary']));data['status']='published'
            result.append(data)
        return result
    if 'content' in snapshot and name == 'project_details':
        return []  # Imported project data already includes the original supplements.
    if name == 'profile' and snapshot.get('profiles'):
        original=json.loads((ROOT / 'data/profile.json').read_text(encoding='utf-8'))
        return dict(original, **snapshot['profiles'][0].get('data', {}))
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
    import cms
    managed = {r['slug']:r for r in cms.public_items('article')} if 'content' in cms.snapshot() else None
    notes = []
    for source in sorted((ROOT / 'content' / 'notes').glob('*.md')):
        raw = source.read_text(encoding='utf-8')
        if not raw.startswith('---\n'):
            continue
        _, frontmatter, body = raw.split('---', 2)
        meta = yaml.safe_load(frontmatter)
        if managed is not None and meta.get('id') not in managed:
            continue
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
        if managed is not None:
            row=managed[note['id']]
            note.update(title=cms.text(row['title']), summary=cms.text(row['summary']),
                        html=cms.render_blocks(row['body'].get('zh') or row['body'].get('en') or []))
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
    import cms
    for kind, prefix in [('article', '/journal/article/'), ('idea', '/ideas/view/')]:
        for item in cms.public_items(kind):
            documents.append(dict(id='cms-' + item['id'], title=cms.text(item['title']), kind=kind.title(),
                                  text=cms.text(item['summary']) + ' ' + ' '.join(item.get('tags', [])),
                                  summary=cms.text(item['summary']), url=prefix + item['slug'] + '/'))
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
