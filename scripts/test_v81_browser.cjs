/* UI/network contract tests only. Fixture responses never enter the product. */
const {chromium}=require('../tmp/browser-tools/node_modules/playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.V81_BASE_URL||'http://127.0.0.1:5073/larina_portfolio';
const config={url:'https://v81-fixture.supabase.co',key:'sb_publishable_fixture',configured:true};
const report={checks:[],normalPageErrors:[],cloud:'BLOCKED: user has not created a Supabase project; all configured scenarios use isolated HTTP fixtures'};
fs.mkdirSync('reports/v8.1',{recursive:true});
let browser;
async function check(name,fn){await fn();report.checks.push({name,status:'PASS'});console.log('PASS',name);}
const open=async p=>{await p.locator('#studioOpen').click();await p.locator('#studioLoginDialog[open]').waitFor();return p.locator('#studioLoginDialog');};
const submit=async d=>{await d.getByLabel('電子郵件',{exact:true}).fill('qa@example.invalid');await d.getByLabel('密碼',{exact:true}).fill('fixture-password');await d.locator('button[type=submit]').click();};
(async()=>{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext(),p=await context.newPage();p.on('pageerror',e=>report.normalPageErrors.push(e.message));
 await p.goto(base+'/home/#journal');
 await check('Footer shows actual fields and missing configuration; login remains disabled',async()=>{const d=await open(p);assert.equal(await d.locator('input[type=email]').count(),1);assert.equal(await d.locator('input[name=password]').count(),1);assert.ok(await d.locator('button[type=submit]').isDisabled());assert.match(await d.innerText(),/Project URL|Publishable Key/);assert.ok(await d.getByRole('button',{name:'忘記密碼',exact:true}).isDisabled());});
 await check('Password visibility, Escape, focus return and sensitive-field clearing',async()=>{const d=p.locator('#studioLoginDialog');await d.getByLabel('密碼',{exact:true}).fill('local-only');await d.getByRole('button',{name:'顯示密碼',exact:true}).click();assert.equal(await d.locator('input[name=password]').getAttribute('type'),'text');await p.keyboard.press('Escape');await p.waitForFunction(()=>document.querySelector('#studioLoginDialog input[name=password]').value==='');assert.ok(await p.locator('#studioOpen').evaluate(e=>e===document.activeElement));assert.equal(await d.locator('input[name=password]').inputValue(),'');});
 for(const width of [375,390,768,1024,1440,1920])await check(width+'px login dialog fits and remains operable',async()=>{await p.setViewportSize({width,height:960});const d=await open(p);assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if([390,1440].includes(width))await p.screenshot({path:'reports/v8.1/login-'+width+'.png'});await d.getByRole('button',{name:'關閉登入視窗',exact:true}).click();});
 await context.close();
 const broken=await browser.newContext();await broken.route('**/journal-studio.js',r=>r.abort());const bp=await broken.newPage();
 await check('Blocked workspace script still leaves a visible recovery dialog',async()=>{await bp.goto(base+'/home/');const d=await open(bp);assert.match(await d.innerText(),/登入元件尚未載入/);assert.equal(await d.locator('input').count(),2);assert.ok(await d.getByRole('button',{name:'登入',exact:true}).isDisabled());});await broken.close();
 const malformed=await browser.newContext();await malformed.route('**/home/',async r=>{const original=await r.fetch();await r.fulfill({response:original,body:(await original.text()).replace(/(<script id="cms-config"[^>]*>)[\s\S]*?(<\/script>)/,'$1null$2')});});const mp=await malformed.newPage();
 await check('Malformed config reports its cause instead of crashing login',async()=>{await mp.goto(base+'/home/');const d=await open(mp);assert.match(await d.innerText(),/JSON 物件/);assert.ok(await d.locator('button[type=submit]').isDisabled());});await malformed.close();
 const ctx=await browser.newContext();let mode='wrong',refreshes=0,fallbackReads=0,headers=[],recoveries=0;
 await ctx.route(base+'/journal-data/**',async r=>{fallbackReads++;await r.abort();});
 await ctx.route('**/home/',async r=>{const original=await r.fetch();await r.fulfill({response:original,body:(await original.text()).replace(/(<script id="cms-config"[^>]*>)[\s\S]*?(<\/script>)/,'$1'+JSON.stringify(config)+'$2')});});
 await ctx.route(config.url+'/**',async r=>{
  const url=new URL(r.request().url()),method=r.request().method();headers.push({path:url.pathname,authorization:r.request().headers().authorization});
  if(method==='OPTIONS'){await r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}});return;}
  let data=[],status=200;
  if(mode==='offline'){await r.abort();return;}
  if(url.pathname==='/auth/v1/token'){
   if(url.searchParams.get('grant_type')==='refresh_token'){refreshes++;data={access_token:'refreshed-fixture',refresh_token:'new-fixture-refresh',expires_in:3600};}
   else if(mode==='wrong'){status=400;data={error_code:'invalid_credentials'};}
   else data={access_token:'fixture-session',refresh_token:'fixture-refresh',expires_in:3600,user:{factors:[]}};
  }else if(url.pathname==='/auth/v1/user')data={id:'11111111-1111-4111-8111-111111111111'};
  else if(url.pathname==='/rest/v1/rpc/is_admin')data=mode!=='denied';
  else if(url.pathname==='/auth/v1/recover'){recoveries++;if(mode==='recover-fail'){status=503;data={};}else data={};}
  else if(url.pathname==='/auth/v1/verify')data={access_token:'recovery-fixture',refresh_token:'never-persist',expires_in:3600};
  else if(url.pathname==='/rest/v1/rpc/journal_list'){if(mode==='list-fail'){status=503;data={};}else data={items:[],total:0};}
  await r.fulfill({status,json:data,headers:{'Access-Control-Allow-Origin':'*'}});
 });
 const page=await ctx.newPage();page.on('pageerror',e=>report.normalPageErrors.push(e.message));await page.goto(base+'/home/');
 await check('Wrong password displays a retryable error within the actual dialog (HTTP fixture)',async()=>{const d=await open(page);await submit(d);await d.getByRole('status').filter({hasText:'不正確'}).waitFor();assert.equal(await page.locator('.js-layout').count(),0);assert.ok(await d.locator('button[type=submit]').isEnabled());});
 await check('Non-admin account is denied and its session cleared (HTTP fixture)',async()=>{mode='denied';const d=page.locator('#studioLoginDialog');await submit(d);await d.getByRole('status').filter({hasText:'沒有'}).waitFor();assert.equal(await page.evaluate(()=>PortfolioCMS.hasSession()),false);assert.equal(await page.locator('.js-layout').count(),0);});
 await check('Network failure preserves the login form for retry (HTTP fixture)',async()=>{mode='offline';const d=page.locator('#studioLoginDialog');await submit(d);await d.getByRole('status').filter({hasText:'連線失敗'}).waitFor();assert.ok(await d.locator('button[type=submit]').isEnabled());});
 await check('Password recovery errors and accepted request stay in recovery dialog (HTTP fixture)',async()=>{mode='recover-fail';await page.locator('#studioLoginDialog').getByRole('button',{name:'忘記密碼',exact:true}).click();const d=page.locator('.js-preview[open]');await d.getByRole('button',{name:'寄送重設信',exact:true}).click();await d.getByRole('status').filter({hasText:'操作未完成'}).waitFor();mode='good';await d.getByRole('button',{name:'寄送重設信',exact:true}).click();await d.getByRole('status').filter({hasText:'不代表郵件已送達'}).waitFor();assert.equal(recoveries,2);await d.getByLabel('郵件中的驗證碼').fill('123456');await d.getByLabel('新密碼（至少 12 字元）').fill('new-fixture-password');await d.getByRole('button',{name:'確認更新密碼',exact:true}).click();await d.getByRole('status').filter({hasText:'密碼已更新'}).waitFor();assert.equal(await page.evaluate(()=>PortfolioCMS.hasSession()),false);await d.getByRole('button',{name:'關閉',exact:true}).click();});
 await check('Authorized login validates server role then opens real workspace flow (HTTP fixture)',async()=>{mode='good';await submit(page.locator('#studioLoginDialog'));await page.locator('.js-stats').waitFor();assert.equal(await page.locator('#studioLoginDialog').isVisible(),false);assert.match(await page.locator('.js-stats').innerText(),/0/);});
 await check('Reload restores project-scoped session using Auth and role checks (HTTP fixture)',async()=>{const before=headers.filter(h=>h.path==='/rest/v1/rpc/is_admin').length;await page.reload();await page.locator('.js-stats').waitFor();assert.ok(headers.filter(h=>h.path==='/rest/v1/rpc/is_admin').length>before);assert.ok(await page.evaluate(()=>sessionStorage.getItem('larina-studio-session-v3:https://v81-fixture.supabase.co')));});
 await check('Expired token uses one shared refresh for concurrent requests (HTTP fixture)',async()=>{await page.evaluate(()=>{const key='larina-studio-session-v3:https://v81-fixture.supabase.co',s=JSON.parse(sessionStorage.getItem(key));s.expires_at=0;sessionStorage.setItem(key,JSON.stringify(s));});await page.goto(base+'/home/#journal');await page.reload({waitUntil:'domcontentloaded'});const before=refreshes;await page.evaluate(()=>Promise.all([PortfolioCMS.rows('taxonomy','',true),PortfolioCMS.rows('content_items','',true)]));assert.equal(refreshes-before,1);assert.ok(headers.some(h=>h.authorization==='Bearer refreshed-fixture'));});
 await check('Configured database failure never fetches offline articles; explicit retry works (HTTP fixture)',async()=>{mode='list-fail';await page.evaluate(()=>LarinaJournal.refresh());await page.getByRole('button',{name:'重新載入文章',exact:true}).waitFor();assert.equal(await page.locator('#journal .entry').count(),0);assert.equal(fallbackReads,0);mode='good';await page.getByRole('button',{name:'重新載入文章',exact:true}).click();await page.locator('#journalResult').filter({hasText:'0 篇文章'}).waitFor();assert.match(await page.locator('#journal .entries').innerText(),/暫無/);});
 await check('Logout clears session and management UI (HTTP fixture)',async()=>{await page.goto(base+'/home/#studio');await page.locator('.js-stats').waitFor();await page.getByRole('button',{name:'登出',exact:true}).click();await page.locator('#journalStudio .js-login').waitFor();assert.equal(await page.locator('.js-layout').count(),0);assert.equal(await page.evaluate(()=>PortfolioCMS.hasSession()),false);});
 await ctx.close();assert.deepEqual(report.normalPageErrors,[]);
 await browser.close();browser=null;
 fs.writeFileSync('reports/v8.1/browser.json',JSON.stringify(report,null,2)+'\n');
})().catch(async e=>{console.error(e);report.failure=e.message;fs.writeFileSync('reports/v8.1/browser.json',JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();process.exitCode=1;});
