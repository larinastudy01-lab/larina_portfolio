"""Render the default locale into HTML so the first paint does not shift after fetch."""
from functools import lru_cache
from html import escape, unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent


@lru_cache(maxsize=1)
def dictionary():
    entries = json.loads((ROOT / 'static/i18n/translations.json').read_text(encoding='utf-8'))
    return {' '.join(value.split()): pair[1] for pair in entries for value in pair}


def translate(value):
    key = ' '.join(value.split())
    if not key:
        return value
    lookup = dictionary()
    result = lookup.get(key)
    if result is None:
        if key.endswith(' — Larina / Yen-Yu Chen'):
            result = translate(key.removesuffix(' — Larina / Yen-Yu Chen')) + ' — Larina / Yen-Yu Chen'
        elif ' · ' in key:
            result = ' · '.join(translate(part) for part in key.split(' · '))
        elif key.endswith((' ↗', ' →')):
            result = translate(key[:-2]) + key[-2:]
        elif key.startswith('← '):
            result = '← ' + translate(key[2:])
        elif re.fullmatch(r'\d+ projects?', key):
            result = key.split()[0] + ' 個作品'
        elif re.fullmatch(r'\d+ min read', key):
            result = '閱讀約 ' + key.split()[0] + ' 分鐘'
        else:
            result = key
    return value.replace(value.strip(), result)


class DefaultLocaleHTML(HTMLParser):
    VOID = {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
    IGNORED = {'script','style','code','pre','textarea'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.output = []
        self.stack = []

    def handle_starttag(self, tag, attrs):
        ignored = (self.stack[-1][1] if self.stack else False) or tag in self.IGNORED or any(k == 'data-no-translate' for k, _ in attrs)
        raw = self.get_starttag_text()
        def safe_link(match):
            value=unescape(match[3]).strip()
            allowed={'','http','https','mailto'} if match[1].lower()=='href' else {'','http','https'}
            try:
                unsafe = value.startswith('//') or re.search(r'[\x00-\x20]',value) or urlsplit(value).scheme.lower() not in allowed
            except ValueError:
                unsafe = True
            if unsafe:
                return match[1]+'='+match[2]+('#' if match[1].lower()=='href' else '')+match[2]
            return match[0]
        raw=re.sub(r'\b(href|src|action|poster)\s*=\s*([\"\x27])(.*?)\2',safe_link,raw,flags=re.I|re.S)
        if not ignored:
            raw = re.sub(r'((?:aria-label|placeholder|alt|title)=)"([^"]*)"',
                         lambda m: m[1] + '"' + escape(translate(unescape(m[2])), quote=True) + '"', raw)
        self.output.append(raw)
        if tag not in self.VOID:
            self.stack.append((tag, ignored))

    def handle_startendtag(self, tag, attrs):
        self.output.append(self.get_starttag_text())

    def handle_endtag(self, tag):
        self.output.append('</' + tag + '>')
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                self.stack = self.stack[:index]
                break

    def handle_data(self, data):
        ignored = self.stack and self.stack[-1][1]
        # Preserve script JSON exactly; escaped code/text stays escaped.
        raw = self.stack and self.stack[-1][0] in {'script', 'style'}
        self.output.append(data if raw else escape(data if ignored else translate(data), quote=False))

    def handle_decl(self, declaration):
        self.output.append('<!' + declaration + '>')

    def handle_comment(self, data):
        self.output.append('<!--' + data + '-->')


def localize_html(html):
    parser = DefaultLocaleHTML()
    parser.feed(html)
    parser.close()
    return ''.join(parser.output)
