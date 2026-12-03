const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:800}}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8771/academy.html');await p.waitForSelector('.hero');await p.screenshot({path:'/tmp/_acad_shot.png'});
const pages=await p.evaluate(()=>{const o=[];for(const s of ['theory','practical','adi','tools']){ACAD.sections[s].groups.forEach(g=>g.pages.forEach(pg=>o.push(s+'/'+g.id+'/'+pg.id)))}return o});
console.log('pages',pages.length);
for(const k of pages){await p.goto('http://localhost:8771/academy.html#/'+k);await p.waitForSelector('h1');const t=await p.textContent('h1');if(!t||t.length<2)console.log('empty',k)}
await p.goto('http://localhost:8771/academy.html#/theory/margins/stopping-distances');await p.waitForTimeout(2500);await p.screenshot({path:'/tmp/_acad_shot.png'});
await p.goto('http://localhost:8771/academy.html#/practical/manoeuvres/turn-in-road');await p.waitForTimeout(500);await p.evaluate(()=>{const s=document.querySelector('.dia svg');s.pauseAnimations();s.setCurrentTime(6)});await p.screenshot({path:'/tmp/_acad_shot.png'});
await p.goto('http://localhost:8771/academy.html#/theory/vulnerable/pedestrians');await p.waitForTimeout(300);await p.evaluate(()=>{const s=document.querySelector('.dia svg');s.pauseAnimations();s.setCurrentTime(4)});await (await p.$('.dia')).screenshot({path:'/tmp/_acad_shot.png'});
await p.goto('http://localhost:8771/academy.html#/theory/motorway/joining-lanes');await p.evaluate(()=>{const s=document.querySelector('.dia svg');s.pauseAnimations();s.setCurrentTime(4)});await (await p.$('.dia')).screenshot({path:'/tmp/_acad_shot.png'});
await p.fill('#q','roundabout');await p.waitForSelector('#results a');console.log('search',await p.$$eval('#results a',e=>e.length));
await p.goto('http://localhost:8771/academy.html#/tools/calculators/stopping');await p.waitForSelector('#out');console.log((await p.textContent('#out')).slice(0,100));
await p.goto('http://localhost:8771/academy.html#/adi/part3/p3-self');await p.waitForSelector('#p3g');await p.click('#p3g');console.log((await p.textContent('#p3o')).slice(0,120));
const m=await b.newPage({viewport:{width:390,height:800}});await m.goto('http://localhost:8771/academy.html');await m.click('#burger');await m.waitForTimeout(300);await m.screenshot({path:'/tmp/_acad_shot.png'});
console.log('errors',errs);await b.close()})()
