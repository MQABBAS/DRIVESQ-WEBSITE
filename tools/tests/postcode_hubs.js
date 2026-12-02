// The 21 postcode hub pages: unique content, real data only, App Store card promoted, nothing broken.
const fs=require('fs'),{chromium}=require('playwright');
const PCS='m14 m16 m19 m20 m21 m22 m23 m32 m33 m34 sk1 sk2 sk3 sk4 sk5 sk6 sk7 sk8 sk9 wa14 wa15'.split(' ');
const APP='https://apps.apple.com/gb/app/id6840467373';let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const txt=s=>s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ');
const dvsa=JSON.parse(fs.readFileSync('_data/dvsa_centres_gm.json','utf8'));
const home=fs.readFileSync('index.html','utf8');
const realQuotes=[...home.slice(home.indexOf('id="reviews"')).matchAll(/<p class="rv-text">([^<]+)<\/p>/g)].slice(0,6).map(m=>m[1].replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"'));
const pages={};PCS.forEach(p=>pages[p]=fs.readFileSync(`driving-lessons-${p}.html`,'utf8'));
const titles=new Set(),descs=new Set(),canon=new Set();
for(const p of PCS){const s=pages[p],P=p.toUpperCase();
  const t=/<title>([^<]*)<\/title>/.exec(s)[1],d=/<meta name="description" content="([^"]*)"/.exec(s)[1],c=/<link rel="canonical" href="([^"]*)"/.exec(s)[1];titles.add(t);descs.add(d);canon.add(c);
  const ld=JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(s)[1]);const faq=ld['@graph'].find(n=>n['@type']==='FAQPage');
  ok(t.includes(P)&&c==='https://www.drivesq.co.uk/driving-lessons-'+p+'.html'&&faq.mainEntity.length>=4&&/<h1[^>]*>Driving Lessons<br><span class="r">/.test(s)&&s.includes('<span class="r">'+P+'</span>'),P+': title, canonical, H1 and '+faq.mainEntity.length+' FAQ schema entries are for this postcode');
  const body=txt(s);
  ok(s.includes('id="dsqAppShow"')&&s.includes('data-dsq-appcard')&&s.includes('/dsq-app-showcase.js')&&s.includes('/booking-capture.js'),P+': app showcase, App Store card slots and booking script are on the page');
  ok((s.match(/<section/g)||[]).length===(s.match(/<\/section>/g)||[]).length&&(s.match(/<div/g)||[]).length===(s.match(/<\/div>/g)||[]).length,P+': tags balance');
  ok(body.split(' ').length>2500,P+': '+body.split(' ').length+' words of page text');
  // old-page leftovers in the hero / booking form
  const top=txt(s.slice(0,s.indexOf('id="dsqAppShow"')));
  ok(p==='m14'||!/Rusholme|Fallowfield|Moss Side|\bM14\b/.test(top.replace(/Driving Lessons M14/g,'')),P+': no wording left over from another postcode in the hero and booking form');
  // reviews: verbatim and from the homepage only
  const quotes=[...s.matchAll(/<p class="rv-text">([^<]+)<\/p>/g)].map(m=>m[1].replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"'));
  ok(quotes.length===3&&quotes.every(q=>realQuotes.includes(q)),P+': the 3 reviews are the real Google reviews, word for word ('+quotes.length+')');
  // DVSA numbers: the nearest centre's pass rate printed is the one in the data file
  const m=/<b>([\d.]+)%<\/b><span>pass rate there/.exec(s);const names={Sale:'sale','West Didsbury':'west-didsbury',Bredbury:'bredbury','Cheetham Hill':'cheetham-hill'};
  const cn=/<div class="pcx-fact"><b>([^<]+)<\/b><span>nearest test centre/.exec(s)[1];const yrs=dvsa.centres[names[cn]].years;const last=Object.keys(yrs).sort().pop();
  ok(m&&Number(m[1])===yrs[last].p,P+': pass rate '+(m&&m[1])+'% at '+cn+' matches the DVSA data ('+yrs[last].p+'%)');
  // links in the new sections exist
  const sec=s.slice(s.indexOf('id="local"'),s.indexOf('aria-labelledby="int-h"'));const bad=[...sec.matchAll(/href="\/?([^"#?:]+\.html)"/g)].map(x=>x[1]).filter(x=>!fs.existsSync(x));
  ok(bad.length===0,P+': every internal link in the new sections points to a real page'+(bad.length?' MISSING '+bad.join(','):''));
}
ok(titles.size===21&&descs.size===21&&canon.size===21,'all 21 titles, descriptions and canonicals are different');
const sm=fs.readFileSync('sitemap-1.xml','utf8');ok(PCS.every(p=>sm.includes(`driving-lessons-${p}.html</loc><lastmod>2026-12-02`)),'all 21 pages are in the sitemap with today\'s date');
const ar=fs.readFileSync('areas.html','utf8');ok(PCS.every(p=>ar.includes(`/driving-lessons-${p}.html`)),'all 21 pages are linked from the areas page');
// ---- live checks
(async()=>{const b=await chromium.launch();
 for(const [name,ua,w,p] of [['iphone','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',390,'m22'],['android','Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile',390,'sk4'],['desktop',undefined,1280,'wa14']]){
  const c=await b.newContext({userAgent:ua,viewport:{width:w,height:900}});const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>localStorage.setItem('dsq_cookie_consent','rejected'));
  await pg.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:u.hostname.includes('supabase')?'[]':''})});
  await pg.goto('http://localhost:8765/driving-lessons-'+p+'.html',{waitUntil:'load'});await pg.waitForTimeout(2500);
  const r=await pg.evaluate(()=>({show:!!document.querySelector('#dsqAppShow .dsq-as'),showBadge:(document.querySelector('#dsqAppShow a.bdg')||{}).href,cards:[...document.querySelectorAll('[data-dsq-appcard] .dsq-bkapp')].map(c=>(c.querySelector('a.bdg')||{}).href),strip:!!document.querySelector('[data-dsq-appbar]'),over:document.documentElement.scrollWidth>innerWidth+1,faq:(()=>{const q=document.querySelector('.faq-q');if(!q)return false;q.click();return q.nextElementSibling.classList.contains('open')})()}));
  ok(r.show&&r.showBadge===APP&&r.cards.length===2&&r.cards.every(h=>h===APP),name+' ('+p.toUpperCase()+'): animated app showcase and 2 App Store cards, all linking to the App Store');
  ok(r.strip,name+': the App Store strip sits above the booking form');ok(r.faq,name+': FAQ opens');ok(!r.over&&!errs.length,name+': no sideways scroll, no JS errors '+errs.slice(0,1));
  await c.close()}
 await b.close();console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0)})();
