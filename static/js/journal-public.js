/* Published metadata is paged; full text is requested only when opening a reader. */
(() => {
  'use strict';
  const cms=PortfolioCMS, B=PortfolioBlocks, $=s=>document.querySelector(s), el=B.el;
  const categories=['科技與智慧','醫療與人','認知與學習','設計與互動','地方與社會','藝術與日常'];
  let category='全部', page=0, rows=[], count=0, generation=0, current=null;
  let taxonomyAt=0;
  const root=()=>cms.localUrl(''), path=p=>root()+p;
  function safeHTML(html){
    const fragment=DOMPurify.sanitize(String(html||''),{RETURN_DOM_FRAGMENT:true,ADD_TAGS:['iframe'],ADD_ATTR:['data-media-id','allowfullscreen'],FORBID_TAGS:['style','form','input','button','object','embed','svg','math'],FORBID_ATTR:['style','srcset']});
    fragment.querySelectorAll('[href],[src]').forEach(n=>{for(const a of ['href','src']){const v=n.getAttribute(a);if(v&&!/^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(v))n.removeAttribute(a);}});
    fragment.querySelectorAll('iframe').forEach(n=>{if(!/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/.test(n.getAttribute('src')||'')){n.remove();return;}n.title='YouTube 影片';n.sandbox='allow-scripts allow-same-origin allow-presentation';n.referrerPolicy='strict-origin-when-cross-origin';n.allowFullscreen=true;});
    fragment.querySelectorAll('a').forEach(n=>{n.rel='noopener noreferrer';});
    return fragment;
  }
  function htmlString(fragment){const box=el('div');box.append(fragment);return box.innerHTML;}
  function bodyHTML(r){
    if(typeof r.data?.journal_html==='string')return r.data.journal_html;
    const box=el('div');B.render(r.body?.zh||r.body?.en||[],box);return box.innerHTML;
  }
  async function mediaURL(id,auth=false){
    if(!/^[0-9a-f-]{36}$/i.test(id||''))return '';
    const assets=await cms.rows('journal_media','id=eq.'+id+'&select=path',auth);if(!assets[0])return '';
    const result=await cms.request('/storage/v1/object/sign/journal-media/'+assets[0].path,{method:'POST',body:JSON.stringify({expiresIn:300})},auth);
    return result.signedURL?cms.config.url+'/storage/v1'+result.signedURL:'';
  }
  async function hydrate(container,auth=false){
    await Promise.all([...container.querySelectorAll('img[data-media-id]')].map(async img=>{try{const url=await mediaURL(img.dataset.mediaId,auth);if(url)img.src=url;else img.alt+='（圖片無法存取）';}catch{img.alt+='（圖片暫時無法載入）';}}));
  }
  const text=r=>cms.text(r), title=r=>text(r.title), minutes=r=>r.data?.reading_time||Math.max(1,Math.ceil((bodyHTML(r).replace(/<[^>]+>/g,'').length)/450));
  const share=slug=>new URL(path('home/')+'#journal/'+encodeURIComponent(slug),location.origin).href;
  const date=value=>value?new Date(value).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'}):'';
  function categoryButtons(names){
    const values=['全部',...new Set([...categories,...names])];if(!values.includes(category))category='全部';
    $('#journalFilters').replaceChildren(...values.map(name=>{const b=el('button',name);b.type='button';b.dataset.tag=name;b.setAttribute('aria-pressed',String(name===category));b.onclick=()=>{category=name;$('#journalFilters').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));refresh();};return b;}));
  }
  async function publicTaxonomy(){
    if(!cms.configured||Date.now()-taxonomyAt<30000)return;
    const values=await cms.rows('taxonomy','select=kind,name&order=sort_order.asc,name.asc');
    categoryButtons(values.filter(t=>t.kind==='category').map(t=>t.name));
    const select=$('#journalDetail'),old=select.value;select.replaceChildren(new Option('所有細部標籤',''));
    values.filter(t=>t.kind==='tag').forEach(t=>select.add(new Option(t.name,t.name)));if([...select.options].some(o=>o.value===old))select.value=old;
    taxonomyAt=Date.now();
  }
  function card(r){
    const a=el('a');a.className='entry';a.href='#journal/'+encodeURIComponent(r.slug);
    const cover=el('div');cover.className='journal-cover';cover.textContent='✧';
    if(r.cover_url||r.data?.cover_media_id){const img=el('img');img.alt=title(r)+' 封面';img.loading='lazy';if(r.data?.cover_media_id){img.dataset.mediaId=r.data.cover_media_id;}else if(B.safeURL(r.cover_url))img.src=B.safeURL(r.cover_url);img.onerror=()=>img.remove();cover.append(img);}
    const info=el('div');info.append(el('time',date(r.published_at)),el('h3',title(r)));if(r.data?.subtitle)info.append(el('small',r.data.subtitle));info.append(el('p',text(r.summary)),el('small',(r.category||'Little Journal')+' · '+(r.data?.reading_time||1)+' 分鐘閱讀'));
    a.append(cover,info,el('span','閱讀 ↗'));return a;
  }
  async function refresh(reset=true){
    if(reset)page=0;const ticket=++generation,list=$('#journal .entries');
    const q=$('#journalSearch').value.trim().toLocaleLowerCase();let tag=$('#journalDetail').value;
    $('#journalResult').textContent='正在讀取文章…';
    try{
      await publicTaxonomy();if(ticket!==generation)return;tag=$('#journalDetail').value;
      let batch;
      if(cms.configured){
        const result=await cms.rpc('journal_list',{p_category:category==='全部'?'':category,p_tag:tag,p_query:q,p_offset:page*12});
        batch=result.items;count=result.total;
      }else{
        const response=await fetch(path('journal-data/index.json'));if(!response.ok)throw Error('無法載入公開文章。');
        const all=await response.json();
        const matched=all.filter(r=>(category==='全部'||r.category===category)&&(!tag||r.tags?.includes(tag))&&(!q||[title(r),text(r.summary),...(r.tags||[])].join(' ').toLocaleLowerCase().includes(q)));
        count=matched.length;batch=matched.slice(page*12,page*12+13);
        const select=$('#journalDetail');if(select.options.length===1){[...new Set(all.flatMap(r=>r.tags||[]))].sort().forEach(t=>select.add(new Option(t,t)));}
      }
      if(ticket!==generation)return;
      const hasMore=batch.length>12;rows=reset?batch.slice(0,12):[...rows,...batch.slice(0,12)];
      list.replaceChildren(...rows.map(card));if(!rows.length)list.append(el('p','暫無符合條件的公開文章。'));
      $('#journalResult').textContent=count+' 篇文章'+(rows.length<count?' · 已載入 '+rows.length:'');
      $('#journalMore').hidden=!hasMore;
      hydrate(list);
    }catch(e){if(ticket!==generation)return;list.replaceChildren(el('p',e.message));$('#journalResult').textContent='文章未能載入，請稍後重試。';$('#journalMore').hidden=true;}
  }
  async function article(slug){
    const ticket=++generation, target=$('#articleReader');target.replaceChildren(el('p','正在讀取文章…'));current=null;
    try{
      if(!/^[a-z0-9-]{1,100}$/.test(slug))throw Error('文章網址無效。');
      let r;
      if(cms.configured){r=(await cms.rows('content_items',new URLSearchParams({kind:'eq.article',slug:'eq.'+slug,status:'eq.published',visibility:'eq.public',published_at:'lte.'+new Date().toISOString(),limit:1}).toString()))[0];}
      else {const response=await fetch(path('journal-data/'+slug+'.json'));if(response.ok)r=await response.json();}
      if(ticket!==generation)return;
      if(!r||!cms.due(r))throw Error('這篇文章未公開，或已經下架。');
      current=r;renderReader(r,target);await hydrate(target);
      document.title=title(r)+' · Little Journal';
      // Related metadata never includes other articles' complete bodies.
      let others;
      if(cms.configured)others=await cms.rows('content_items','kind=eq.article&status=eq.published&visibility=eq.public&published_at=lte.'+encodeURIComponent(new Date().toISOString())+'&select=slug,title,category,published_at&order=published_at.desc,slug.asc');
      else others=await (await fetch(path('journal-data/index.json'))).json();
      if(ticket!==generation)return;
      const related=target.querySelector('.journal-related');
      const at=others.findIndex(x=>x.slug===slug);for(const [label,row] of [['上一篇',others[at-1]],['下一篇',others[at+1]]])if(row){const a=el('a',label+'：'+title(row));a.href='#journal/'+row.slug;related.append(a);}
      others.filter(x=>x.slug!==slug&&x.category===r.category).slice(0,3).forEach(x=>{const a=el('a','相關閱讀：'+title(x));a.href='#journal/'+x.slug;related.append(a);});
    }catch(e){if(ticket===generation){target.replaceChildren(el('h1','文章無法讀取'),el('p',e.message));const back=el('a','返回 Little Journal');back.href='#journal';target.append(back);}}
  }
  function renderReader(r,target,preview=false){
    const back=el('a',preview?'關閉預覽':'← 返回 Little Journal');back.href='#journal';back.className='small-action';if(preview)back.addEventListener('click',e=>{e.preventDefault();target.closest('dialog').close();});
    const header=el('header');header.className='journal-reader-head';header.append(back,el('p','LITTLE JOURNAL'),el('h1',title(r)));if(r.data?.subtitle)header.append(el('p',r.data.subtitle));
    header.append(el('p',(r.author_name||'Larina')+' · '+date(r.published_at)+' · '+minutes(r)+' 分鐘閱讀'));
    if(r.updated_at&&date(r.updated_at)!==date(r.published_at))header.append(el('small','最後更新 '+date(r.updated_at)));
    header.append(el('p',[r.category,...(r.tags||[]).slice(0,3)].filter(Boolean).join(' · ')));
    const cover=r.data?.cover_media_id||r.cover_url;if(cover){const img=el('img');img.className='reader-cover';img.alt=title(r)+' 封面';if(r.data?.cover_media_id)img.dataset.mediaId=r.data.cover_media_id;else img.src=B.safeURL(r.cover_url);header.append(img);}
    const copy=el('button','複製文章連結');copy.type='button';copy.className='small-action';copy.hidden=preview;copy.onclick=async()=>{try{await navigator.clipboard.writeText(share(r.slug));copy.textContent='已複製連結';}catch{copy.textContent='請複製瀏覽器網址';}};header.append(copy);
    const content=el('article');content.className='journal-prose';content.append(safeHTML(bodyHTML(r)));
    const toc=el('nav');toc.className='journal-toc';toc.setAttribute('aria-label','文章目錄');const headings=content.querySelectorAll('h1,h2,h3');headings.forEach((h,i)=>{h.id='journal-section-'+i;const a=el('a',h.textContent);a.href='#'+h.id;a.onclick=e=>{e.preventDefault();h.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});};toc.append(a);});toc.hidden=headings.length<3;
    const references=el('section');references.className='journal-prose';if(r.data?.references){references.append(el('h2','參考資料'));const body=el('div');B.render(B.importMarkdown(r.data.references),body);references.append(body);}
    if(r.data?.external_links){references.append(el('h2','延伸連結'));for(const line of String(r.data.external_links).split('\n')){const href=B.safeURL(line.trim());if(href){const a=el('a',line);a.href=href;a.rel='noopener noreferrer';references.append(a,el('br'));}}}
    if(r.data?.observation&&Object.values(r.data.observation).some(Boolean)){references.append(el('h2','觀察筆記'));Object.entries(r.data.observation).filter(([,v])=>v).forEach(([k,v])=>references.append(el('p',k+'：'+v)));}
    const related=el('nav');related.className='journal-related';related.setAttribute('aria-label','其他文章');
    target.replaceChildren(header,toc,content,references,related);target.tabIndex=-1;if(!preview)target.focus({preventScroll:true});
  }
  const more=el('button','載入更多');more.type='button';more.id='journalMore';more.className='small-action';more.hidden=true;more.onclick=()=>{page++;refresh(false);};$('#journal .journal-layout').append(more);
  categoryButtons([]);
  let debounce;$('#journalSearch').addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(()=>refresh(),250);});$('#journalDetail').addEventListener('change',()=>refresh());
  const progress=el('progress');progress.id='readingProgress';progress.max=100;progress.value=0;progress.setAttribute('aria-label','閱讀進度');progress.hidden=true;document.body.append(progress);
  window.addEventListener('scroll',()=>{if(!progress.hidden){const h=document.documentElement.scrollHeight-innerHeight;progress.value=h>0?Math.min(100,scrollY/h*100):100;}},{passive:true});
  function route(){generation++;const hash=location.hash;progress.hidden=!hash.startsWith('#journal/');if(hash.startsWith('#journal/'))article(decodeURIComponent(hash.slice(9)));else if(hash==='#journal'){taxonomyAt=0;refresh();}}
  document.addEventListener('universe-route',route);
  document.querySelector('#studioOpen').onclick=()=>{const dialog=el('dialog');dialog.className='studio-entry-dialog';const a=el('a','管理者登入 Little Journal Studio');a.href='#studio';a.onclick=()=>dialog.close();const b=el('button','關閉');b.type='button';b.onclick=()=>dialog.close();dialog.append(a,b);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();};
  window.Journal={cms,B,$,el,categories,path,safeHTML,htmlString,bodyHTML,mediaURL,hydrate,renderReader,minutes,date,share,title};
  window.LarinaJournal={refresh};
  let searchTicket=0,searchTimer;
  async function searchNotes(){
    const ticket=++searchTicket,q=$('#siteSearch').value.trim();
    try{let notes;if(cms.configured)notes=(await cms.rpc('journal_list',{p_query:q,p_category:'',p_tag:'',p_offset:0})).items;
      else notes=(await(await fetch(path('journal-data/index.json'))).json()).filter(r=>[title(r),text(r.summary),...(r.tags||[])].join(' ').toLowerCase().includes(q.toLowerCase()));
      if(ticket!==searchTicket)return;for(let i=items.length-1;i>=0;i--)if(items[i].journal)items.splice(i,1);
      items.push(...notes.slice(0,12).map(r=>({label:title(r),detail:text(r.summary),path:'journal/article/'+r.slug+'/',journal:true})));
      if($('#searchDialog').open)search();
    }catch{/* The article page reports backend failures; project search stays usable. */}
  }
  $('#searchOpen').addEventListener('click',searchNotes);
  $('#siteSearch').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(searchNotes,250);});
  route();
})();
