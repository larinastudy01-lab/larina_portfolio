"""Combine the supplied V7.3 notes with the repository's longer source articles."""
import argparse
from copy import deepcopy
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import yaml

ROOT = Path(__file__).resolve().parent.parent


class Cards(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = {}
        self.current = None
        self.field = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'a' and a.get('data-path', '').startswith('journal/article/'):
            slug = a['data-path'].split('/')[2]
            self.current = self.rows.setdefault(slug, {'tags': a.get('data-tags', '').split(',')})
        if self.current is not None and tag in {'h3', 'p'}:
            self.field = 'title' if tag == 'h3' else 'summary'

    def handle_endtag(self, tag):
        if tag == 'a':
            self.current = None
        if tag in {'h3', 'p'}:
            self.field = None

    def handle_data(self, data):
        if self.current is not None and self.field:
            self.current[self.field] = self.current.get(self.field, '') + data


def seed(source):
    raw = Path(source).read_text(encoding='utf-8')
    parser = Cards()
    parser.feed(raw)
    existing = json.loads((ROOT / 'data/v2_content.json').read_text(encoding='utf-8'))
    summaries = {m[1]: (m[2], m[3]) for m in re.finditer(
        r"'journal/article/([^/]+)/':\['[^']+','[^']+',\[\['([^']+)','([^']+)'\]\]\]", raw)}
    articles = []
    for original in existing:
        if original['kind'] != 'article':
            continue
        row = deepcopy(original)
        card = parser.rows[row['slug']]
        heading, summary = summaries[row['slug']]
        row['title']['zh'] = card['title']
        row['summary']['zh'] = card['summary']
        row['body']['zh'] = [{'type': 'heading', 'level': 2, 'text': heading}, {'type': 'paragraph', 'text': summary}] + row['body'].get('en', [])
        row['tags'] = list(dict.fromkeys(card['tags'] + row['tags']))
        row['category'] = '認知與學習' if row['slug'] == 'behavior-before-score' else '科技與智慧'
        note = (ROOT / 'content/notes' / (row['slug'] + '.md')).read_text(encoding='utf-8')
        metadata = yaml.safe_load(note.split('---', 2)[1])
        row['data'] = {'subtitle': row['title'].get('en', ''), 'reading_time': max(1, sum(len(b.get('text', '')) for b in row['body']['zh']) // 450 + 1),
                       'references': '\n'.join(f"[{r.get('title', '參考資料')}]({r.get('url', '')})" if isinstance(r, dict) else str(r) for r in metadata.get('references', [])),
                       'media_ids': [], 'v73_summary': summary}
        row['author_name'] = 'Larina'
        articles.append(row)
    (ROOT / 'data/journal_seed.json').write_text(json.dumps(articles, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    sql = ['-- Public source notes only. Run before the older portfolio seed on a new project.', 'begin;']
    columns = list(articles[0])
    for row in articles:
        values = []
        for key in columns:
            value = row[key]
            if key == 'tags':
                values.append('array[' + ','.join("'" + t.replace("'", "''") + "'" for t in value) + ']::text[]')
            elif isinstance(value, (dict, list)):
                values.append("'" + json.dumps(value, ensure_ascii=False).replace("'", "''") + "'::jsonb")
            elif isinstance(value, bool):
                values.append(str(value).lower())
            elif isinstance(value, int):
                values.append(str(value))
            elif value is None:
                values.append('null')
            else:
                values.append("'" + str(value).replace("'", "''") + "'")
        sql.append('insert into public.content_items (' + ','.join(columns) + ') values (' + ','.join(values) + ') on conflict(kind,slug) do nothing;')
    sql.append('commit;')
    (ROOT / 'supabase/seeds/journal_v8.sql').write_text('\n'.join(sql) + '\n', encoding='utf-8')
    print(f'Preserved {len(articles)} complete source notes, dates, tags and references.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source')
    seed(parser.parse_args().source)
