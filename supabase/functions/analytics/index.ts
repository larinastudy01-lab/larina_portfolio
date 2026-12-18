import {serve,input,rate,rpc,HTTPError} from '../_shared/service.ts';
serve(async req=>{
  const p=await input(req);
  if(typeof p.path!=='string'||p.path.length>220||!/^(\/larina_portfolio)?\/(home|about|research|projects|works|publications|journey|journal|ideas|contact|garden|lab|cv)(\/[a-z0-9-]+)*\/$/.test(p.path))throw new HTTPError(400);
  // Reader query strings and private/unlisted slugs are never collected.
  if(p.path.includes('/journal/article/')||p.path.includes('/ideas/view/'))return {counted:false};
  await rate(req,'analytics',30,3600);
  await rpc('record_page_view',{p_path:p.path});return {accepted:true};
});
