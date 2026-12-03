// Every page that shows one of the six real Google reviewers must show their words and area exactly as on the homepage.
const fs=require('fs');let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const home=fs.readFileSync('index.html','utf8');const seg=home.slice(home.indexOf('id="reviews"'),home.indexOf('id="reviews"')+14000);
const REAL={};for(const m of seg.matchAll(/<div class="rv-name">([^<]+)<\/div><div class="rv-area">(?:<i[^>]*><\/i>)?([^<]+)<\/div><p class="rv-text">([^<]+)<\/p>/g))REAL[m[1].trim()]=[m[2].trim(),m[3].trim()];
ok(Object.keys(REAL).length===6,'the homepage has the 6 real reviews');
const re=/<div class="rv-name">([^<]*)<\/div>\s*<div class="rv-area">(?:📍\s*)?(?:<i[^>]*><\/i>\s*)?([^<]*)<\/div>\s*<p class="rv-text">([^<]*)<\/p>/g;
let pages=0,blocks=0,bad=[];
for(const file of fs.readdirSync('.').filter(x=>x.endsWith('.html'))){const s=fs.readFileSync(file,'utf8');if(!s.includes('rv-text'))continue;pages++;
  for(const m of s.matchAll(re)){const r=REAL[m[1].trim()];if(!r)continue;blocks++;if(m[2].trim()!==r[0]||m[3].trim()!==r[1])bad.push(file+': '+m[1].trim());}}
ok(blocks>1500&&bad.length===0,blocks+' blocks with a real reviewer name on '+pages+' pages are word-for-word the real review'+(bad.length?' - ALTERED: '+bad.slice(0,5).join(' | '):''));
console.log(f?'FAILED':'ALL PASS');process.exit(f?1:0);
