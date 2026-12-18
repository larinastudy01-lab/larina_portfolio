import {serve,requireAdmin,env,HTTPError,rate} from '../_shared/service.ts';
serve(async req=>{
  await requireAdmin(req);await rate(req,'publish-site',5,3600);
  const repository=env('GITHUB_REPOSITORY');
  if(!env('GITHUB_TOKEN')||!/^larinastudy01-lab\/larina_portfolio$/.test(repository))throw new HTTPError(503);
  const response=await fetch('https://api.github.com/repos/'+repository+'/actions/workflows/pages.yml/dispatches',{
    method:'POST',headers:{Authorization:'Bearer '+env('GITHUB_TOKEN'),Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},
    body:JSON.stringify({ref:'main'}),signal:AbortSignal.timeout(15000)
  });
  if(response.status!==204)throw new HTTPError(502);
  return {queued:true,completed:false,url:'https://github.com/'+repository+'/actions/workflows/pages.yml'};
});
