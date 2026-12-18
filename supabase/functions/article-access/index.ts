import {serve,input,rate,rpc,db,HTTPError} from '../_shared/service.ts';
serve(async req=>{
  const p=await input(req);
  if(!['article','idea'].includes(p.kind)||typeof p.slug!=='string'||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)||p.slug.length>100)throw new HTTPError(400);
  await rate(req,'article-read',120,60);
  let item;
  if(p.password!==undefined){
    if(p.kind!=='article'||typeof p.password!=='string'||p.password.length>128)throw new HTTPError(400);
    await rate(req,'article-unlock',5,900,p.slug);
    item=await rpc('unlock_content',{p_slug:p.slug,p_password:p.password});
    if(!item)throw new HTTPError(403);
  }else item=await rpc('read_content',{p_kind:p.kind,p_slug:p.slug});
  if(item&&!item.locked){
    // Attachments live in a private bucket. Only this content's own approved
    // paths receive short-lived URLs after its access check has succeeded.
    const media=await db('/rest/v1/media_assets?content_id=eq.'+item.id+'&bucket=eq.portfolio-private&select=path');
    const paths=new Set(media.map((m:{path:string})=>m.path));
    for(const lang of ['zh','en'])for(const block of item.body?.[lang]||[]){
      if(['image','pdf','link'].includes(block.type)&&typeof block.url==='string'&&block.url.startsWith('private:')){
        const path=block.url.slice(8);
        if(!paths.has(path)||!path.startsWith(item.id+'/')){block.url='';continue;}
        const signed=await db('/storage/v1/object/sign/portfolio-private/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:JSON.stringify({expiresIn:600})});
        const signedPath=signed.signedURL||signed.signedUrl;
        block.url=signedPath?Deno.env.get('SUPABASE_URL')+'/storage/v1'+signedPath:'';
      }
    }
  }
  return {item};
});
