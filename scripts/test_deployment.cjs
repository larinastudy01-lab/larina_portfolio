/* Read-only smoke checks against the actual GitHub Pages deployment. */
const {chromium}=require('../tmp/browser-tools/node_modules/playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://larinastudy01-lab.github.io/larina_portfolio';
const output='tmp/qa/deployment';fs.mkdirSync(output,{recursive:true});
const report={base,checkedAt:new Date().toISOString(),checks:[],errors:[],failedResources:[],cloudBackendVerified:false};
let browser;
async function check(name,fn){await fn();report.checks.push({name,status:'PASS'});console.log('PASS',name);}
(async()=>{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 const page=await context.newPage();page.setDefaultTimeout(15000);
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)report.failedResources.push({url:r.url(),status:r.status()});});
 const go=async path=>{const response=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(response.status(),200);await page.waitForFunction(()=>document.querySelector('#language-toggle')?.disabled===false);};
 await check('All public routes and 14 legacy project details return deployed V2 HTML',async()=>{
  const projects=JSON.parse(fs.readFileSync('reports/v2-baseline.json','utf8')).projects;
  const routes=['/','/home/','/about/','/research/','/works/','/projects/','/publications/','/journey/','/journal/','/journal/article/behavior-before-score/','/ideas/','/ideas/view/travel-collections/','/contact/','/cv/','/admin/','/privacy/','/welcome/',...projects.map(id=>'/projects/'+id+'/')];
  for(const route of routes){const response=await context.request.get(base+route);assert.equal(response.status(),200,route);assert.match(await response.text(),route==='/welcome/'?/id="intro-enter"/:/static\/css\/v2\.css/,route);}
 });
 for(const width of [390,1440])await check(width+'px deployed Home, assets and canonical',async()=>{
  await page.setViewportSize({width,height:960});await go('/home/');assert.equal(await page.locator('[data-home-section]').count(),11);
  assert.match(await page.locator('h1').innerText(),/Larina/);assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),base+'/home/');
  const size=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth}));assert.ok(size.width<=size.viewport+1);
  assert.equal(await page.locator('.hero-portrait img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>0)),true);
  await page.screenshot({path:output+'/home-'+width+'.png',fullPage:false});
 });
 await check('Deployed bilingual switching persists after reload',async()=>{await page.locator('#language-toggle').click();assert.equal(await page.locator('html').getAttribute('lang'),'en');await page.reload();await page.waitForFunction(()=>document.documentElement.lang==='en');assert.match(await page.locator('h1').innerText(),/Hello/);});
 await check('Journal listing and refreshed reader load real deployed files',async()=>{await go('/journal/');assert.equal(await page.locator('[data-entry]').count(),3);await page.locator('#content-results h2 a').first().click();await page.waitForSelector('#article-body h2');await page.reload();await page.waitForSelector('#article-toc a');});
 await check('Supabase remains unconfigured; no live login or contact success is implied',async()=>{await go('/admin/');assert.equal(await page.locator('#studio-login-form button').isDisabled(),true);assert.equal(await page.locator('#studio-shell').isVisible(),false);await go('/contact/');assert.equal(await page.locator('#contact-form [type=submit]').isDisabled(),true);});
 await check('Public sitemap excludes administrator and custom 404 returns 404',async()=>{const sitemap=await context.request.get(base+'/sitemap.xml');assert.equal(sitemap.status(),200);const xml=await sitemap.text();assert.doesNotMatch(xml,/<loc>[^<]*\/admin\//);assert.match(xml,/journal\/article\/behavior-before-score/);assert.equal((await context.request.get(base+'/__deployment_smoke_missing__/')).status(),404);});
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.failedResources,[]);
 await context.close();await browser.close();fs.writeFileSync(output+'/report.json',JSON.stringify(report,null,2));
 console.log('PASS deployed smoke checks:',report.checks.length,'; no page errors or failed page resources.');
})().catch(async error=>{report.failure=error.message;fs.writeFileSync(output+'/report.json',JSON.stringify(report,null,2));console.error(error);await browser?.close();process.exitCode=1;});
