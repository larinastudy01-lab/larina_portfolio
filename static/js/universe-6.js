
(function(){
  /* ▼▼▼ 各作品簡報網址（精簡版 short／完整版 full）。要換網址就改這裡 ▼▼▼ */
  const DECKS = {
    'unfinished-tales': { short: 'https://drive.google.com/file/d/1OQGrFeMPpUMykQ_cDK9O7HNST8FoBjO_/view?usp=drive_link',
                        full:  'https://drive.google.com/file/d/1BZkRbpyGLtOYH5zPxND0DjGC3gjTAZ1H/view?usp=drive_link' },
    'executive-function': { short: 'https://drive.google.com/file/d/1G14zVlT82zY4Bv8UlzWcv-G9VvR2g3iF/view?usp=drive_link',
                          full:  'https://drive.google.com/file/d/1gm9ALGduzw5DvTbZaM_CNnNbYfuuUv9i/view?usp=drive_link' },
    'collocation-errors': { short: 'https://drive.google.com/file/d/1APKTHthmFSU6W2iT36F4B9YDv5rHjXlP/view?usp=drive_link',
                          full:  'https://drive.google.com/file/d/1Hdd2987H0STeymQPYM23kCndydcQk3qa/view?usp=drive_link' },
    'nba-through-ages': { short: 'https://drive.google.com/file/d/10Ww-ITMZyNkmBNFbgZsuds5jbIT2Lemg/view?usp=drive_link',
                        full:  'https://drive.google.com/file/d/1Nw8hg7g0FLJ8SeeaOSCI5xaWhJyccdTY/view?usp=drive_link' },
    'ai-writing-feedback': { short: 'https://drive.google.com/file/d/1do2MwJ_1-fFUjCDbfgN2iiilgPALApH-/view?usp=drive_link',
                           full:  'https://drive.google.com/file/d/1GmrLR188P-NcioRdCM-E5mNBu07uoDsS/view?usp=drive_link' },
    'chatgpt-usage': { short: 'https://drive.google.com/file/d/1KxH0Wf4L2nFkZhyUucGisVcWdjeofzNG/view?usp=drive_link',
                     full:  'https://drive.google.com/file/d/1ab_4in2HXpEasLLRNNBa_-6TA01ml6lA/view?usp=drive_link' },
    'sleep-posture': { short: 'https://drive.google.com/file/d/1tR_Dn87fgZUu0PVGzrLeEMrjCfrjjtyD/view?usp=drive_link',
                     full:  'https://drive.google.com/file/d/1nHKG_7j7UY9aCnUEkvGbXVIWREUfNzWy/view?usp=drive_link' },
    'oneday': { short: 'https://drive.google.com/file/d/1YXJ1J_qzjozKcm_w5R96iFnSFvtB6pc-/view?usp=drive_link',
              full:  'https://drive.google.com/file/d/1dweoDl2ZCquoXdl8cIE5FWpipDOcwfRy/view?usp=drive_link' },
  };
  /* 精簡版簡報的「投影片圖片」：有放圖片的作品，右側會變成自動輪播；沒放的就顯示雲端硬碟預覽 */
  const SLIDE_IMAGES = window.Larina_SLIDE_IMAGES || {
    // 'executive-function': ['decks/executive-function/01.webp', 'decks/executive-function/02.webp', ...],
  };
  const CAROUSEL_SECONDS = 4;   // 輪播每張停幾秒
  /* 如果之後改成 Google 簡報格式（docs.google.com/presentation 的網址），會自動播放；每張停幾秒： */
  const SECONDS_PER_SLIDE = 8;
  const LOOP = false;
  /* ▲▲▲ 下面不用動 ▲▲▲ */

  function toEmbed(url){
    if(!url) return '';
    let m;
    if(m = url.match(/presentation\/d\/e\/([\w-]+)/))  return 'https://docs.google.com/presentation/d/e/'+m[1]+'/embed?start=true&loop='+LOOP+'&delayms='+SECONDS_PER_SLIDE*1000;
    if(m = url.match(/presentation\/d\/([\w-]+)/))     return 'https://docs.google.com/presentation/d/'+m[1]+'/embed?start=true&loop='+LOOP+'&delayms='+SECONDS_PER_SLIDE*1000;
    if(m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/)) return 'https://drive.google.com/file/d/'+m[1]+'/preview';
    return '';
  }
  const dlg = document.getElementById('slidesDialog');
  const frame = document.getElementById('slidesFrame');
  const title = document.getElementById('slidesTitle');
  const newTab = document.getElementById('slidesNewTab');

  function open(url, name){
    const embed = toEmbed(url);
    title.textContent = name || '簡報';
    frame.innerHTML = embed
      ? '<iframe src="'+embed+'" title="'+(name||'簡報').replace(/"/g,'')+'" allow="autoplay; fullscreen" allowfullscreen></iframe>'
      : '<div class="slides-soon">簡報即將上線 ✧</div>';
    newTab.hidden = !url; if(url) newTab.href = url;
    document.body.append(dlg); dlg.showModal();
  }
  window.Larina_deckButtons = function(slug, projectTitle, hasSolid){
    const d = DECKS[slug]; if(!d) return '';
    const t = String(projectTitle||'').replace(/"/g,'&quot;');
    return (d.full ?'<button type="button" class="cta" data-open-slides data-deck="'+d.full+'" data-deck-title="'+t+' · 完整版簡報">完整版簡報</button>':'');
  };


  /* ===== 輪播 ===== */
  function buildCarousel(box, imgs, name, startAt, big){
    if(box._lcStop) box._lcStop();
    const n = imgs.length, ms = CAROUSEL_SECONDS*1000;
    box.innerHTML =
      '<div class="lc-track">'+imgs.map((u,i)=>'<img class="lc-slide" src="'+u+'" alt="'+String(name).replace(/"/g,'')+' 簡報第 '+(i+1)+' 頁"'+(i>1&&!big?' loading="lazy"':'')+'>').join('')+'</div>'
      + '<button type="button" class="lc-arrow lc-prev" aria-label="上一張"></button>'
      + '<button type="button" class="lc-arrow lc-next" aria-label="下一張"></button>'
      + '<div class="lc-dots">'+imgs.map((_,i)=>'<button type="button" class="lc-dot" aria-label="第 '+(i+1)+' 張"><i></i></button>').join('')+'</div>'
      + (big?'':'<span class="lc-zoom">⤢ 點一下放大</span>');
    box.classList.add('lc-box'); box.style.setProperty('--lc-ms', ms+'ms');
    const slides=[...box.querySelectorAll('.lc-slide')], dots=[...box.querySelectorAll('.lc-dot')];
    let cur=0, timer=null, paused=false;
    function go(i){
      cur=(i+n)%n;
      slides.forEach((s,k)=>s.classList.toggle('on',k===cur));
      dots.forEach((d,k)=>{ d.classList.toggle('done',k<cur); d.classList.remove('on'); });
      void box.offsetWidth;
      dots[cur].classList.add('on');dots.forEach((d,k)=>d.setAttribute('aria-pressed',String(k===cur)));
      schedule();
    }
    function schedule(){ clearTimeout(timer); if(!paused && !document.hidden && !matchMedia('(prefers-reduced-motion:reduce)').matches && !document.body.classList.contains('motion-off') && box.closest('.page-view[hidden],dialog:not([open])')===null && n>1) timer=setTimeout(()=>{ if(!box.isConnected) return clearTimeout(timer); go(cur+1); }, ms); }
    function pause(v){ paused=v; box.classList.toggle('lc-paused',v); v?clearTimeout(timer):schedule(); }
    box.querySelector('.lc-prev').onclick=e=>{e.stopPropagation();go(cur-1)};
    box.querySelector('.lc-next').onclick=e=>{e.stopPropagation();go(cur+1)};
    dots.forEach((d,k)=>d.onclick=e=>{e.stopPropagation();go(k)});
    if(!big){
      box.onmouseenter=()=>pause(true); box.onmouseleave=()=>pause(false);
      box.querySelector('.lc-track').onclick=()=>{ pause(true); openBig(imgs,name,cur); };
    }
    let x0=null;
    box.ontouchstart=e=>{x0=e.touches[0].clientX};
    box.ontouchend=e=>{ if(x0===null) return; const dx=e.changedTouches[0].clientX-x0; if(Math.abs(dx)>40) go(cur+(dx<0?1:-1)); x0=null; };
    box.classList.toggle('lc-single', n<2);
    box._lcStop=()=>clearTimeout(timer);
    box._lcSchedule=schedule;
    slides.forEach(img=>img.addEventListener('error',()=>{img.alt=name+' · 圖片暫時無法載入';img.classList.add('lc-failed')}));
    box._lcResume=()=>pause(false);
    go(startAt||0);
    dots.forEach((d,k)=>d.setAttribute('aria-pressed',String(k===cur)));
    box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(cur+1);if(e.key==='ArrowLeft')go(cur-1)});
  }
  function openBig(imgs, name, at){
    title.textContent = (name||'')+' · 精簡版簡報';
    frame.innerHTML=''; newTab.hidden=true;
    buildCarousel(frame, imgs, name, at, true);
    document.body.append(dlg); dlg.showModal();
  }
  /* 作品詳細頁：右側大圖改成直接播放「精簡版簡報」 */
  window.Larina_deckEmbed = function(slug){ const d=DECKS[slug]; return d && d.short ? toEmbed(d.short) : ''; };
  if(typeof displayCase==='function'){
    const _displayCase = displayCase;
    displayCase = function(project){
      _displayCase.apply(this, arguments);
      try{
        const imgs = (SLIDE_IMAGES[project && project.slug] || []).map(x => /^(data:|https?:)/.test(x) ? x : (typeof asset==='function' ? asset(x) : x));
        const src = window.Larina_deckEmbed(project && project.slug);
        const box = document.querySelector('#caseScroll .case-visual');
        if((!src && !imgs.length) || !box) return;
        const video = box.querySelector('.case-cover-video');
        box.className = 'case-visual case-deck';
        if(imgs.length){ buildCarousel(box, imgs, project.title); }
        else box.innerHTML = '<iframe src="'+src+'" title="'+String(project.title).replace(/"/g,'')+' 精簡版簡報" allow="autoplay; fullscreen" allowfullscreen loading="eager"></iframe>'
                      + '<span class="case-deck-label">精簡版簡報</span>';
        const acts=document.getElementById('caseActions'); if(video && acts.querySelector('a[href="'+video.getAttribute('href')+'"]')) video.remove(); else if(video){ video.className='cta'; video.textContent='▶ 展示影片 ↗'; document.getElementById('caseActions').prepend(video); }
      }catch(e){}
    };
  }
  function reschedule(){document.querySelectorAll('.lc-box').forEach(b=>b._lcSchedule?.())}
  document.addEventListener('visibilitychange',reschedule);
  document.addEventListener('universe-route',reschedule);
  matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',reschedule);
  new MutationObserver(reschedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.getElementById('caseDialog').addEventListener('close',()=>{document.querySelector('#caseScroll .lc-box')?._lcStop?.()});
  function close(){ dlg.close(); }
  dlg.addEventListener('close', ()=>{ if(frame._lcStop) frame._lcStop(); frame.innerHTML=''; frame.classList.remove('lc-box','lc-single','lc-paused'); const sm=document.querySelector('#caseScroll .lc-box'); if(sm && sm._lcResume && !sm.matches(':hover')) sm._lcResume(); });
  dlg.addEventListener('click', e=>{ if(e.target===dlg) close(); });
  document.addEventListener('click', e=>{
    const b = e.target.closest('[data-open-slides]');
    if(b){
      e.preventDefault(); e.stopPropagation();
      const slug = b.dataset.deckSlug;
      if(slug && SLIDE_IMAGES[slug] && SLIDE_IMAGES[slug].length && !b.dataset.deck){ openBig(SLIDE_IMAGES[slug], '語言、錯誤與意義', 0); return; }
      const url  = b.dataset.deck || (slug && DECKS[slug] && DECKS[slug].short) || '';
      open(url, b.dataset.deckTitle);
    } else if(e.target.closest('[data-close-slides]')) close();
  }, true);
})();
