(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const english = () => document.documentElement.lang === 'en';
  const label = (en, zh) => english() ? en : zh;
  const t = text => window.portfolioI18n?.translate(text) || text;
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Optional preference. */ } };
  const rawSave = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Optional preference. */ } };
  let toastTimer;
  const toast = message => { const box = $('.toast'); box.textContent = message; box.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => box.classList.remove('visible'), 3000); };
  const root = $('meta[name="site-root"]').content;
  const localUrl = url => root.replace(/\/$/, '') + '/' + url.replace(/^\//, '');
  const previousFocus = new WeakMap();
  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    previousFocus.set(dialog, document.activeElement);
    dialog.showModal();
    (dialog.querySelector('input:not([type=checkbox]), select') || dialog.querySelector('button'))?.focus();
  }
  $$('dialog').forEach(dialog => {
    dialog.querySelector('[data-close]')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
    dialog.addEventListener('close', () => previousFocus.get(dialog)?.focus());
    // Search inputs consume the first Escape to clear themselves in Chromium.
    // Closing the command dialog must still take priority over that native behavior.
    dialog.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dialog.close(); } });
  });
  const menu = $('.menu-toggle');
  const nav = $('#primary-nav');
  function closeMenu(restore = false) { nav.classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); if (restore) menu.focus(); }
  menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; nav.classList.toggle('is-open', open); menu.setAttribute('aria-expanded', String(open)); });
  nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('click', event => { if (!$('.site-header').contains(event.target)) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('is-open')) closeMenu(true); });
  matchMedia('(min-width:901px)').addEventListener('change', () => closeMenu());

  const settings = $('#settings-dialog');
  const themeChoice = $('#theme-choice');
  themeChoice.value = document.documentElement.dataset.theme || 'system';
  function setTheme(value) { document.documentElement.dataset.theme = value; themeChoice.value = value; rawSave('larina-theme', value); }
  themeChoice.addEventListener('change', () => setTheme(themeChoice.value));
  $$('[data-settings]').forEach(button => button.addEventListener('click', () => openDialog(settings)));
  $('#reading-mode').checked = document.documentElement.dataset.reading === 'true';
  document.body.classList.toggle('reading-mode', $('#reading-mode').checked);
  $('#reading-mode').addEventListener('change', event => { document.body.classList.toggle('reading-mode', event.target.checked); rawSave('larina-reading', String(event.target.checked)); });
  $('#reduce-motion').checked = document.documentElement.dataset.motion === 'reduce';
  $('#reduce-motion').addEventListener('change', event => { document.documentElement.dataset.motion = event.target.checked ? 'reduce' : 'system'; rawSave('larina-motion', String(event.target.checked)); });

  const audienceButtons = $$('[data-perspective]');
  $$('.editorial-grid > .work-card').forEach((card, index) => card.dataset.originalOrder = index);
  function perspective(mode) {
    if (!['All', 'Research', 'Engineering', 'Teaching'].includes(mode)) mode = 'All';
    audienceButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.perspective === mode)));
    const orders = { All: ['works', 'research', 'teaching'], Research: ['research', 'works', 'teaching'], Engineering: ['works', 'research', 'teaching'], Teaching: ['teaching', 'works', 'research'] };
    orders[mode].forEach((section, index) => { const el = $(`[data-home-section="${section}"]`); if (el) el.style.order = index; });
    const grid = $('.editorial-grid');
    if (grid) {
      const cards = [...grid.children];
      cards.sort((a, b) => {
        const rank = el => el.classList.contains('flagship') ? -1 : (el.dataset.perspectives.split(' ').includes(mode) ? 0 : 1);
        return rank(a) - rank(b) || Number(a.dataset.originalOrder) - Number(b.dataset.originalOrder);
      }).forEach(card => grid.append(card));
    }
    save('larina-perspective', mode);
    if ($('#perspective-status')) $('#perspective-status').textContent = label(`${mode} perspective. All content remains available.`, `${t(mode)}視角。所有內容皆可繼續存取。`);
  }
  if (audienceButtons.length) { perspective(read('larina-perspective', 'All')); audienceButtons.forEach(button => button.addEventListener('click', () => perspective(button.dataset.perspective))); }

  let indexPromise;
  async function getIndex() {
    if (!indexPromise) indexPromise = fetch($('meta[name="search-index"]').dataset.searchIndex).then(response => { if (!response.ok) throw new Error('Search unavailable'); return response.json(); }).then(async records => {
      const cms=window.PortfolioCMS;if(!cms?.configured)return records;
      // Replace snapshots for CMS records with the current anonymous public result.
      const current=await Promise.all(['article','idea'].map(async kind=>(await cms.publicRows(kind)).map(r=>({id:'cms-'+r.id,title:cms.text(r.title),summary:cms.text(r.summary),text:cms.text(r.summary)+' '+r.tags.join(' '),kind,url:(kind==='article'?'/journal/article/':'/ideas/view/')+'?slug='+r.slug}))));
      return records.filter(r=>!r.id.startsWith('cms-')).concat(current.flat());
    }).catch(error => { indexPromise = null; throw error; });
    return indexPromise;
  }
  const aliases = {'蒐秘蜜':'EF Forest','執行功能':'executive function','糖果屋':'Unfinished Tales','夢回':'NBA','論文':'publication','寫作':'writing','語料':'corpus','研究':'research','履歷':'CV','教學':'learning','能力':'skill','搭配詞':'collocation','程式':'engineering','反應':'reaction','任務':'task','標籤':'label','臺南':'Tainan'};
  function searchScore(doc, query) {
    let q = query.toLocaleLowerCase().trim();
    Object.entries(aliases).forEach(([zh, en]) => { q = q.replaceAll(zh, en.toLowerCase()); });
    const title = `${doc.title} ${t(doc.title)}`.toLocaleLowerCase();
    const haystack = `${title} ${doc.kind} ${doc.text} ${t(doc.summary || '')}`.toLocaleLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);
    return terms.reduce((score, term) => {
      if (title.includes(term)) return score + 12;
      if (haystack.includes(term)) return score + 4;
      if (term.length >= 3) { let i = 0; for (const c of title) if (c === term[i]) i++; if (i === term.length) return score + 1; }
      return score;
    }, 0);
  }
  function rank(docs, query) { return docs.map(doc => ({ ...doc, score: searchScore(doc, query) })).filter(doc => doc.score > 0).sort((a, b) => b.score - a.score); }
  const command = $('#command-center');
  const query = $('#command-query');
  const results = $('#command-results');
  let currentResults = [];
  let active = 0;
  let renderToken = 0;
  const actions = () => [
    { id: 'action-ask', title: 'Ask Larina', kind: 'Action', text: '問答 公開來源', run: () => openDialog($('#ask-dialog')) },
    { id: 'action-theme', title: 'Switch Theme', kind: 'Action', text: '主題 深色 淺色', run: () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark') },
    { id: 'action-language', title: 'Switch Language', kind: 'Action', text: '中文 英文 語言', run: () => $('#language-toggle').click() },
    { id: 'action-cv', title: 'View CV', kind: 'Action', text: '履歷 resume academic engineering download', url: '/cv/' },
    { id: 'action-github', title: 'Open GitHub', kind: 'Action', text: 'source code', external: true, url: 'https://github.com/larinastudy01-lab' },
    { id: 'action-email', title: 'Copy Email', kind: 'Action', text: '信箱 聯絡', run: () => toast(label('Public email has not been supplied.', '公開聯絡信箱尚未提供。')) }
  ];
  function highlight(next) {
    if (!currentResults.length) { query.removeAttribute('aria-activedescendant'); return; }
    active = (next + currentResults.length) % currentResults.length;
    [...results.children].forEach((child, i) => child.setAttribute('aria-selected', String(i === active)));
    query.setAttribute('aria-activedescendant', `command-option-${active}`);
    results.children[active]?.scrollIntoView({ block: 'nearest' });
  }
  function execute(doc) {
    if (!doc) return;
    save('larina-recent', [doc.id, ...read('larina-recent', []).filter(id => id !== doc.id)].slice(0, 6));
    command.close();
    if (doc.run) { doc.run(); return; }
    if (doc.external) { window.open(doc.url, '_blank', 'noopener,noreferrer'); return; }
    location.assign(localUrl(doc.url));
  }
  async function renderSearch() {
    const token = ++renderToken;
    $('#command-status').textContent = label('Loading public records…', '載入公開內容…');
    try {
      const docs = [...await getIndex(), ...actions()];
      if (token !== renderToken) return;
      const q = query.value.trim();
      const recent = read('larina-recent', []);
      currentResults = q ? rank(docs, q).slice(0, 15) : [...recent.map(id => docs.find(doc => doc.id === id)).filter(Boolean), ...docs.filter(doc => !recent.includes(doc.id))].slice(0, 12);
      results.replaceChildren();
      currentResults.forEach((doc, i) => {
        const item = document.createElement('div'); item.className = 'command-result'; item.id = `command-option-${i}`; item.setAttribute('role', 'option'); item.setAttribute('aria-selected', 'false');
        const title = document.createElement('span'); title.textContent = t(doc.title);
        const kind = document.createElement('small'); kind.textContent = t(doc.kind);
        item.append(title, kind); item.addEventListener('click', () => execute(doc)); item.addEventListener('pointermove', () => highlight(i)); results.append(item);
      });
      $('#command-status').textContent = currentResults.length ? label(`${currentResults.length} results${q ? '' : ' · recent & suggested'}`, `${currentResults.length} 筆結果${q ? '' : ' · 最近與建議'}`) : label('No matching records. Try another keyword.', '沒有相符內容，請換個關鍵字。');
      highlight(0);
    } catch { $('#command-status').textContent = label('Search failed to load. Type again to retry.', '搜尋資料載入失敗，重新輸入即可重試。'); }
  }
  function openCommand() { openDialog(command); query.value = ''; renderSearch(); }
  $$('[data-command]').forEach(button => button.addEventListener('click', openCommand));
  query.addEventListener('input', renderSearch);
  query.addEventListener('keydown', event => { if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); highlight(active + (event.key === 'ArrowDown' ? 1 : -1)); } if (event.key === 'Enter') { event.preventDefault(); execute(currentResults[active]); } });
  document.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); command.open ? command.close() : openCommand(); } });
  window.addEventListener('portfolio:language', () => { if (command.open) renderSearch(); });
  $$('[data-ask]').forEach(button => button.addEventListener('click', () => openDialog($('#ask-dialog'))));
  $('#ask-form').addEventListener('submit', async event => {
    event.preventDefault(); const output = $('#ask-results'); const value = $('#ask-query').value.trim(); if (!value) return;
    output.textContent = label('Searching…', '搜尋中…');
    try {
      const matches = rank((await getIndex()).filter(doc => doc.summary), value).slice(0, 4); output.replaceChildren();
      if (!matches.length) { output.textContent = label('No public source supports this query. Try a project name or skill.', '公開資料中沒有足以回答的來源，請嘗試作品名稱或技術。'); return; }
      matches.forEach(doc => { const article = document.createElement('article'); article.className = 'source-result'; const h = document.createElement('h3'); const a = document.createElement('a'); a.href = localUrl(doc.url); a.textContent = t(doc.title); h.append(a); const p = document.createElement('p'); p.textContent = t(doc.summary); article.append(h, p); output.append(article); });
    } catch { output.textContent = label('Public records could not be loaded. Please retry.', '無法載入公開資料，請重試。'); }
  });

  const caseLinks = $$('.case-nav a');
  if (caseLinks.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) { caseLinks.forEach(link => link.toggleAttribute('aria-current', link.hash === '#' + entry.target.id)); } }); }, { rootMargin: '-100px 0px -60% 0px' });
    caseLinks.forEach(link => { const target = document.getElementById(link.hash.slice(1)); if (target) observer.observe(target); });
  }
  let scrolling = false;
  window.addEventListener('scroll', () => { if (scrolling) return; scrolling = true; requestAnimationFrame(() => { const max = document.documentElement.scrollHeight - innerHeight; $('.reading-progress i').style.width = `${max > 0 ? Math.min(100, scrollY / max * 100) : 0}%`; scrolling = false; }); }, { passive: true });
  const revealHash = () => { const target = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (target?.matches('details')) target.open = true; };
  revealHash(); window.addEventListener('hashchange', revealHash);
  async function copy(text, button) {
    try { await navigator.clipboard.writeText(text); toast(label('Copied to clipboard.', '已複製。')); }
    catch { let field = button.parentElement.querySelector('textarea'); if (!field) { field = document.createElement('textarea'); field.className = 'copy-fallback'; field.readOnly = true; field.setAttribute('aria-label', label('Select and copy this text', '請選取並複製文字')); button.parentElement.append(field); } field.value = text; field.focus(); field.select(); toast(label('Select the text and press Ctrl/Cmd+C.', '請選取文字並按 Ctrl/Cmd+C。')); }
  }
  $$('[data-copy]').forEach(button => button.addEventListener('click', () => copy(button.dataset.copy, button)));
  $$('.case-content pre').forEach(pre => { const button = document.createElement('button'); button.type = 'button'; button.textContent = t('Copy Code'); pre.after(button); button.addEventListener('click', () => copy(pre.textContent, button)); });
  $$('[data-print]').forEach(button => button.addEventListener('click', () => window.print()));
  const cvButtons = $$('[data-cv-mode]');
  cvButtons.forEach(button => button.addEventListener('click', () => { const mode = button.dataset.cvMode; cvButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button))); const parts = $$('.cv-section'); parts.forEach(part => { part.style.order = part.dataset[mode] || (mode==='medical'?part.dataset.academic:part.dataset.engineering) || '10';const format={academic:'Academic CV',engineering:'Technical Resume',medical:'Medical AI Resume',general:'General Portfolio'}[mode];part.hidden=Boolean(part.dataset.cvFormat&&part.dataset.cvFormat!==format&&part.dataset.cvFormat!=='General Portfolio'); }); $('.cv-sheet').dataset.mode = mode; }));
  const form = $('#contact-form');
  if (form && !form.hasAttribute('data-live-contact')) { form.querySelector('[type=submit]').disabled = false; form.addEventListener('submit', event => { event.preventDefault(); form.dataset.previewed = 'true'; window.portfolioI18n?.updateDynamicStatus(); $('#form-status').focus(); }); }
  $$('[data-reflection]').forEach(button => button.addEventListener('click', () => { $$('[data-reflection]').forEach(b => b.setAttribute('aria-pressed', String(b === button))); $('.reflection-result').textContent = t(button.dataset.reflection); }));
  $$('[data-filter-text]').forEach(input => input.addEventListener('input', () => { const selector = input.dataset.filterText; const q = input.value.trim().toLowerCase(); let count = 0; $$(selector).forEach(card => { const show = card.textContent.toLowerCase().includes(q); card.hidden = !show; if (show) count++; }); const empty = input.closest('section')?.querySelector('.empty-state'); if (empty) empty.hidden = count > 0; }));
})();
