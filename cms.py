"""Public-only CMS snapshot and safe structured-block renderer.

The static builder consumes only an anonymous RLS-filtered snapshot. It never
uses a service key or reads administrator exports.
"""
import json
import os
import re
from datetime import datetime, timezone
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
from markupsafe import Markup

ROOT = Path(__file__).resolve().parent
KINDS = {'article', 'idea', 'project', 'research', 'publication', 'milestone', 'skill', 'interest', 'cv'}
SECTIONS = ['announcements', 'hero', 'highlights', 'research', 'projects', 'publications', 'ideas', 'journal', 'milestones', 'interests', 'contact']


def snapshot():
    path = os.environ.get('PORTFOLIO_CMS_SNAPSHOT')
    return json.loads(Path(path).read_text(encoding='utf-8')) if path else {}


def is_public(item, now=None):
    if item.get('status') not in {'published', 'scheduled'} or item.get('visibility') != 'public':
        return False
    try:
        date = datetime.fromisoformat(item['published_at'].replace('Z', '+00:00'))
        return date.tzinfo is not None and date <= (now or datetime.now(timezone.utc))
    except (KeyError, ValueError, TypeError):
        return False


def text(value, lang='zh'):
    if isinstance(value, str):
        return value
    return (value or {}).get(lang) or (value or {}).get('zh') or (value or {}).get('en') or ''


def public_items(kind, listed=True):
    source = snapshot()
    if source.get('scope') == 'journal' and kind != 'article':
        source = {}
    if 'content' in source:
        records = source['content']
    else:
        records = json.loads((ROOT / 'data/v2_content.json').read_text(encoding='utf-8'))
    return sorted([r for r in records if r.get('kind') == kind and is_public(r)
                   and (not listed or r.get('show_in_list', True))],
                  key=lambda r: (r.get('sort_order', 0), r.get('published_at', '')))


def sections():
    source = snapshot()
    configured = source.get('home_sections') if source.get('scope') != 'journal' else None
    if configured is None:
        configured = json.loads((ROOT / 'data/home_sections.json').read_text(encoding='utf-8'))
    return sorted([s for s in configured if s.get('id') in SECTIONS],
                  key=lambda s: s.get('sort_order', 0))


def highlights():
    now=datetime.now(timezone.utc)
    result=[]
    for item in snapshot().get('announcements', []):
        try:
            start=datetime.fromisoformat(item['starts_at'].replace('Z','+00:00'))
            end=datetime.fromisoformat(item['ends_at'].replace('Z','+00:00')) if item.get('ends_at') else None
            if item.get('enabled') and item.get('highlight') and start <= now and (end is None or end > now):result.append(item)
        except (ValueError,KeyError,TypeError):continue
    return sorted(result,key=lambda item:item.get('sort_order',0))


def safe_url(value):
    value = str(value or '').strip()
    if re.search(r'[\x00-\x20]', value) or value.startswith('//'):
        return ''
    try:
        return value if urlsplit(value).scheme.lower() in {'', 'https', 'http', 'mailto'} else ''
    except ValueError:
        return ''


def selected(section_id, records, kind):
    import uuid
    section=next((s for s in sections() if s['id']==section_id),{})
    chosen=section.get('featured_ids',[])
    if not chosen:return [r for r in records if r.get('core') or r.get('featured')] if section_id=='projects' else records
    defaults={id(item):f'{kind}-{i}' for i,item in enumerate(records)}
    def identity(item):
        slug=item.get('slug') or item.get('id') or item.get('project_id') or defaults[id(item)]
        return item.get('id') if str(item.get('id','')) in chosen else str(uuid.uuid5(uuid.NAMESPACE_URL,'larina-portfolio/'+kind+'/'+slug))
    return sorted([r for r in records if identity(r) in chosen],key=lambda r:chosen.index(identity(r)))


def managed_item(kind,slug):
    return next((r for r in public_items(kind,listed=False) if r['slug']==slug),None)


def render_blocks(blocks):
    """Structured text only; arbitrary HTML and embedded scripts are never parsed."""
    html = []
    for index, b in enumerate(blocks[:1000] if isinstance(blocks, list) else []):
        if not isinstance(b, dict):
            continue
        kind = b.get('type', 'paragraph')
        value = escape(str(b.get('text', '')))
        if kind == 'heading':
            level = max(1, min(3, int(b.get('level', 2))))
            html.append(f'<h{level} id="section-{index}">{value}</h{level}>')
        elif kind in {'paragraph', 'bold', 'italic', 'underline'}:
            tag = {'bold': 'strong', 'italic': 'em', 'underline': 'u'}.get(kind, 'span')
            html.append(f'<p><{tag}>{value}</{tag}></p>')
        elif kind == 'quote':
            html.append(f'<blockquote><p>{value}</p></blockquote>')
        elif kind in {'list', 'checklist'}:
            html.append('<ul>' + ''.join(f'<li>{escape(line)}</li>' for line in str(b.get('text', '')).splitlines()) + '</ul>')
        elif kind in {'code', 'math'}:
            html.append(f'<pre tabindex="0"><code>{value}</code></pre>')
        elif kind == 'table':
            rows = [row.split('|') for row in str(b.get('text', '')).splitlines()][:200]
            html.append('<div class="table-scroll"><table><caption>' + escape(str(b.get('caption', ''))) + '</caption>' + ''.join('<tr>' + ''.join(f'<{"th" if i == 0 else "td"}>{escape(cell)}</{"th" if i == 0 else "td"}>' for cell in row) + '</tr>' for i, row in enumerate(rows)) + '</table></div>')
        elif kind in {'image', 'link', 'pdf'}:
            url = escape(safe_url(b.get('url')), quote=True)
            if url and kind == 'image':
                html.append(f'<figure><a href="{url}"><img src="{url}" alt="{value}" loading="lazy"></a><figcaption>{escape(str(b.get("caption", "")))}</figcaption></figure>')
            elif url:
                html.append(f'<p><a href="{url}" rel="noopener noreferrer">{value or url}</a></p>')
        elif kind == 'youtube' and re.fullmatch(r'[\w-]{11}', str(b.get('text', ''))):
            html.append(f'<p><a href="https://www.youtube.com/watch?v={value}" target="_blank" rel="noopener noreferrer">YouTube: {escape(str(b.get("caption", value)))}</a></p>')
        elif kind == 'divider':
            html.append('<hr>')
    return Markup('\n'.join(html))


def public_file_config():
    return json.loads((ROOT / 'static/config/supabase.json').read_text(encoding='utf-8'))


def public_config():
    # This is the one editable public configuration file. Environment inputs are
    # retained for existing deployments only when both file fields are blank.
    public = public_file_config()
    if not isinstance(public, dict):
        raise ValueError('Supabase public configuration must be an object')
    url, key = public.get('url', ''), public.get('publishableKey', '')
    if not isinstance(url, str) or not isinstance(key, str):
        raise ValueError('Supabase URL and Publishable Key must be strings')
    if not url.strip() and not key.strip():
        url = os.environ.get('SUPABASE_URL', '')
        key = os.environ.get('SUPABASE_PUBLISHABLE_KEY', '')
    url, key = url.strip().rstrip('/'), key.strip()
    if url and (not url.startswith('https://') or not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co', url)):
        raise ValueError('SUPABASE_URL must identify the dedicated HTTPS Supabase project')
    if key and not key.startswith('sb_publishable_'):
        # Legacy JWT keys can encode a service role. Accept modern publishable keys only.
        raise ValueError('Use a modern sb_publishable_ key; never a secret/service key')
    missing = [name for name, value in [('Project URL', url), ('Publishable Key', key)] if not value]
    return {'url': url, 'key': key, 'configured': bool(url and key), 'analytics': False,
            'error': '尚未設定 ' + '、'.join(missing) + '。請完成 Supabase 設定。' if missing else ''}
