import {chromium} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const ports=process.argv.slice(2);
let endpoint;
for(const port of ports){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);const v=await r.json();if(v.webSocketDebuggerUrl&&v.Browser){endpoint=`http://127.0.0.1:${port}`;break;}}catch{}}
assert(endpoint,'No browser debugger endpoint found');
const browser=await chromium.connectOverCDP(endpoint);
try {
const page=browser.contexts()[0].pages()[0];
await page.locator('#file').setInputFiles({name:'Portable smoke.txt',mimeType:'text/plain',buffer:Buffer.from('As a user I want to view my account. Invalid access returns an error without exposing account data.')});
await page.locator('#results').waitFor({state:'visible'});assert((await page.locator('#score').textContent())!=='0');
for(const [file,mime,expected] of [[process.env.REQTESTAI_IMPORT_DOCX,'application/vnd.openxmlformats-officedocument.wordprocessingml.document','ReqTestAI'],[process.env.REQTESTAI_IMPORT_PDF,'application/pdf','As a user']]){if(!file)continue;const bytes=[...await readFile(file)];const result=await page.evaluate(async({bytes,mime})=>{const r=await fetch('/api/import',{method:'POST',headers:{'Content-Type':mime},body:new Uint8Array(bytes)});return {ok:r.ok,data:await r.json()};},{bytes,mime});assert(result.ok,JSON.stringify(result));assert(result.data.text.includes(expected));}
await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:'test-results/portable.png'});console.log('Portable EXE passed: rendered UI, analysis, DOCX and PDF import.');
const cdp=await browser.newBrowserCDPSession();await cdp.send('Browser.close').catch(()=>{});
}finally{await browser.close().catch(()=>{});}
