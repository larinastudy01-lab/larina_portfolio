(() => {
  'use strict';
  const cms=window.PortfolioCMS, blocks=window.PortfolioBlocks;
  const $=selector=>document.querySelector(selector);
  const label=(en,zh)=>document.documentElement.lang==='en'?en:zh;
  const safeLink=(value)=>{const clean=blocks.safeURL(value);if(!clean)return '';return String(value).startsWith('/')?cms.localUrl(value):clean;};
  const track=$('#announcement-track'),toggle=$('#announcement-toggle');
  toggle?.addEventListener('click',()=>{const paused=toggle.getAttribute('aria-pressed')!=='true';toggle.setAttribute('aria-pressed',String(paused));toggle.textContent=paused?label('Play updates','播放動態'):label('Pause updates','暫停動態');toggle.closest('.announcement-bar').classList.toggle('is-paused',paused);});
  async function homepage(){
    if(!cms.configured)return;
    try{
      const [sections,announcements,automatic]=await Promise.all([cms.rows('home_sections','order=sort_order.asc'),cms.rows('announcements','enabled=eq.true&order=sort_order.asc'),cms.rows('content_items','announce=eq.true&visibility=eq.public&status=in.(published,scheduled)&published_at=lte.'+encodeURIComponent(new Date().toISOString()))]);
      const parent=$('#home-sections');
      sections.forEach(s=>{const node=document.querySelector('[data-home-section="'+s.id+'"]');if(!node)return;node.hidden=!s.enabled;node.style.order=s.sort_order;const h=node.querySelector(s.id==='hero'?'#hero-greeting':s.id==='announcements'?'.announcement-label':'h2');if(h)h.textContent=cms.text(s.title);const sub=node.querySelector('.eyebrow');if(sub)sub.textContent=cms.text(s.subtitle);parent?.append(node);});
      const custom=announcements.filter(a=>a.highlight&&a.enabled&&Date.parse(a.starts_at)<=Date.now()&&(!a.ends_at||Date.parse(a.ends_at)>Date.now()));if(custom.length){const grid=document.querySelector('#home-highlights .highlights-grid');grid?.replaceChildren();custom.slice(0,sections.find(s=>s.id==='highlights')?.item_limit||3).forEach(a=>{const card=blocks.el('article');card.className='highlight';const src=blocks.safeURL(a.image_url);if(src){const img=blocks.el('img');img.src=src;img.alt=cms.text(a.title);img.loading='lazy';card.append(img);}const h=blocks.el('h3'),link=blocks.el('a',cms.text(a.title));link.href=safeLink(a.url)||cms.localUrl('/now/');h.append(link);card.append(h,blocks.el('p',cms.text(a.summary)),blocks.el('time',a.starts_at.slice(0,10)));grid?.append(card);});}
      if(track){const now=Date.now();const links=announcements.filter(a=>a.enabled&&Date.parse(a.starts_at)<=now&&(!a.ends_at||Date.parse(a.ends_at)>now));automatic.filter(cms.due).forEach(r=>links.push({title:r.title,url:r.kind==='research'?'/research/':r.kind==='publication'?'/publications/':(r.kind==='article'?'/journal/article/':r.kind==='idea'?'/ideas/view/':'/projects/')+(r.kind==='project'?r.slug+'/':'?slug='+encodeURIComponent(r.slug))}));{track.replaceChildren();links.forEach(a=>{const href=safeLink(a.url);if(!href)return;const link=blocks.el('a',cms.text(a.title));link.href=href;track.append(link);});}}
    }catch{/* The previously published static homepage remains usable. */}
  }
  if($('#home-sections')){homepage();window.addEventListener('portfolio:language',homepage);}
  if(new URLSearchParams(location.search).has('studio-preview'))window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='larina-layout-preview'||!Array.isArray(event.data.sections))return;
    const container=$('#home-sections');if(!container)return;
    event.data.sections.forEach(s=>{if(!/^[a-z]+$/.test(s.id))return;const node=document.querySelector('[data-home-section="'+s.id+'"]');if(!node)return;node.hidden=!s.enabled;node.style.order=s.sort_order;const heading=node.querySelector(s.id==='hero'?'#hero-greeting':s.id==='announcements'?'.announcement-label':'h2');if(heading)heading.textContent=cms.text(s.title);const eyebrow=node.querySelector('.eyebrow');if(eyebrow)eyebrow.textContent=cms.text(s.subtitle);container.append(node);});
  });

  document.querySelectorAll('[data-managed-body]').forEach(node=>{const seed=node.nextElementSibling;if(!seed?.matches('[data-managed-seed]'))return;const body=JSON.parse(seed.textContent);const render=()=>blocks.render(body[document.documentElement.lang==='en'?'en':'zh']||body.zh||body.en||[],node);render();window.addEventListener('portfolio:language',render);});
  const list=$('[data-content-list]');
  if(list){
    let records=JSON.parse($('#content-seed')?.textContent||'[]'),currentPage=1;
    const query=$('#content-query'),category=$('#content-category'),results=$('#content-results'),status=$('#content-status');
    function render(){
      const q=query.value.trim().toLocaleLowerCase();const selected=category.value;
      const matches=records.filter(r=>cms.due(r)&&r.show_in_list!==false&&(!q||[cms.text(r.title),cms.text(r.summary),...(r.tags||[])].join(' ').toLocaleLowerCase().includes(q))&&(!selected||(list.dataset.contentList==='idea'?r.stage:r.category)===selected));
      const pages=Math.max(1,Math.ceil(matches.length/6));currentPage=Math.min(currentPage,pages);results.replaceChildren();
      matches.slice((currentPage-1)*6,currentPage*6).forEach(item=>{const card=blocks.el('article');card.className=list.dataset.contentList==='idea'?'idea-entry':'journal-entry';card.dataset.entry='';const meta=blocks.el('p',list.dataset.contentList==='idea'?item.stage:(item.category||'')+' · '+item.published_at.slice(0,10));meta.className='eyebrow';const h=blocks.el('h2'),a=blocks.el('a',cms.text(item.title));a.href=cms.localUrl((list.dataset.contentList==='idea'?'/ideas/view/':'/journal/article/')+(cms.configured?'?slug='+encodeURIComponent(item.slug):item.slug+'/'));h.append(a);if(item.cover_url&&blocks.safeURL(item.cover_url)){const image=blocks.el('img');image.src=blocks.safeURL(item.cover_url);image.alt=cms.text(item.title);image.loading='lazy';image.width=1200;image.height=750;card.append(image);}card.append(meta,h,blocks.el('p',cms.text(item.summary)));const tags=blocks.el('span',(item.tags||[]).join(' · '));tags.className='muted';card.append(tags);results.append(card);});
      $('#content-empty').hidden=matches.length>0;$('#content-prev').disabled=currentPage===1;$('#content-next').disabled=currentPage===pages;$('#content-page').textContent=currentPage+' / '+pages;
      status.textContent=label(matches.length+' results',matches.length+' 筆結果');
    }
    [query,category].forEach(control=>control.addEventListener('input',()=>{currentPage=1;render();}));
    $('#content-prev').addEventListener('click',()=>{currentPage--;render();results.scrollIntoView({block:'start'});});$('#content-next').addEventListener('click',()=>{currentPage++;render();results.scrollIntoView({block:'start'});});
    window.addEventListener('portfolio:language',render);render();
    if(cms.configured)cms.publicRows(list.dataset.contentList).then(data=>{records=data;const names=[...new Set(data.map(r=>list.dataset.contentList==='idea'?r.stage:r.category).filter(Boolean))];names.forEach(name=>{if(![...category.options].some(o=>o.value===name)){const option=blocks.el('option',name);option.value=name;category.append(option);}});render();}).catch(()=>{status.textContent=label('Live content is unavailable. Showing the last published version.','暫時無法載入最新資料，顯示上次發布版本。');});
  }

  const reader=$('[data-reader]');
  if(reader){
    let item=JSON.parse($('#reader-seed')?.textContent||'null');const slug=new URLSearchParams(location.search).get('slug')||reader.dataset.slug;
    const body=$('#article-body'),status=$('#reader-status'),unlock=$('#unlock-form'),share=$('#article-share');
    function render(){if(!item)return;$('#article-title').textContent=cms.text(item.title);$('#article-summary').textContent=cms.text(item.summary);$('#article-meta').textContent=item.published_at?.slice(0,10)||'';
      const cover=$('#article-cover');cover.replaceChildren();if(item.cover_url&&blocks.safeURL(item.cover_url)){const img=blocks.el('img');img.src=blocks.safeURL(item.cover_url);img.alt=cms.text(item.title);cover.append(img);}body.replaceChildren();unlock.hidden=!item.locked;share.hidden=item.allow_share===false;
      if(item.locked){status.textContent=label('This article requires a password.','此文章需要密碼。');return;}
      const lang=document.documentElement.lang==='en'?'en':'zh';const fallback=!item.body?.[lang]?.length;const content=structuredClone(item.body?.[lang]?.length?item.body[lang]:(item.body?.zh?.length?item.body.zh:item.body?.en)||[]);
      if(reader.dataset.reader==='idea')for(const [key,en,zh]of [['background','Background','問題背景'],['motivation','Motivation','發想原因'],['audience','Intended users','目標使用者'],['positioning','Positioning','產品定位'],['features','Initial features','初步功能'],['progress','Progress','目前進度']])if(item.data?.[key])content.push({type:'heading',level:2,text:label(en,zh)},{type:'paragraph',text:cms.text(item.data[key])});
      $('#translation-notice').hidden=!fallback;$('#translation-notice').textContent=label('Translation unavailable. Showing the original language.','尚無此語言翻譯，顯示原文。');
      blocks.render(content,body,{toc:$('#article-toc')});const length=content.map(b=>b.text||'').join('').length;$('#article-meta').append(document.createTextNode(' · '+label(Math.max(1,Math.ceil(length/800))+' min read','閱讀約 '+Math.max(1,Math.ceil(length/800))+' 分鐘')));status.textContent='';
    }
    share.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);status.textContent=label('Link copied.','已複製文章連結。');}catch{status.textContent=label('Copy the URL from the address bar.','請從網址列複製連結。');}});
    unlock.addEventListener('submit',async event=>{event.preventDefault();const button=unlock.querySelector('button');button.disabled=true;status.textContent=label('Verifying…','驗證中…');try{const data=await cms.invoke('article-access',{kind:'article',slug,password:unlock.elements.password.value});if(!data?.item)throw new Error('文章無法解鎖，請確認密碼或稍後重試。');item=data.item;unlock.reset();render();}catch(error){status.textContent=label('Unable to unlock. Check the password or try later.',error.message);}finally{button.disabled=false;}});
    window.addEventListener('portfolio:language',render);render();
    if(slug&&cms.configured){body.replaceChildren();status.textContent=label('Loading article…','載入內容中…');cms.invoke('article-access',{kind:reader.dataset.reader,slug}).then(data=>{item=data.item;if(!item){body.replaceChildren();$('#article-title').textContent=label('Content unavailable','內容無法取得');$('#article-summary').textContent='';status.textContent=label('This content is unavailable or access is restricted.','此內容無法取得或未開放存取。');share.hidden=true;return;}render();cms.publicRows(reader.dataset.reader).then(rows=>{const related=rows.filter(r=>r.slug!==slug&&(r.tags||[]).some(tag=>(item.tags||[]).includes(tag))).slice(0,3);const target=$('#related-articles');target.replaceChildren();if(related.length)target.append(blocks.el('h2',label('Related reading','相關閱讀')));related.forEach(r=>{const a=blocks.el('a',cms.text(r.title));a.href=cms.localUrl((reader.dataset.reader==='idea'?'/ideas/view/':'/journal/article/')+'?slug='+r.slug);target.append(a);});}).catch(()=>{});}).catch(()=>{status.textContent=label('Could not load this content. Please retry.','無法載入此內容，請重試。');});}
  }

  const form=$('#contact-form[data-live-contact]');
  if(form){
    const button=form.querySelector('[type=submit]'),status=$('#form-status');let pending=false,id=crypto.randomUUID();const started=Date.now();
    button.disabled=!cms.configured;
    form.addEventListener('submit',async event=>{event.preventDefault();if(pending||!cms.configured||!form.reportValidity())return;pending=true;button.disabled=true;status.textContent=label('Sending…','送出中…');const data=Object.fromEntries(new FormData(form));data.consent=form.elements.consent.checked;data.idempotency_key=id;data.started_at=started;
      try{const result=await cms.invoke('contact',data);if(!result?.saved)throw new Error('未完成收件。');status.textContent=result.notification==='sent'?label('Your message was received and a notification was sent.','訊息已收件，管理員通知已寄出。'):label('Your message was received. Email notification is currently unavailable.','訊息已存入私人收件匣；郵件通知目前未完成。');form.reset();id=crypto.randomUUID();}catch{status.textContent=label('Message was not confirmed. Please retry; the same request will not create duplicate messages.','尚未確認收件，請重試；相同請求不會建立重複來信。');}finally{pending=false;button.disabled=false;status.focus();}
    });
  }
  if(cms.configured)cms.rows('site_settings','id=eq.appearance&select=value').then(rows=>{const color=rows[0]?.value?.brand;if(/^#[0-9a-f]{6}$/i.test(color||''))document.documentElement.style.setProperty('--brand',color);}).catch(()=>{});
  // Optional aggregate counts, no visitor IDs or query strings.
  if(cms.configured&&!document.body.classList.contains('page-admin'))cms.rows('site_settings','id=eq.analytics&select=value').then(rows=>{if(rows[0]?.value?.enabled)cms.invoke('analytics',{path:location.pathname}).catch(()=>{});}).catch(()=>{});
})();
