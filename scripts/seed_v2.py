"""Generate idempotent CMS seed SQL solely from existing approved public content."""
import json
import re
import sys
import uuid
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from content import ROOT, read_data, public_notes, public_projects
from localization import translate


def bilingual(value):
    return {'zh': translate(value), 'en': value}


def blocks(markdown):
    out = []
    for part in re.split(r'\n\s*\n', markdown.strip()):
        heading = re.match(r'^(#{1,3})\s+(.*)$', part)
        if heading:
            out.append({'type': 'heading', 'level': len(heading[1]), 'text': heading[2]})
        elif part.startswith('```'):
            lines = part.splitlines()
            out.append({'type': 'code', 'language': lines[0][3:], 'text': '\n'.join(lines[1:-1])})
        else:
            part = re.sub(r'\[\[([a-z0-9-]+)\]\]', r'\1', part)
            out.append({'type': 'paragraph', 'text': part})
    return out


def record(kind, slug, title, summary='', data=None, body=None, **extra):
    return dict(id=str(uuid.uuid5(uuid.NAMESPACE_URL, 'larina-portfolio/' + kind + '/' + slug)),
                kind=kind, slug=slug, title=bilingual(title), summary=bilingual(summary),
                body=body or {'en': []}, data=data or {}, status='published', visibility='public',
                published_at='2026-12-09T00:00:00Z', sort_order=0, tags=[],
                show_in_list=True, allow_index=True, allow_share=True, featured=False, **extra)


def sql_json(value):
    return "'" + json.dumps(value, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def main():
    journal = []
    for note in public_notes():
        item = record('article', note['id'], note['title'], note['summary'],
                      body={'en': blocks(note['body'])}, category='研究筆記')
        item.update(tags=note['tags'], published_at=note['updated'][:10] + 'T00:00:00Z')
        journal.append(item)
    ideas = []
    for slug, en, zh, desc_en, desc_zh in [
        ('travel-collections', 'Personal travel collection', '個人旅遊收藏平台', 'An idea for collecting places and personal travel plans. Scope and implementation are still open.', '整理地點與個人旅遊計畫的構想，功能範圍與實作仍待探索。'),
        ('opportunity-explorer', 'Opportunity explorer', '機會探索與競賽資訊平台', 'A future platform for organizing opportunities and competition information. No completed product is claimed.', '整理機會與競賽資訊的未來平台方向，目前尚未完成產品。'),
        ('wearable-rehabilitation', 'Wearables and rehabilitation', '智慧復健與穿戴式感測研究', 'A research direction to explore with professionals. Methods and validation have not been established.', '待與專業人員共同探索的研究方向，研究方法與驗證尚未建立。'),
        ('oneday-next', 'OneDay: what comes next', 'OneDay 未來發展藍圖', 'Future possibilities for the existing OneDay project, separate from its implemented features.', '既有 OneDay 專案的後續可能性，與目前已實作功能分開呈現。')]:
        item = record('idea', slug, en, desc_en, stage='Idea')
        item.update(title={'zh': zh, 'en': en}, summary={'zh': desc_zh, 'en': desc_en},
                    published_at='2026-12-17T16:00:00Z')
        ideas.append(item)
    (ROOT / 'data/v2_content.json').write_text(json.dumps(journal + ideas, ensure_ascii=False, indent=2), encoding='utf-8')
    names = [('announcements','Recently','近期動態'),('hero',"Hello, I'm",'你好，我是'),('highlights','Recent Highlights','近期亮點'), ('research','Research Interests','研究方向'),
             ('projects','Featured Projects','精選作品'), ('publications','Research Publications','研究發表'),
             ('ideas','Idea Garden','未來構想'), ('journal','Latest Journal','最新文章'),
             ('milestones','Milestones','重要里程碑'), ('interests','Beyond Research','研究以外'),
             ('contact','Contact & Collaboration','聯絡與合作')]
    sections = [dict(id=key, title={'en': en, 'zh': zh}, subtitle={'en': en, 'zh': zh}, enabled=True,
                     sort_order=i, item_limit=6 if key in {'research','milestones'} else 3, featured_ids=[])
                for i,(key,en,zh) in enumerate(names)]
    next(s for s in sections if s['id']=='hero')['subtitle']={'zh':'研究 · 創意 · 生活','en':'RESEARCH · CREATIVITY · LIFE'}
    (ROOT / 'data/home_sections.json').write_text(json.dumps(sections, ensure_ascii=False, indent=2), encoding='utf-8')
    records = list(journal + ideas)
    for i,p in enumerate(public_projects()):
        item = record('project', p['id'], p['title'], p['summary'], data=p, stage=p['stage'])
        item.update(sort_order=i, featured=p.get('featured', False), tags=p['tags'])
        records.append(item)
    for kind,name in [('research','research'),('publication','publications'),('milestone','timeline'),('skill','skills')]:
        for i,p in enumerate(read_data(name)):
            item = record(kind, p.get('id', p.get('project_id', kind + '-' + str(i))), p['title'],
                          p.get('description', p.get('note', p.get('evidence',''))), data=p)
            item['sort_order'] = i
            records.append(item)
    target = ROOT / 'supabase/seeds/portfolio.sql'
    target.parent.mkdir(parents=True, exist_ok=True)
    sql = ['-- Generated from approved repository records. Re-running never overwrites edited rows.', 'begin;']
    for r in records:
        sql.append('insert into public.content_items (id,kind,slug,title,summary,body,data,status,visibility,published_at,sort_order,tags,featured,category,stage) values (' +
                   ','.join(["'" + r['id'] + "'", "'" + r['kind'] + "'", "'" + r['slug'] + "'", sql_json(r['title']),sql_json(r['summary']),sql_json(r['body']),sql_json(r['data']),"'published'","'public'","'" + r['published_at'] + "'",str(r['sort_order']),"array[" + ','.join("'" + t.replace("'","''") + "'" for t in r['tags']) + "]::text[]",str(r['featured']).lower(),"'" + r.get('category','').replace("'","''") + "'","'" + r.get('stage','').replace("'","''") + "'"]) + ') on conflict (kind,slug) do nothing;')
    for s in sections:
        sql.append('insert into public.home_sections (id,title,subtitle,sort_order,item_limit) values (' + ','.join(["'" + s['id'] + "'",sql_json(s['title']),sql_json(s['subtitle']),str(s['sort_order']),str(s['item_limit'])]) + ') on conflict (id) do nothing;')
    sql.append("insert into public.profiles (id,data) values ('larina'," + sql_json(read_data('profile')) + ") on conflict (id) do nothing;")
    for update in read_data('updates'):
        identity=str(uuid.uuid5(uuid.NAMESPACE_URL,'larina-portfolio/announcement/'+update['date']+'/'+update['title']))
        sql.append('insert into public.announcements (id,title,summary,url,starts_at) values ('+
                   ','.join(["'"+identity+"'",sql_json(bilingual(update['title'])),sql_json(bilingual(update['body'])),
                             "'"+update['url'].replace("'","''")+"'","'"+update['date']+"T00:00:00Z'"])+') on conflict (id) do nothing;')
    sql += ['commit;', '']
    target.write_text('\n'.join(sql), encoding='utf-8')
    print(f'Generated {len(records)} idempotent content seeds, {len(sections)} sections; original data unchanged.')


if __name__ == '__main__':
    main()
