const {chromium}=require('../tmp/browser-tools/node_modules/playwright');
const fs=require('node:fs');const assert=require('node:assert/strict');
let activeBrowser;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 activeBrowser=browser;
 const base='http://127.0.0.1:5070/larina_portfolio';const results=[];
 const page=await browser.newPage({viewport:{width:390,height:844}});page.setDefaultTimeout(8000);
 await page.goto(base+'/works/',{waitUntil:'networkidle'});
 await page.locator('.filter-toggle').first().click();await page.selectOption('[name=category]','AI');await page.locator('[data-close-filters]').click();assert.ok(await page.locator('.work-card:visible').count()>0);assert.ok(await page.locator('.work-card:visible').count()<14);assert.match(page.url(),/category=AI/);results.push('Chinese filters preserve canonical values');
 await page.locator('[data-command]').first().click();await page.locator('#command-query').fill('EF Forest');await page.waitForTimeout(150);await page.keyboard.press('Enter');await page.waitForURL('**/projects/executive-function/');assert.ok(await page.locator('h1').isVisible());results.push('Command Enter opens a nested static case URL');
 await page.locator('[data-command]').first().click();assert.ok(await page.locator('#command-results').innerText());await page.keyboard.press('Shift+Tab');assert.ok(await page.locator('#command-center').evaluate(d=>d.contains(document.activeElement)));await page.keyboard.press('Tab');assert.ok(await page.locator('#command-center').evaluate(d=>d.contains(document.activeElement)));await page.keyboard.press('Escape');results.push('Native dialog retains keyboard focus');
 await page.locator('[data-settings]').first().click();await page.selectOption('#theme-choice','system');await page.keyboard.press('Escape');await page.emulateMedia({colorScheme:'dark'});assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(25, 30, 27)');results.push('System theme follows the OS dark preference');
 for(const route of ['/home/','/research/','/lab/']){await page.goto(base+route,{waitUntil:'networkidle'});await page.addScriptTag({path:require.resolve('../tmp/browser-tools/node_modules/axe-core/axe.min.js')});const violations=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});assert.deepEqual(violations,[],JSON.stringify(violations));results.push('Dark mobile axe '+route);}
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const plain=await context.newPage();await plain.goto(base+'/home/');assert.match(await plain.locator('h1').innerText(),/理解人的需求/);assert.ok(await plain.locator('.work-card').count()>=6);assert.match(await plain.locator('body').innerText(),/探索作品/);results.push('No-JavaScript default content is Chinese and readable');
 const report={status:'PASS',checks:results};fs.writeFileSync('tmp/qa/additional-checks.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close();
})().catch(async e=>{console.error(e);await activeBrowser?.close();process.exitCode=1});
