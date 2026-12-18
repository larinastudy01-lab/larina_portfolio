/* Execute transpiled Edge handlers with isolated HTTP fixtures; never deliver email. */
const ts=require('../tmp/v2-vendor/node_modules/typescript'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const dir=fs.mkdtempSync(path.resolve('tmp/edge-contracts-'));const results=[];
const settings={SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'backend-fixture-only',RATE_LIMIT_SECRET:'fixture-rate-secret-at-least-thirty-two-characters',ALLOWED_ORIGINS:'http://127.0.0.1:5070',RESEND_API_KEY:'provider-fixture-only',MAIL_FROM:'Portfolio <sender@example.invalid>',NOTIFICATION_TO:'notification@example.invalid'};
const handlers={};let current,mailRequests=[],messages=[],logs=[],rateAllowed=true,providerOK=true;
global.Deno={env:{get:k=>settings[k]},serve:handler=>handlers[current]=handler};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
global.fetch=async(url,options={})=>{url=new URL(url);const body=options.body?JSON.parse(options.body):{},headers=new Headers(options.headers),method=options.method||'GET';
 if(url.hostname==='api.resend.com'){mailRequests.push(body);return response(providerOK?{id:'fixture-provider-id'}:{error:'fixture failure'},providerOK?200:500);}
 if(url.hostname==='api.github.com')return new Response(null,{status:204});
 if(url.hostname!=='fixture.supabase.co')throw new Error('Unexpected external request blocked');
 const p=url.pathname;
 if(p==='/auth/v1/user')return headers.get('Authorization')==='Bearer fixture-admin'?response({id:'11111111-1111-4111-8111-111111111111'}):response({},401);
 if(p==='/rest/v1/rpc/is_admin')return response(headers.get('Authorization')==='Bearer fixture-admin');
 if(p==='/rest/v1/rpc/consume_rate')return response(rateAllowed);
 if(p==='/rest/v1/contact_messages'){
   const id=url.searchParams.get('id')?.slice(3),key=url.searchParams.get('idempotency_key')?.slice(3);const matches=messages.filter(m=>(!id||m.id===id)&&(!key||m.idempotency_key===key));
   if(method==='POST'){const row={...body,id:crypto.randomUUID(),notification_status:'pending'};messages.push(row);return response([row]);}
   if(method==='PATCH'){matches.forEach(m=>Object.assign(m,body));return response(null);}return response(matches);
 }
 if(p==='/rest/v1/email_logs'){if(method==='POST'){const existing=logs.find(r=>r.request_key===body.request_key);if(existing)Object.assign(existing,body);else logs.push(body);return response(null);}return response(logs.filter(r=>!url.searchParams.get('request_key')||r.request_key===url.searchParams.get('request_key').slice(3)));}
 if(p==='/rest/v1/rpc/record_page_view')return response(null);
 if(p==='/rest/v1/rpc/read_content')return response(body.p_slug==='private'?null:{id:'44444444-4444-4444-8444-444444444444',kind:body.p_kind,slug:body.p_slug,locked:true,title:{en:'fixture'}});
 if(p==='/rest/v1/rpc/unlock_content')return response(null);
 return response([]);
};
function request(name,body={},auth=false,origin='http://127.0.0.1:5070',method='POST'){
 const headers={'Content-Type':'application/json',Origin:origin};if(auth)headers.Authorization='Bearer fixture-admin';return handlers[name](new Request('https://fixture.supabase.co/functions/v1/'+name,{method,headers,body:method==='POST'?JSON.stringify(body):undefined}));
}
async function check(name,fn){await fn();results.push({name,status:'PASS'});console.log('PASS',name);}
(async()=>{
 for(const name of ['_shared/service','contact/index','article-access/index','mail-reply/index','publish-site/index','analytics/index']){
  const target=path.join(dir,name+'.mjs');fs.mkdirSync(path.dirname(target),{recursive:true});let text=ts.transpileModule(fs.readFileSync('supabase/functions/'+name+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;text=text.replace(/service\.ts/g,'service.mjs');fs.writeFileSync(target,text);
 }
 for(current of ['contact','article-access','mail-reply','publish-site','analytics'])await import(pathToFileURL(path.join(dir,current,'index.mjs')).href);
 await check('CORS rejects other origins before touching the backend',async()=>assert.equal((await request('contact',{},false,'https://unrelated.example')).status,403));
 await check('Only POST and OPTIONS are accepted',async()=>assert.equal((await request('contact',{},false,undefined,'GET')).status,405));
 const valid=()=>({name:'Fixture sender',email:'sender@example.invalid',organization:'QA only',purpose:'research',subject:'Fixture subject',message:'Isolated fixture message; no real email',consent:true,idempotency_key:crypto.randomUUID(),started_at:Date.now()-2500,website:''});
 await check('Invalid email, whitespace, missing consent, honeypot and excessive length are rejected',async()=>{for(const patch of [{email:'invalid'},{name:' '},{consent:false},{website:'robot'},{message:'x'.repeat(5001)},{subject:'header\ninjection'},{started_at:Date.now()}])assert.equal((await request('contact',{...valid(),...patch})).status,400);});
 await check('Server rate-limit rejection returns 429',async()=>{rateAllowed=false;assert.equal((await request('contact',valid())).status,429);rateAllowed=true;});
 let message;
 await check('Contact distinguishes saved message and provider acceptance; recipient is server-owned',async()=>{const p=valid();p.to='ignored@example.invalid';const r=await request('contact',p);assert.equal(r.status,200);const data=await r.json();assert.equal(data.saved,true);assert.equal(data.notification,'sent');message=messages.at(-1);assert.deepEqual(mailRequests.at(-1).to,['notification@example.invalid']);assert.equal(mailRequests.at(-1).cc,undefined);assert.equal(mailRequests.at(-1).bcc,undefined);const count=mailRequests.length;await request('contact',p);assert.equal(mailRequests.length,count);});
 await check('Unconfigured mail and multi-recipient settings never report sent',async()=>{settings.NOTIFICATION_TO='one@example.invalid,two@example.invalid';const count=mailRequests.length;const data=await (await request('contact',valid())).json();assert.equal(data.saved,true);assert.equal(data.notification,'unconfigured');assert.equal(mailRequests.length,count);settings.NOTIFICATION_TO='notification@example.invalid';});
 await check('Unauthenticated inbox reply and rebuild are rejected',async()=>{assert.equal((await request('mail-reply',{})).status,401);assert.equal((await request('publish-site',{})).status,401);});
 await check('Reply target comes from inbox row; arbitrary recipient is ignored',async()=>{const r=await request('mail-reply',{message_id:message.id,request_key:crypto.randomUUID(),subject:'Reply fixture',body:'Fixture reply only',to:'ignored@example.invalid'},true);assert.equal((await r.json()).sent,true);assert.deepEqual(mailRequests.at(-1).to,['sender@example.invalid']);});
 await check('Failed provider does not mark a reply as sent',async()=>{providerOK=false;const data=await (await request('mail-reply',{message_id:message.id,request_key:crypto.randomUUID(),subject:'Failed fixture',body:'Fixture reply only'},true)).json();assert.equal(data.sent,false);assert.equal(data.status,'failed');providerOK=true;});
 await check('Password failure does not return a protected body',async()=>{const r=await request('article-access',{kind:'article',slug:'locked',password:'wrong'});assert.equal(r.status,403);assert.doesNotMatch(await r.text(),/body|hash|fixture-rate-secret/);});
 await check('Rebuild is explicitly queued, never reported deployed',async()=>{assert.equal((await request('publish-site',{},true)).status,503);settings.GITHUB_TOKEN='fixture-github-only';settings.GITHUB_REPOSITORY='larinastudy01-lab/larina_portfolio';const data=await (await request('publish-site',{},true)).json();assert.equal(data.queued,true);assert.equal(data.completed,false);});
 await check('Analytics rejects admin and query-string tracking',async()=>{for(const path of ['/larina_portfolio/admin/','/home/?email=private'])assert.equal((await request('analytics',{path})).status,400);});
 fs.writeFileSync('reports/v2-edge-contracts.json',JSON.stringify({mode:'Executed real handlers with isolated HTTP fixtures; no network delivery',cloudVerified:false,mailDelivered:false,results},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
