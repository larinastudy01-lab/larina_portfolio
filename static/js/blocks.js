/* No user HTML is accepted. Text/URLs become DOM nodes with restricted protocols. */
(() => {
  'use strict';
  function url(value) {try{if(!value||/[\u0000-\u0020]/.test(value)||String(value).startsWith('//'))return '';const root=document.querySelector('meta[name="site-root"]')?.content||'/';if(value.startsWith('/')&&root!=='/'&&!value.startsWith(root))value=root.replace(/\/$/,'')+value;const parsed=new URL(value,location.href);return ['https:','http:','mailto:'].includes(parsed.protocol)?parsed.href:'';}catch{return '';}}
  const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);return node;};
  function inline(parent,value) {
    const source=String(value||'');const pattern=/\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|\[([^\]]+)\]\(([^)]+)\)/g;
    let previous=0;
    for(const match of source.matchAll(pattern)){parent.append(document.createTextNode(source.slice(previous,match.index)));let node;
      if(match[1])node=el('strong',match[1]);else if(match[2])node=el('u',match[2]);else if(match[3])node=el('em',match[3]);else{node=el('a',match[4]);node.href=url(match[5])||'#';node.rel='noopener noreferrer';}
      parent.append(node);previous=match.index+match[0].length;
    }parent.append(document.createTextNode(source.slice(previous)));
  }
  function render(blocks,target,{toc=null}={}) {
    target.replaceChildren();toc?.replaceChildren();
    (Array.isArray(blocks)?blocks:[]).slice(0,1000).forEach((b,index)=>{
      if(!b||typeof b!=='object')return;let node;const value=String(b.text||'');
      switch(b.type){
        case 'heading':{const level=Math.max(1,Math.min(3,Number(b.level)||2));node=el('h'+level);inline(node,value);node.id='section-'+index;if(toc){const a=el('a',value);a.href='#'+node.id;toc.append(a);}break;}
        case 'bold':case 'italic':case 'underline':node=el('p');node.append(el({bold:'strong',italic:'em',underline:'u'}[b.type],value));break;
        case 'quote':node=el('blockquote');node.append(el('p',value));break;
        case 'list':case 'checklist':node=el('ul');if(b.type==='checklist')node.className='task-list';value.split('\n').forEach(line=>{const li=el('li');if(b.type==='checklist'){const check=el('input');check.type='checkbox';check.checked=/^\[x\]/i.test(line);check.disabled=true;li.append(check);line=line.replace(/^\[[ x]\]\s*/i,'');}inline(li,line);node.append(li);});break;
        case 'code':{node=el('pre');node.tabIndex=0;const code=el('code',value);if(window.hljs && /^[a-z0-9-]+$/.test(b.language||'') && hljs.getLanguage(b.language)){code.className='language-'+b.language;node.append(code);hljs.highlightElement(code);}else node.append(code);const copy=el('button',document.documentElement.lang==='en'?'Copy code':'複製程式碼');copy.type='button';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(value);copy.textContent=document.documentElement.lang==='en'?'Copied':'已複製';}catch{copy.textContent=document.documentElement.lang==='en'?'Select code to copy':'請選取程式碼複製';}});node.append(copy);break;}
        case 'math':node=el('div');node.className='math-block';if(window.katex){try{katex.render(value,node,{displayMode:true,throwOnError:false,trust:false,strict:'warn',maxExpand:1000});}catch{node.textContent=value;}}else node.append(el('code',value));break;
        case 'table':{node=el('div');node.className='table-scroll';const table=el('table');table.append(el('caption',b.caption||''));const rows=value.split('\n').slice(0,200);rows.forEach((line,i)=>{const tr=el('tr');line.split('|').slice(0,30).forEach(cell=>tr.append(el(i===0?'th':'td',cell)));table.append(tr);});node.append(table);break;}
        case 'image':{const src=url(b.url);if(!src)return;node=el('figure');const a=el('a');a.href=src;const img=el('img');img.src=src;img.alt=value;img.loading='lazy';a.append(img);node.append(a,el('figcaption',b.caption||''));a.addEventListener('click',event=>{event.preventDefault();const dialog=el('dialog');dialog.className='image-lightbox';const close=el('button',document.documentElement.lang==='en'?'Close':'關閉');close.type='button';const full=img.cloneNode();full.loading='eager';dialog.append(close,full);document.body.append(dialog);close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{dialog.remove();a.focus();});dialog.showModal();close.focus();});break;}
        case 'youtube':if(!/^[\w-]{11}$/.test(value))return;node=el('div');{const button=el('button',document.documentElement.lang==='en'?'Load YouTube video':'載入 YouTube 影片');button.type='button';button.addEventListener('click',()=>{const frame=el('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+value;frame.title=b.caption||'YouTube video';frame.loading='lazy';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.sandbox='allow-scripts allow-same-origin allow-presentation';node.replaceChildren(frame);});node.append(button);}break;
        case 'link':case 'pdf':{const href=url(b.url);if(!href)return;node=el('p');const a=el('a',value||href);a.href=href;a.rel='noopener noreferrer';node.append(a);break;}
        case 'divider':node=el('hr');break;
        default:node=el('p');inline(node,value);
      }
      target.append(node);
    });
  }
  function importMarkdown(source) {
    const blocks=[];const lines=source.replace(/\r\n/g,'\n').split('\n');let paragraph=[];
    const flush=()=>{if(paragraph.length){blocks.push({type:'paragraph',text:paragraph.join('\n')});paragraph=[];}};
    for(let i=0;i<lines.length;i++){const line=lines[i];let match;
      if(line.startsWith('```')){flush();const language=line.slice(3);let code=[];while(++i<lines.length&&!lines[i].startsWith('```'))code.push(lines[i]);blocks.push({type:'code',language,text:code.join('\n')});}
      else if(line==='$$'){flush();let formula=[];while(++i<lines.length&&lines[i]!=='$$')formula.push(lines[i]);blocks.push({type:'math',text:formula.join('\n')});}
      else if((match=line.match(/^(#{1,3})\s+(.*)$/))){flush();blocks.push({type:'heading',level:match[1].length,text:match[2]});}
      else if((match=line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/))){flush();blocks.push({type:'image',text:match[1],url:url(match[2])});}
      else if(line==='---'){flush();blocks.push({type:'divider',text:''});}
      else if(line.startsWith('> ')){flush();blocks.push({type:'quote',text:line.slice(2)});}
      else if(/^[-*] /.test(line)){flush();const task=/^[-*] \[[ x]\]/i.test(line);const type=task?'checklist':'list';const value=line.slice(2);if(blocks.at(-1)?.type===type)blocks.at(-1).text+='\n'+value;else blocks.push({type,text:value});}
      else if(line.includes('|')&&lines[i+1]?.match(/^\s*\|?\s*:?-{3}/)){flush();const table=[line];i++;while(lines[i+1]?.includes('|'))table.push(lines[++i]);blocks.push({type:'table',text:table.join('\n')});}
      else if(!line.trim())flush();else paragraph.push(line);
    }flush();return blocks;
  }
  function exportMarkdown(blocks){return blocks.map(b=>{const t=b.text||'';switch(b.type){case'heading':return '#'.repeat(b.level||2)+' '+t;case'code':return '```'+(b.language||'')+'\n'+t+'\n```';case'math':return '$$\n'+t+'\n$$';case'quote':return '> '+t;case'list':case'checklist':return t.split('\n').map(x=>'- '+x).join('\n');case'image':return '!['+t+']('+b.url+')';case'link':case'pdf':return '['+t+']('+b.url+')';case'divider':return '---';case'bold':return '**'+t+'**';case'italic':return '*'+t+'*';case'underline':return '__'+t+'__';case'table':{const lines=t.split('\n');return [lines[0],lines[0].split('|').map(()=>'---').join('|'),...lines.slice(1)].join('\n');}default:return t;}}).join('\n\n');}
  window.PortfolioBlocks={render,importMarkdown,exportMarkdown,safeURL:url,el};
})();
