(() => {
  const form = document.querySelector('#project-filters');
  if (!form) return;
  const cards = [...document.querySelectorAll('[data-project]')];
  const grid = document.querySelector('#project-results');
  const metadata = JSON.parse(document.querySelector('#project-metadata').textContent);
  const byId = new Map(metadata.map(p => [p.id, p]));
  const controls = [...form.querySelectorAll('[name]')];
  const keys = ['q','year','category','technology','stage','sort','view'];
  const defaults = { q:'',year:'',category:'',technology:'',stage:'',sort:'featured',view:'grid' };
  const views = [...document.querySelectorAll('[data-view-choice]')];
  let currentView = 'grid';
  const readUrl = () => {
    const params = new URLSearchParams(location.search);
    controls.forEach(control => { const value = params.get(control.name) || defaults[control.name]; control.value = control.tagName === 'SELECT' && ![...control.options].some(o => o.value === value) ? defaults[control.name] : value; });
    currentView = ['grid','list','featured'].includes(params.get('view')) ? params.get('view') : 'grid';
    update(false);
  };
  function update(push = true) {
    const state = Object.fromEntries(controls.map(control => [control.name,control.value]));
    state.view = currentView;
    const query = state.q.trim().toLowerCase();
    const matching = cards.filter(card => {
      const project = byId.get(card.dataset.project);
      const haystack = (card.textContent + ' ' + project.short_title + ' ' + project.summary + ' ' + project.tags.join(' ') + ' ' + project.technologies.join(' ')).toLowerCase();
      const show = (!query || query.split(/\s+/).every(term => haystack.includes(term))) && (!state.year || project.sort_year === state.year) && (!state.category || project.categories.includes(state.category)) && (!state.technology || project.technologies.includes(state.technology)) && (!state.stage || project.stage === state.stage) && (state.view !== 'featured' || project.featured || project.core);
      card.hidden = !show; return show;
    });
    const comparators = { featured:(a,b) => (a.priority ?? 100) - (b.priority ?? 100), latest:(a,b) => (b.sort_year || '').localeCompare(a.sort_year || ''), oldest:(a,b) => (a.sort_year || '9999').localeCompare(b.sort_year || '9999'), alphabetical:(a,b) => a.short_title.localeCompare(b.short_title) };
    cards.sort((a,b) => comparators[state.sort](byId.get(a.dataset.project),byId.get(b.dataset.project))).forEach(card => grid.append(card));
    grid.dataset.view = currentView;
    views.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.viewChoice === currentView)));
    const en = document.documentElement.lang === 'en';
    document.querySelector('#project-count').textContent = en ? `${matching.length} of ${cards.length} projects` : `${cards.length} 件作品中顯示 ${matching.length} 件`;
    document.querySelector('#empty-projects').hidden = matching.length > 0;
    if (push) {
      const params = new URLSearchParams(location.search);
      keys.forEach(key => { if (state[key] && state[key] !== defaults[key]) params.set(key,state[key]); else params.delete(key); });
      history.replaceState(null,'', location.pathname + (params.size ? '?' + params : '') + location.hash);
    }
  }
  controls.forEach(control => control.addEventListener(control.type === 'search' ? 'input' : 'change', () => update()));
  views.forEach(button => button.addEventListener('click', () => { currentView = button.dataset.viewChoice; update(); }));
  document.querySelectorAll('[data-clear-filters]').forEach(button => button.addEventListener('click', () => { controls.forEach(c => c.value = defaults[c.name]); currentView = 'grid'; update(); }));
  const panel = document.querySelector('.filter-panel');
  const toggle = document.querySelector('.filter-toggle');
  const close = () => { panel.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); document.body.style.removeProperty('overflow'); };
  toggle.addEventListener('click', () => { const open = !panel.classList.contains('open'); panel.classList.toggle('open',open); toggle.setAttribute('aria-expanded',String(open)); if(open){document.body.style.overflow='hidden'; panel.querySelector('select').focus();}else close(); });
  document.querySelector('[data-close-filters]').addEventListener('click', () => { close(); toggle.focus(); });
  panel.addEventListener('keydown',event=>{
    if(!panel.classList.contains('open')) return;
    if(event.key==='Escape'){close();toggle.focus();}
    if(event.key==='Tab'){const items=[...panel.querySelectorAll('select,button')].filter(e=>e.offsetParent!==null);const first=items[0],last=items.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
  });
  matchMedia('(min-width:641px)').addEventListener('change', close);
  form.addEventListener('submit',event=>event.preventDefault());
  window.addEventListener('popstate', readUrl); window.addEventListener('portfolio:language', () => update(false)); readUrl();
})();
