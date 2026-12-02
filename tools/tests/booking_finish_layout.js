const {chromium}=require('playwright');
const APP='https://apps.apple.com/gb/app/id6840467373';
const UAS={iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',android:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',desktop:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'};
(async()=>{const b=await chromium.launch();
async function open(kind,url,W){const ctx=await b.newContext({userAgent:UAS[kind],viewport:{width:W||(kind==='desktop'?1280:390),height:900},hasTouch:kind!=='desktop'});const p=await ctx.newPage();p._e=[];p._posts=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',r=>{const u=new URL(r.request().url());const B='/tmp/claude-0/bs/node_modules/';if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:u.hostname.includes('supabase')?'[]':''})});
 await p.addInitScript(()=>localStorage.setItem('dsq_cookie_consent','rejected'));
 await p.goto('http://localhost:8765'+url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(2500);return p}

const sizes=[['phone-small',360,'iphone'],['phone',390,'iphone'],['phone-wide',430,'iphone'],['tablet',768,'desktop'],['desktop',1280,'desktop']];let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
for(const [name,w,kind] of sizes){
 const p=await open(kind,'/',w);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 // the wizard auto-advances on radio-only steps, so drive it by looking at which step is showing
 for(let k=0;k<12;k++){
  const s=await p.evaluate(()=>{const st=document.querySelector('[data-dsqx-wiz] .dsqx-wiz__step.is-on');if(!st)return{kind:'none'};const has=n=>!!st.querySelector('[name="'+n+'"],#dq_'+n);if(st.querySelector('#dq_name'))return{kind:'details'};if(st.querySelector('#dq_pc'))return{kind:'pc'};if(/Booking received|Almost there/.test(st.textContent)&&!st.querySelector('input'))return{kind:'done'};const r=st.querySelector('input[type=radio]');const multi=!!st.querySelector('input[type=checkbox],input[type=text]');return{kind:r?(multi?'radio+next':'radio'):'other'}});
  if(s.kind==='done'||s.kind==='none')break;
  if(s.kind==='details')break;
  if(s.kind==='pc'){await p.fill('#dq_pc','M13 0PG');await p.waitForTimeout(1200);await p.click('.js-next');await p.waitForTimeout(500);continue}
  if(s.kind==='radio'){await p.evaluate(()=>{const r=document.querySelector('[data-dsqx-wiz] .dsqx-wiz__step.is-on input[type=radio]');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(900);continue}
  if(s.kind==='radio+next'){await p.evaluate(()=>{const r=document.querySelector('[data-dsqx-wiz] .dsqx-wiz__step.is-on input[type=radio]');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))});await p.click('.js-next');await p.waitForTimeout(500);continue}
  await p.click('.js-next');await p.waitForTimeout(500)}
 await p.fill('#dq_name','Sara Khan');await p.fill('#dq_tel','07700 900123');await p.fill('#dq_email','sara@example.com');
 await p.click('.js-next');await p.waitForTimeout(3500);
 await p.evaluate(()=>{document.querySelectorAll('#cookieBanner,[class*=cookie],[id*=cookie]').forEach(e=>e.style.display='none')});await p.waitForTimeout(3000);
 const m=await p.evaluate(()=>{const wiz=document.querySelector('[data-dsqx-wiz]'),cel=wiz.querySelector('.dsqx-cel');if(!cel)return null;const R=e=>e.getBoundingClientRect(),vw=innerWidth,wr=R(wiz),wc=(wr.left+wr.right)/2;
  const kids=['.dsqx-cel__t','.dsqx-cel__steps','.dsq-bkapp','.dsqx-cel__btns','.dsqx-status','.dsqx-sum','.dsqx-fh-note','.dsqx-send'].map(q=>{const e=wiz.querySelector(q);if(!e||!e.offsetParent)return{q,missing:true};const r=R(e);return{q,off:Math.round((r.left+r.right)/2-wc),l:Math.round(r.left),r:Math.round(r.right)}});
  return{vw,wizL:Math.round(wr.left),wizR:Math.round(wr.right),wizOff:Math.round(wc-vw/2),sx:[scrollX,wiz.scrollLeft,document.body.scrollLeft,document.documentElement.scrollLeft],over:document.documentElement.scrollWidth>vw+1,kids,sum:!!wiz.querySelector('.dsqx-sum div'),steps:wiz.querySelectorAll('.dsqx-cel__steps li').length}});
 ok(!!m,name+' ('+w+'px): the finished screen shows');if(!m){await p.close();continue}
 ok(m.sx.every(x=>x===0),name+': nothing scrolled sideways ('+m.sx.join(',')+')');
 ok(m.wizL>=0&&m.wizR<=m.vw&&Math.abs(m.wizOff)<=2,name+': the booking box is centred on the screen (left '+m.wizL+', right '+m.wizR+' of '+m.vw+')');
 ok(m.kids.filter(k=>!k.missing).every(k=>Math.abs(k.off)<=2),name+': every part is centred in the box ('+m.kids.filter(k=>!k.missing).map(k=>k.q.replace(/\.dsq?x?-?/,'')+':'+k.off).join(' ')+')');
 ok(m.kids.filter(k=>!k.missing).length>=7&&m.kids.find(k=>k.q==='.dsqx-fh-note').missing&&m.sum&&m.steps===4,name+': app screen, 4 steps, app card, status, details box, details box and buttons are there, and no "chance to win" note');
 const ov=await p.evaluate(()=>{const wiz=document.querySelector('[data-dsqx-wiz]'),cel=wiz.querySelector('.dsqx-cel');const q=(r,sel)=>r.querySelector(sel);
   const blocks=[['phone',q(cel,'.dsq-ph-wrap')],['chips',q(cel,'.cel-chips')],['title',q(cel,'.dsqx-cel__t')],['sub',q(cel,'.dsqx-cel__s')],['steps',q(cel,'.dsqx-cel__steps')],['appcard',q(cel,'.dsq-bkapp')],['tell',q(cel,'.dsqx-cel__btns')],['wait',q(cel,'.dsqx-cel__wait')],['status',q(wiz,'.dsqx-status')],['details',q(wiz,'.dsqx-sum')],['whatsapp',q(wiz,'.dsqx-send')],['legal',q(wiz,'.dsqx-legal')]].filter(b=>b[1]&&b[1].offsetParent);
   const bad=[];const R=e=>{const r=e.getBoundingClientRect();return{t:r.top+scrollY,b:r.bottom+scrollY,l:r.left,r:r.right}};
   for(let i=0;i<blocks.length;i++)for(let j=i+1;j<blocks.length;j++){const a=R(blocks[i][1]),b=R(blocks[j][1]);const vo=Math.min(a.b,b.b)-Math.max(a.t,b.t),ho=Math.min(a.r,b.r)-Math.max(a.l,b.l);if(vo>9&&ho>0)bad.push(blocks[i][0]+' x '+blocks[j][0]+' ('+Math.round(vo)+'px)')}   // 9px = the phone's gentle floating motion
   const chips=[...cel.querySelectorAll('.cel-chips span')].map(R);let chipsBad=0;for(let i=0;i<chips.length;i++)for(let j=i+1;j<chips.length;j++){if(Math.min(chips[i].b,chips[j].b)-Math.max(chips[i].t,chips[j].t)>2&&Math.min(chips[i].r,chips[j].r)-Math.max(chips[i].l,chips[j].l)>1)chipsBad++}
   return{n:blocks.length,bad,chipsBad,chips:chips.length}});
 ok(ov.n>=10&&ov.bad.length===0&&ov.chipsBad===0&&ov.chips===3,name+': nothing overlaps: '+ov.n+' blocks checked, 3 chips, overlaps='+JSON.stringify(ov.bad));
 ok(!m.over&&!errs.length,name+': no sideways page scroll, no JS errors '+errs.slice(0,1));
 const el=await p.$('[data-dsqx-wiz]');if(el)await el.screenshot({path:'/tmp/claude-0/fin2_'+name+'.png'});
 await p.close();}
await b.close();console.log(fails?'FAILED '+fails:'ALL PASS');process.exit(fails?1:0)})();
