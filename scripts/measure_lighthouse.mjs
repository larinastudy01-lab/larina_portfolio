import fs from 'node:fs';
import path from 'node:path';
import lighthouse from '../tmp/browser-tools/node_modules/lighthouse/core/index.js';
import * as chromeLauncher from '../tmp/browser-tools/node_modules/chrome-launcher/dist/index.js';

const chrome = await chromeLauncher.launch({chromePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',chromeFlags:['--headless','--disable-gpu']});
const directory = path.resolve('tmp/qa');
fs.mkdirSync(directory,{recursive:true});
const measurements=[];
try {
  for (const mode of ['mobile','desktop']) {
    const options={port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo']};
    if(mode==='desktop'){options.formFactor='desktop';options.screenEmulation={mobile:false,width:1440,height:1000,deviceScaleFactor:1,disabled:false};options.throttling={rttMs:40,throughputKbps:10240,cpuSlowdownMultiplier:1,requestLatencyMs:0,downloadThroughputKbps:0,uploadThroughputKbps:0};}
    const result = await lighthouse('http://127.0.0.1:5070/larina_portfolio/home/',options);
    fs.writeFileSync(path.join(directory,`lighthouse-${mode}.json`),JSON.stringify(result.lhr,null,2));
    const lhr=result.lhr;
    const summary={mode,fetchTime:lhr.fetchTime,lighthouseVersion:lhr.lighthouseVersion,userAgent:lhr.userAgent,scores:Object.fromEntries(Object.entries(lhr.categories).map(([key,value])=>[key,Math.round(value.score*100)])),metrics:Object.fromEntries(['largest-contentful-paint','cumulative-layout-shift','total-blocking-time','first-contentful-paint','speed-index'].map(key=>[key,{value:lhr.audits[key].numericValue,display:lhr.audits[key].displayValue}])),failedAudits:Object.values(lhr.audits).filter(a=>a.score!==null && a.score<.9).map(a=>({id:a.id,title:a.title,display:a.displayValue}))};
    measurements.push(summary);console.log(JSON.stringify(summary,null,2));
  }
  fs.writeFileSync(path.join(directory,'lighthouse-summary.json'),JSON.stringify(measurements,null,2));
} finally { await chrome.kill(); }
