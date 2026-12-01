// admin.html showToast(msg,type,duration): honours the duration and renders a leading <i class="bi ..."> icon safely (everything else stays plain text).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','..','admin.html'),'utf8');
const i=html.indexOf("function showToast(msg,type='',duration){");let d=0,j=html.indexOf('{',i);for(;j<html.length;j++){if(html[j]==='{')d++;else if(html[j]==='}'){d--;if(!d)break;}}const src=html.slice(i,j+1);
(async()=>{const b=await chromium.launch();const p=await b.newPage();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
await p.setContent('<div class="dsq-toast" id="toast"><span id="toastIcon"></span><span id="toastMsg"></span></div>');
await p.evaluate(s=>{window._delays=[];const st=window.setTimeout;window.setTimeout=(fn,ms)=>{window._delays.push(ms);return st(fn,ms)};window._toastIcons={warn:'!'};window._tt=null;(0,eval)(s+';window.showToast=showToast;');},src);
await p.evaluate(()=>showToast('plain','info'));ok((await p.evaluate(()=>_delays.slice(-1)[0]))===4000,'no duration: 4 s default');
await p.evaluate(()=>showToast('long one','warn',12000));ok((await p.evaluate(()=>_delays.slice(-1)[0]))===12000,'third argument honoured (12000)');
await p.evaluate(()=>showToast('bad','warn','abc'));ok((await p.evaluate(()=>_delays.slice(-1)[0]))===4000,'non-numeric duration falls back to 4 s');
await p.evaluate(()=>showToast('<i class="bi bi-arrow-left-right me-1"></i>Reassigning…','warn',60000));
ok(await p.evaluate(()=>{const m=document.getElementById('toastMsg');return m.querySelector('i.bi.bi-arrow-left-right')&&m.textContent==='Reassigning…';}),'leading icon markup becomes a real icon, text stays clean');
ok((await p.evaluate(()=>_delays.slice(-1)[0]))===60000,'60 s "Reassigning…" toast lasts 60 s');
await p.evaluate(()=>showToast('<img src=x onerror=window.__xss=1>evil <b>x</b>','error'));
ok(await p.evaluate(()=>!document.querySelector('#toastMsg img')&&!window.__xss&&document.getElementById('toastMsg').textContent.includes('<img')),'other markup is shown as text, never injected');
console.log(f?'FAILED '+f:'ALL PASS');await b.close();process.exit(f?1:0)})();
