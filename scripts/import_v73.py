"""One-time, deterministic migration of the owner-supplied V7.3 HTML."""
import argparse
import base64
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def migrate(source):
    raw = Path(source).read_text(encoding='utf-8')
    assets = ROOT / 'static/images/v73'
    assets.mkdir(parents=True, exist_ok=True)
    images = {}

    def image(match):
        data = base64.b64decode(match[2], validate=True)
        name = hashlib.sha256(data).hexdigest()[:20] + '.' + {'jpeg': 'jpg'}.get(match[1], match[1])
        (assets / name).write_bytes(data)
        images[name] = len(data)
        return '/static/images/v73/' + name

    html = re.sub(r'data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)', image, raw)
    # CSS and scripts remain in their original order; no work/research prose is rewritten.
    styles = re.findall(r'<style[^>]*>(.*?)</style>', html, re.S)
    styles = [s.replace('.ticker-track{animation:none!important;transform:none!important}', '') for s in styles]
    html = re.sub(r'<style[^>]*>.*?</style>', '', html, flags=re.S)
    (ROOT / 'static/css/universe.css').write_text('\n'.join(styles), encoding='utf-8')
    scripts = re.findall(r'<script[^>]*>(.*?)</script>', html, re.S)
    main = scripts[0]
    main = main.replace("const BASE='https://larinastudy01-lab.github.io/larina_portfolio/'", "const BASE=new URL(document.querySelector('meta[name=site-root]').content,location.origin).href")
    main = main.replace("const asset=n=>BASE+'static/images/'+n;", "const asset=n=>n.startsWith('/static/')?BASE.replace(/\\/$/,'')+n:/^https?:/.test(n)?n:BASE+'static/images/'+n;")
    # Extracted absolute asset paths must also work under the Pages repository prefix.
    main = main.replace("p.image=conceptCovers[p.slug]", "p.image=BASE.replace(/\\/$/,'')+conceptCovers[p.slug]")
    main = main.replace("project.image.startsWith('data:')", "project.image.startsWith('data:')||project.image.startsWith('http')")
    main = main.replace("p.image.startsWith('data:image/')", "(p.image.startsWith('data:image/')||p.image.startsWith('http'))")
    main = main.replace("image:'/static/", "image:BASE.replace(/\\/$/,'')+'/static/")
    main = main.replace("function activatePath(path){", "function activatePath(path){if(path.startsWith('journal/article/')){navigate('#journal/'+path.split('/')[2]);return true;}")
    main = main.replace("const pageNames={", "const pageNames={article:'Little Journal',studio:'Little Journal Studio',")
    main = main.replace("const id=Object.hasOwn(pageNames,page)?page:'top'", "const id=page.startsWith('journal/')?'article':Object.hasOwn(pageNames,page)?page:'top'")
    main = main.replace("if(id==='journal')filterJournal()", "document.dispatchEvent(new Event('universe-route'))")
    main = main.replace("function navigate(hash){if(location.hash===hash){showPage(hash)}else{location.hash=hash;showPage(hash)}}", "function navigate(hash){if(location.hash===hash)showPage(hash);else location.hash=hash}")
    start = main.index('// Journal category tags')
    end = main.index('// Contact form.', start)
    main = main[:start] + main[end:]
    main = re.sub(r"^'journal/article/[^\n]+\n", '', main, flags=re.M)
    start = main.index('// Local CMS prototype')
    end = main.index('document.getElementById("backTop")', start)
    main = main[:start] + main[end:]
    # Keep the owner's chosen local photos readable, without the insecure local CMS.
    start = main.index("document.getElementById('personalPhoto').addEventListener")
    main = main[:start]
    main += "\ndocument.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')&&!document.querySelector('dialog[open]')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='☰';menu.focus()}});\n"
    fish = scripts[2]
    fish = re.sub(r'let enabled=true;try\{enabled=.*?catch\{\}', 'const enabled=true;', fish)
    start = fish.index("const toggle=document.createElement('button')")
    end = fish.index('const tones=', start)
    fish = fish[:start] + fish[end:]
    start = fish.index('function update(){')
    end = fish.index('function particle(', start)
    fish = fish[:start] + fish[end:]
    fish = fish.replace("matchMedia('(any-pointer:fine)')", "matchMedia('(hover:hover) and (pointer:fine)')")
    # Experience remains an independent page, with the exact V7.3 source records.
    experience = scripts[3]
    experience = experience[:experience.index('let records=defaults;')] + 'let records=defaults;\n' + experience[experience.index('const el='):]
    experience = experience.replace('admin.replaceChildren();', '')
    start = experience.index('  const row=el(')
    end = experience.index('\n }\n', start)
    experience = experience[:start] + experience[end:]
    start = experience.index('function move(')
    experience = experience[:start] + 'render();\n})();'
    slides = scripts[5]
    carousel = scripts[6]
    carousel = carousel.replace("function schedule(){ clearTimeout(timer); if(!paused && n>1)", "function schedule(){ clearTimeout(timer); if(!paused && !document.hidden && !matchMedia('(prefers-reduced-motion:reduce)').matches && !document.body.classList.contains('motion-off') && box.closest('.page-view[hidden],dialog:not([open])')===null && n>1)")
    carousel = carousel.replace('    box._lcStop=()=>clearTimeout(timer);', "    box._lcStop=()=>clearTimeout(timer);\n    box._lcSchedule=schedule;\n    slides.forEach(img=>img.addEventListener('error',()=>{img.alt=name+' · 圖片暫時無法載入';img.classList.add('lc-failed')}));")
    carousel = carousel.replace('    go(startAt||0);', "    go(startAt||0);\n    dots.forEach((d,k)=>d.setAttribute('aria-pressed',String(k===cur)));\n    box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(cur+1);if(e.key==='ArrowLeft')go(cur-1)});")
    carousel = carousel.replace("dots[cur].classList.add('on');", "dots[cur].classList.add('on');dots.forEach((d,k)=>d.setAttribute('aria-pressed',String(k===cur)));")
    carousel = carousel.replace("  function close(){ dlg.close(); }", "  function reschedule(){document.querySelectorAll('.lc-box').forEach(b=>b._lcSchedule?.())}\n  document.addEventListener('visibilitychange',reschedule);\n  document.addEventListener('universe-route',reschedule);\n  matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',reschedule);\n  new MutationObserver(reschedule).observe(document.body,{attributes:true,attributeFilter:['class']});\n  document.getElementById('caseDialog').addEventListener('close',()=>{document.querySelector('#caseScroll .lc-box')?._lcStop?.()});\n  function close(){ dlg.close(); }")
    motion = scripts[1].replace("let enabled=true;", "let enabled=true;try{enabled=localStorage.getItem('larina-motion')!=='off'}catch{}")
    motion = motion.replace('};update();let last=', "};document.querySelector('.footlinks').prepend(toggle);update();let last=")
    js = [main, motion, fish, experience, scripts[4], slides, carousel]
    index = 0

    def script(_):
        nonlocal index
        name = f'universe-{index}.js'
        (ROOT / 'static/js' / name).write_text(js[index], encoding='utf-8')
        index += 1
        return '<script src="/static/js/' + name + '"></script>'

    html = re.sub(r'<script[^>]*>.*?</script>', script, html, flags=re.S)
    html = re.sub(r'<dialog[^>]*id="studioDialog".*?</dialog>', '', html, flags=re.S)
    html = re.sub(r'<a class="entry" data-path="journal/article/.*?</a>', '', html, flags=re.S)
    html = html.replace('<main>', '<main id="main">')
    html = html.replace('</head>', '<meta name="site-root" content="/"/><meta name="portfolio-version" content="8.1"/><meta property="og:title" content="Larina’s Little Universe · V8.1 Database Integration"/><meta property="og:type" content="website"/><meta property="og:image" content="/static/images/profile/larina-portrait.webp"/><link rel="canonical" href="https://larinastudy01-lab.github.io/larina_portfolio/home/"/><link rel="icon" type="image/svg+xml" href="/static/icons/favicon.svg"/><link rel="stylesheet" href="/static/css/universe.css"/><link rel="stylesheet" href="/static/css/journal-studio.css"/></head>')
    html = html.replace('</main>', '<section class="page-view section" id="article" hidden><div class="wrap" id="articleReader"></div></section><section class="page-view section" id="studio" hidden><div class="wrap" id="journalStudio"><p role="status">工作室元件尚未載入，請重新整理並檢查網路連線。</p></div></section></main>')
    html = html.replace('</body>', '<dialog id="studioLoginDialog" class="studio-entry-dialog" aria-labelledby="studioLoginTitle"><div class="journal-studio-title"><h2 id="studioLoginTitle">Little Journal Studio</h2><button type="button" class="small-action" data-login-close aria-label="關閉登入視窗">關閉</button></div><div data-login-content><p role="status">登入元件尚未載入，請重新整理。若持續發生，請檢查網站腳本是否被瀏覽器封鎖。</p><label>電子郵件<input type="email" autocomplete="username" disabled></label><label>密碼<input type="password" autocomplete="current-password" disabled></label><button type="button" disabled>登入</button><button type="button" data-login-reload>重新整理</button></div></dialog>' + '<script src="/static/js/studio-entry.js"></script><script id="cms-config" type="application/json">__CMS_CONFIG__</script><script src="/static/js/cms-client.js"></script><script src="/static/js/blocks.js"></script><script src="/static/vendor/purify.min.js"></script><script src="/static/js/journal-public.js"></script><script src="/static/js/journal-studio.js"></script></body>')
    html = html.replace('<body>', '<body data-no-translate>')
    html = html.replace('此單檔只有本機編輯原型，不提供正式身分驗證、追蹤分析或安全的私人資料儲存。', '本站以 GitHub Pages 提供公開內容；文章工作室使用 Supabase 身分驗證與權限保護，未設定後端時不能登入或儲存文章。')
    (ROOT / 'content/universe.html').write_text(html, encoding='utf-8')
    report = {'source_sha256': hashlib.sha256(raw.encode()).hexdigest(), 'source_bytes': len(raw.encode()), 'unique_images': len(images), 'image_bytes': sum(images.values()), 'files': images}
    (ROOT / 'data/v73_assets.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps({k:v for k,v in report.items() if k!='files'}, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source')
    migrate(parser.parse_args().source)
