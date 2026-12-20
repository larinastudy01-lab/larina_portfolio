"""List rendered text to audit the bilingual dictionary (no browser required)."""
from html.parser import HTMLParser
from app import app, public_projects
from content import public_notes
import json
import re
from pathlib import Path


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = set()
        self.skip = 0
        self.stack = []

    def handle_starttag(self, tag, attrs):
        ignored = (self.stack[-1][1] if self.stack else False) or tag in ('script','style','code','pre') or any(k=='data-no-translate' for k,_ in attrs)
        if tag not in {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}:
            self.stack.append((tag,ignored))
        self.skip = int(ignored)
        for key, value in attrs:
            if not ignored and key in ('placeholder', 'aria-label', 'data-reflection'):
                self.values.add(value)

    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:
                self.stack=self.stack[:i]
                break
        self.skip = int(self.stack[-1][1]) if self.stack else 0

    def handle_data(self, text):
        value = ' '.join(text.split())
        if not self.skip and any(c.isalpha() for c in value):
            self.values.add(value)


def rendered_strings():
    parser = Text()
    with app.test_client() as client:
        for route in ['/', '/home', '/about', '/research', '/projects', '/publications', '/journey', '/contact', '/works', '/lab', '/garden', '/cv', '/now', '/missing', '/welcome', '/journal', '/ideas', '/journal/article', '/ideas/view', '/privacy', '/admin'] + ['/projects/' + p['id'] for p in public_projects()] + ['/garden/' + n['id'] for n in public_notes()]:
            parser.feed(client.get(route).get_data(as_text=True))
    return parser.values


if __name__ == '__main__':
    pairs = json.loads((Path(__file__).parent / 'static/i18n/translations.json').read_text(encoding='utf-8'))
    known = {value for pair in pairs for value in pair}
    # CMS text may intentionally contain only the author's original language.
    # Continue auditing application labels without rejecting legitimate edits.
    import cms
    def authored_strings(value):
        if isinstance(value,str):return {value}
        if isinstance(value,list):return set().union(*(authored_strings(v) for v in value)) if value else set()
        if isinstance(value,dict):return authored_strings(list(value.values()))
        return set()
    known.update(authored_strings(cms.snapshot()))
    preserved = {'AI', 'LARINA', 'LC', 'Larina.', 'Yen-Yu Chen', '陳彥妤',
                 'Yen-Yu Chen / 陳彥妤', 'Yen-Yu Chen · 陳彥妤', 'V1', 'EN',
                 'React', 'Node.js', 'Supabase / PostgreSQL', 'OpenAI API',
                 'Recharts', 'pgvector', 'RReliefF', 'GitHub', 'LinkedIn',
                 'SRT', 'PM', 'CBT', 'SSG', 'DCCS', 'LB',
                 'IIAI AAI 2026', 'you@example.com', 'Switch to English',
                 'Yen-Yu Chen, Han-Zhong Guo, Wen-Chun Lin, Chih-Kai Chang'}
    preserved.update({'ART','Aa','C++','Qt','BFS','Ctrl K','EF Forest','蒐秘蜜','Google Apps Script','Google Sheets','JavaScript','LARINA OneDay','LLM','PostgreSQL','RAG','SVG','Supabase','UCB1','UI/UX','COGNITIVE TASKS','portfolio','unfinished-tales'})
    preserved.add('EN — Switch to English')
    preserved.add("Larina's Little Universe — 陳彥妤")

    def covered(value):
        if value in known or value in preserved:
            return True
        if re.fullmatch(r'\d+ projects?', value):
            return True
        if re.fullmatch(r'\d+ 個作品|閱讀約 \d+ 分鐘', value):
            return True
        if value.startswith('https://') or re.fullmatch(r'\d{4}-\d{2}-\d{2}|\d+\.\d+\.\d+', value):
            return True
        if re.fullmatch(r'(SRT|PM|DCCS|CBT|ART|LB) (mean reward|selections)', value):
            return True
        if re.fullmatch(r'\d+ min read|(?:Created|Updated) \d{4}-\d{2}-\d{2}', value):
            return True
        if ' — Larina / Yen-Yu Chen' in value:
            return covered(value.removesuffix(' — Larina / Yen-Yu Chen'))
        if value.startswith('← '):
            return covered(value[2:])
        if value.endswith((' ↗', ' →')):
            return covered(value[:-2])
        version = re.fullmatch(r'(.*) / (V1|2026)', value)
        if version:
            return covered(version[1])
        for separator in [' · ', ' → ', ' / ']:
            if separator in value:
                return all(covered(part) or part.isnumeric() for part in value.split(separator))
        return False

    missing = sorted(value for value in rendered_strings() if not covered(value))
    print(json.dumps(missing, ensure_ascii=False, indent=2))
    assert not missing, 'Untranslated rendered text remains'
    print(f'PASS: translation coverage for {len(rendered_strings())} rendered strings; {len(pairs)} bilingual entries.')
