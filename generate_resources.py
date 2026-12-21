#!/usr/bin/env python3
"""Free learning resources that other sites can link to (run after generate_gm_places.py and generate_birmingham.py):
  free-learner-driver-resources.html            hub
  theory-test-practice-questions.html           theory hub + one static page per topic (questions from theory-questions.js)
  driving-test-centre-finder.html               postcode -> nearest of the 14 Greater Manchester and Birmingham test centres (DVSA results, OS road counts)
  learning-to-drive-at-17-guide.html            one printable page for schools and sixth forms (GOV.UK steps and fees)
  learner-driver-progress-checklist.html        the 27 skills in DVSA's driver's record, saved in the browser, printable
Facts are from GOV.UK (checked 20 December 2026); theory questions are DriveSQ's own, not DVSA's.
PDFs for the two printables are made by tools/make_resource_pdfs.js."""
import glob, html, json, os, re, subprocess, sys
import generate_gm_places as G                    # GC, SG, GSHORT, gcpage, croad, RD (roads), DP
import generate_birmingham_roads as BR            # RD (roads) for Birmingham
from generate_birmingham_base import S, BC, SHORT, CPOS, cpage, Y, NP, WMO

HERE = os.path.dirname(os.path.abspath(__file__)); SITE = "https://www.drivesq.co.uk"; TODAY = "2026-12-20"
APP = "https://apps.apple.com/gb/app/id6840467373"; WA = "https://wa.me/447352932003"
e = html.escape
HUB, THUB, FINDER, GUIDE, CHECK = "free-learner-driver-resources.html", "theory-test-practice-questions.html", "driving-test-centre-finder.html", "learning-to-drive-at-17-guide.html", "learner-driver-progress-checklist.html"
PAGES = {}
GOV = {"steps": ("GOV.UK: Learn to drive a car, step by step", "https://www.gov.uk/learn-to-drive-a-car"),
       "lessons": ("GOV.UK: Driving lessons and learning to drive", "https://www.gov.uk/driving-lessons-learning-to-drive"),
       "prov": ("GOV.UK: Apply for your first provisional driving licence", "https://www.gov.uk/apply-first-provisional-driving-licence"),
       "theory": ("GOV.UK: Theory test: cars", "https://www.gov.uk/theory-test"),
       "cost": ("GOV.UK: Driving test costs", "https://www.gov.uk/driving-test-cost"),
       "eyes": ("GOV.UK: Driving eyesight rules", "https://www.gov.uk/driving-eyesight-rules"),
       "record": ("GOV.UK (DVSA): Record your pupils' progress learning to drive (driver's record)", "https://www.gov.uk/government/publications/keep-a-record-of-your-pupils-driving-lessons"),
       "private": ("GOV.UK (DVSA): Record your private practice when you're learning to drive", "https://www.gov.uk/government/publications/record-your-private-practice-when-youre-learning-to-drive"),
       "hc": ("GOV.UK: The Highway Code", "https://www.gov.uk/guidance/the-highway-code"),
       "dvsa": ("GOV.UK (DVSA): Car driving test data by test centre", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre"),
       "os": ("Ordnance Survey: OS Open Roads and Code-Point Open (Contains OS data © Crown copyright and database right 2026)", "https://www.ordnancesurvey.co.uk/products/os-open-roads")}
HEAD = ('<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.__dsqConsentDefault=1;(function(){var c;try{c=localStorage.getItem("dsq_consent")}catch(e){}var g=c==="granted"?"granted":"denied";'
        'gtag("consent","default",{ad_storage:g,ad_user_data:g,ad_personalization:g,analytics_storage:g,wait_for_update:500});})();</script>\n<script async src="/dsq-analytics.js"></script>')
CSS = """:root{--red:#D10A11;--ink:#141414;--mut:#5b5b5b;--line:#e4e4e4;--soft:#f6f6f4;--ok:#15803d;--bad:#b91c1c}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ink);background:#fff;line-height:1.6;font-size:16px}
a{color:#a3080e}.w{max-width:980px;margin:0 auto;padding:0 16px}
.top{border-bottom:1px solid var(--line);background:#fff}.top .w{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding-top:10px;padding-bottom:10px}
.top img{width:36px;height:36px;border-radius:8px}.top b{font-size:1.05rem}.top nav{margin-left:auto;display:flex;gap:14px;flex-wrap:wrap;font-size:.9rem}.top nav a{color:var(--ink);text-decoration:none}.top nav a:hover{text-decoration:underline}
.hero{background:var(--soft);border-bottom:1px solid var(--line);padding:28px 0 24px}.crumb{font-size:.82rem;color:var(--mut);margin:0 0 8px}.crumb a{color:var(--mut)}
h1{font-size:clamp(1.6rem,4.5vw,2.3rem);line-height:1.15;margin:0 0 10px}h2{font-size:1.35rem;line-height:1.25;margin:34px 0 10px}h3{font-size:1.05rem;margin:20px 0 6px}
.lead{font-size:1.05rem;color:#333;margin:0;max-width:760px}.btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
.btn{display:inline-block;background:var(--red);color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:700;text-decoration:none;font-size:.95rem;cursor:pointer;font-family:inherit}
.btn.g{background:#fff;color:var(--ink);border:1px solid #bbb}main{padding:6px 0 40px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin:14px 0}.card{border:1px solid var(--line);border-radius:14px;padding:16px;background:#fff;text-decoration:none;color:var(--ink);display:block}
a.card:hover{border-color:var(--red)}.card b{display:block;font-size:1.02rem;margin-bottom:4px}.card span{font-size:.9rem;color:var(--mut)}.card small{display:block;color:var(--red);font-weight:700;font-size:.72rem;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px}
.kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:16px 0}.kp div{border:1px solid var(--line);border-radius:12px;padding:12px;text-align:center}.kp b{display:block;font-size:1.4rem;color:var(--red)}.kp span{font-size:.8rem;color:var(--mut)}
.tw{overflow-x:auto;margin:12px 0}table{border-collapse:collapse;width:100%;font-size:.92rem}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{background:var(--soft);font-size:.82rem}
.note{font-size:.84rem;color:var(--mut)}.chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.chips a{border:1px solid #d6b3b5;border-radius:999px;padding:6px 12px;font-size:.86rem;text-decoration:none}
.q{border:1px solid var(--line);border-radius:14px;padding:14px;margin:12px 0}.q p{margin:0 0 8px;font-weight:700}.q button{display:block;width:100%;text-align:left;background:#fff;border:1px solid #cfcfcf;border-radius:10px;padding:9px 12px;margin:6px 0;font:inherit;font-size:.94rem;cursor:pointer}
.q button.ok{background:#e7f6ec;border-color:var(--ok)}.q button.no{background:#fdecec;border-color:var(--bad)}.q details{margin-top:8px;font-size:.92rem}.q summary{cursor:pointer;color:var(--mut)}
.tool{border:2px solid var(--red);border-radius:16px;padding:18px;margin:16px 0;background:#fffafa}.tool label{font-weight:700;display:block;margin-bottom:6px}.tool input[type=text]{font:inherit;padding:10px 12px;border:1px solid #999;border-radius:10px;width:min(100%,260px);text-transform:uppercase}
.res{margin-top:14px}.res .best{border-left:4px solid var(--ok);padding:4px 0 4px 12px;margin:10px 0}.bar{height:10px;border-radius:10px;background:#e9e9e9;overflow:hidden;margin:8px 0}.bar i{display:block;height:100%;background:var(--red);width:0}
.sk td:first-child{min-width:190px}.lv{display:flex;gap:4px;flex-wrap:wrap}.lv label{border:1px solid #cfcfcf;border-radius:8px;padding:3px 8px;font-size:.78rem;cursor:pointer;white-space:nowrap}.lv input{position:absolute;opacity:0;width:0;height:0}
.lv input:checked+span{font-weight:700;color:var(--red)}.lv label:has(input:checked){border-color:var(--red);background:#fff1f1}.lv label:has(input:focus-visible){outline:2px solid var(--ink)}
.steps{counter-reset:s;list-style:none;padding:0;margin:14px 0}.steps li{counter-increment:s;border:1px solid var(--line);border-radius:14px;padding:12px 14px 12px 54px;margin:10px 0;position:relative}
.steps li:before{content:counter(s);position:absolute;left:14px;top:12px;width:28px;height:28px;border-radius:50%;background:var(--red);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center}
.steps b{display:block}.cta{background:var(--ink);color:#fff;border-radius:16px;padding:20px;margin:34px 0 0}.cta h2{margin:0 0 6px;color:#fff}.cta p{margin:0 0 4px;color:#ddd}.cta a{color:#fff}
.src{font-size:.84rem;color:var(--mut);margin-top:30px;border-top:1px solid var(--line);padding-top:14px}.src li{margin:3px 0}
footer{border-top:1px solid var(--line);padding:18px 0;font-size:.84rem;color:var(--mut)}.po{display:none}
@media print{.top nav,.btns,.cta,.np,.chips,.faq,.crumb{display:none!important}.po{display:inline}footer{border:0;padding:3px 0 0;font-size:7.5pt}.top{border:0}.top .w{padding:0 0 4px}.top img{width:24px;height:24px}.hero{background:#fff;padding:0 0 4px;border:0}
body{font-size:9.2pt;line-height:1.28}h1{font-size:16pt;margin:0 0 4px}.lead{font-size:10pt}h2{font-size:11.5pt;margin:9px 0 4px}.kp{margin:8px 0;gap:6px}.kp div{padding:5px}.kp b{font-size:12pt}.kp span{font-size:7.5pt}th,td{padding:3px 6px;font-size:9pt}.note{font-size:8pt;margin:4px 0}ul{margin:4px 0}
.steps{margin:6px 0}.steps li:before{width:20px;height:20px;top:6px;left:10px;font-size:9pt}.src{font-size:7.5pt;padding-top:4px;margin-top:6px}.src ul{display:inline;padding:0;margin:0}.src li{display:inline;margin:0 8px 0 0}.steps li:before{background:none!important;color:#000;border:1px solid #000}.w{padding:0;max-width:none}
main{padding:0}.steps li,.card,.q,.kp div{break-inside:avoid}.steps li{margin:4px 0;padding:5px 10px 5px 40px;border-radius:8px}a{color:#000;text-decoration:none}tr{break-inside:avoid}.src{margin-top:12px}.lv{flex-wrap:nowrap}.lv label{padding:1px 5px;font-size:7pt}@page{margin:11mm}}
"""
JS = r"""/* DriveSQ free learner resources: theory question reveal, test centre finder, progress checklist. Nothing typed here is sent anywhere. */
(function(){'use strict';
document.addEventListener('click',function(ev){var b=ev.target.closest('.q button');if(!b)return;var q=b.closest('.q');if(q.dataset.done)return;q.dataset.done=1;var a=+q.dataset.a;
  [].forEach.call(q.querySelectorAll('button'),function(x,i){x.disabled=true;if(i===a)x.classList.add('ok');else if(x===b)x.classList.add('no');});
  var d=q.querySelector('details');if(d)d.open=true;var sc=document.getElementById('score');if(sc){var all=document.querySelectorAll('.q[data-done]').length,ok=document.querySelectorAll('.q[data-done] button.ok:not(.x)').length;
  if(b.classList.contains('ok'))b.classList.add('hit');var hits=document.querySelectorAll('.q button.hit').length;sc.textContent=hits+' right out of '+all+' answered';try{var L=JSON.parse(localStorage.getItem('dsq_lc_v1')||'{}')||{};(L.topics=L.topics||{})[location.pathname.split('/').pop()]=[hits,all];localStorage.setItem('dsq_lc_v1',JSON.stringify(L));}catch(e){}}});
/* finder */
var F=document.getElementById('finder');if(F&&window.DSQ_SECTORS&&window.DSQ_CENTRES){var S=window.DSQ_SECTORS,C=window.DSQ_CENTRES,out=document.getElementById('fout');
  function hav(a,b,c,d){var R=3958.8,r=Math.PI/180,x=Math.sin((c-a)*r/2),y=Math.sin((d-b)*r/2);return 2*R*Math.asin(Math.sqrt(x*x+Math.cos(a*r)*Math.cos(c*r)*y*y));}
  function place(v){v=v.toUpperCase().replace(/[^A-Z0-9]/g,'');if(!v)return null;var m=v.match(/^([A-Z]{1,2}\d{1,2}[A-Z]?)(\d)[A-Z]{0,2}$/);if(m&&S[m[1]+' '+m[2]])return {p:S[m[1]+' '+m[2]],l:m[1]+' '+m[2]};
    var o=(v.match(/^([A-Z]{1,2}\d{1,2}[A-Z]?)$/)||[])[1]||(m&&m[1]);if(!o)return null;var la=0,lo=0,n=0;for(var k in S){if(k.split(' ')[0]===o){la+=S[k][0];lo+=S[k][1];n++;}}return n?{p:[la/n,lo/n],l:o}:null;}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  F.addEventListener('submit',function(ev){ev.preventDefault();var r=place(document.getElementById('pc').value);
    if(!r){out.innerHTML='<p><b>We could not place that postcode.</b> This tool covers M, BL, OL, SK, WN, WA and B postcodes. Check it and try again, for example M14 5 or B23.</p>';return;}
    var L=C.map(function(c){return {c:c,d:hav(r.p[0],r.p[1],c.lat,c.lon)};}).sort(function(a,b){return a.d-b.d;}).slice(0,5);
    if(L[0].d>25){out.innerHTML='<p><b>'+esc(r.l)+' is more than 25 miles from the 14 test centres we hold data for.</b> Use GOV.UK to find your nearest centre.</p>';return;}
    var near=L.filter(function(x){return x.d<=Math.max(8,L[0].d*1.6);}),bp=near.slice().sort(function(a,b){return b.c.p-a.c.p;})[0],bw=near.filter(function(x){return x.c.w!=null;}).sort(function(a,b){return a.c.w-b.c.w;})[0];
    var h='<h3>Test centres nearest to '+esc(r.l)+'</h3><div class="best"><b>Nearest:</b> '+esc(L[0].c.n)+', '+L[0].d.toFixed(1)+' miles.</div>';
    if(bp&&bp!==L[0])h+='<div class="best"><b>Highest pass rate nearby:</b> '+esc(bp.c.n)+' ('+bp.c.p+'%), '+bp.d.toFixed(1)+' miles.</div>';
    if(bw&&bw!==L[0])h+='<div class="best"><b>Shortest wait nearby:</b> '+esc(bw.c.n)+' ('+bw.c.w+' weeks), '+bw.d.toFixed(1)+' miles.</div>';
    h+='<div class="tw"><table><tr><th>Test centre</th><th>Distance</th><th>Pass rate</th><th>First attempts</th><th>Automatic</th><th>Median wait</th><th>Roundabouts within a mile</th></tr>'+L.map(function(x){var c=x.c;
      return '<tr><td><a href="'+c.u+'">'+esc(c.n)+'</a></td><td>'+x.d.toFixed(1)+' mi</td><td>'+c.p+'%</td><td>'+c.f+'%</td><td>'+c.a+'%</td><td>'+(c.w==null?'n/a':c.w+' wks')+'</td><td>'+c.rb+'</td></tr>';}).join('')+'</table></div>'
      +'<p class="note">Straight-line distance from the middle of '+esc(r.l)+'. Most learners pick the nearest centre so they can practise on the roads around it. A higher pass rate reflects who takes tests there as well as the roads.</p>';
    out.innerHTML=h;});}
/* checklist */
var K=document.getElementById('skills');if(K){var KEY='dsq_skills_v1',st={};try{st=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
  function paint(){var n=0,t=0,rows=K.querySelectorAll('tr[data-s]');[].forEach.call(rows,function(tr){var v=st[tr.dataset.s]||0;t+=4;n+=Math.min(v,4);[].forEach.call(tr.querySelectorAll('input'),function(i){i.checked=(+i.value===v);});});
    var ind=[].filter.call(rows,function(tr){return (st[tr.dataset.s]||0)>=4;}).length;var pc=t?Math.round(n/t*100):0;document.getElementById('pbar').style.width=pc+'%';
    document.getElementById('ptxt').textContent=ind+' of '+rows.length+' skills at Independent or Reflection. Overall progress '+pc+'%.';}
  K.addEventListener('change',function(ev){var i=ev.target;if(i.name){st[i.name.slice(1)]=+i.value;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}paint();}});
  var rs=document.getElementById('reset');if(rs)rs.addEventListener('click',function(){if(confirm('Clear every level on this device?')){st={};try{localStorage.removeItem(KEY)}catch(e){}paint();}});paint();}
[].forEach.call(document.querySelectorAll('[data-print]'),function(b){b.addEventListener('click',function(){window.print();});});
})();
"""


def ld(o): return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False) + "</script>"
def tbl(head, rows, note=""): return '<div class="tw"><table><tr>' + "".join(f"<th>{h}</th>" for h in head) + "</tr>" + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows) + "</table></div>" + (f'<p class="note">{note}</p>' if note else "")
def cards(items): return '<div class="cards">' + "".join(f'<a class="card" href="{h}"><small>{k}</small><b>{e(t)}</b><span>{e(d)}</span></a>' for h, k, t, d in items) + "</div>"
def kp(items): return '<div class="kp">' + "".join(f"<div><b>{a}</b><span>{b}</span></div>" for a, b in items) + "</div>"
def src(keys): return '<div class="src"><b>Sources</b> (checked 20 December 2026)<ul>' + "".join(f'<li><a href="{GOV[k][1]}" rel="nofollow noopener">{e(GOV[k][0])}</a></li>' for k in keys) + "</ul></div>"
CTA = (f'<div class="cta"><h2>Learning with DriveSQ</h2><p>Lessons are £35 an hour (2 hours or more), manual or automatic, across Greater Manchester and Birmingham. Send your postcode and we confirm an instructor before you pay.</p>'
       f'<p>Every learner gets the free DriveSQ Portal app: book and move lessons, track progress and practise theory. <a href="{APP}">iPhone app on the App Store</a>; Android learners use the portal in a browser.</p>'
       f'<div class="btns"><a class="btn" href="driving-lessons-manchester.html">Lessons in Manchester</a><a class="btn" href="driving-lessons-birmingham.html">Lessons in Birmingham</a><a class="btn g" href="{WA}">WhatsApp us</a></div></div>')


def page(f, title, desc, crumb, h1, lead, body, faqs=(), extra=(), scripts=(), btns="", cta=True, parent=None):
    assert len(title) <= 62 and 70 <= len(desc) <= 160, (f, len(title), len(desc))
    crumbs = [("Home", ""), ("Learning Centre", HUB)] + ([parent] if parent else []) + ([(crumb, f)] if f != HUB else [])
    sch = [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": f"{SITE}/{u}"} for i, (n, u) in enumerate(crumbs)]}]
    if faqs: sch.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]})
    sch += list(extra)
    faq = ('<div class="faq"><h2>Questions</h2>' + "".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs) + "</div>") if faqs else ""
    ch = " › ".join((f'<a href="{u or "index.html"}">{e(n)}</a>' if i < len(crumbs) - 1 else e(n)) for i, (n, u) in enumerate(crumbs))
    PAGES[f] = f"""<!DOCTYPE html>
<html lang="en-GB">
<head>
{HEAD}
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}"/>
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"/>
<link rel="canonical" href="{SITE}/{f}"/>
<meta property="og:type" content="website"/><meta property="og:locale" content="en_GB"/><meta property="og:title" content="{e(title)}"/><meta property="og:description" content="{e(desc)}"/><meta property="og:url" content="{SITE}/{f}"/><meta property="og:image" content="{SITE}/icon-512.png"/>
<link rel="icon" href="/favicon.ico?v=2" sizes="32x32"/><link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml"/>
<meta name="apple-itunes-app" content="app-id=6840467373"/>
<link rel="stylesheet" href="/dsq-resources.css?v={TODAY.replace('-', '')}"/>
{chr(10).join(ld(s) for s in sch)}
</head>
<body>
<header class="top"><div class="w"><a href="index.html"><img src="/icon-192.png" alt="DriveSQ" width="36" height="36"/></a><b>DriveSQ</b><nav aria-label="Main"><a href="{HUB}">Learning Centre</a><a href="{THUB}">Theory</a><a href="hazard-perception-practice.html">Hazard perception</a><a href="road-signs-trainer.html">Road signs</a><a href="{FINDER}">Test centre finder</a><a href="driving-lessons-manchester.html">Manchester</a><a href="driving-lessons-birmingham.html">Birmingham</a></nav></div></header>
<div class="hero"><div class="w"><p class="crumb">{ch}</p><h1>{h1}</h1><p class="lead">{lead}</p>{('<div class="btns">' + btns + '</div>') if btns else ''}</div></div>
<main><div class="w">
{body}
{faq}
{CTA if cta else ''}
</div></main>
<footer><div class="w">© DriveSQ Driving School · <a href="index.html">drivesq.co.uk</a> · Free to use, print and link to. <span class="po">Printed from {SITE}/{f}</span></div></footer>
{''.join(f'<script src="/{s}"></script>' for s in scripts)}<script src="/dsq-resources.js?v={TODAY.replace('-', '')}" defer></script>
</body>
</html>
"""


# ───────────────────────── theory ─────────────────────────
TOPICS = [("rules", "rules-of-the-road", "Rules of the road", "speed limits, priority, lanes, overtaking and parking"), ("signs", "road-signs", "Road and traffic signs", "warning, order and direction signs, signals and road markings"),
          ("hazards", "hazard-awareness", "Hazard awareness", "spotting developing hazards, tiredness, distraction and planning ahead"), ("safety", "safety-and-attitude", "Safety and attitude", "following distance, courtesy, seat belts and staying calm"),
          ("vulnerable", "vulnerable-road-users", "Vulnerable road users", "pedestrians, cyclists, motorcyclists, horse riders and older or younger road users"), ("vehicle", "vehicle-handling", "Vehicle handling", "weather, road surfaces, braking, steering and driving at night"),
          ("motorway", "motorway-rules", "Motorway rules", "joining and leaving, lane discipline, smart motorways and breakdowns"), ("documents", "documents-and-the-law", "Documents and the law", "licences, insurance, MOT, tax and what to do after a collision")]
def tfile(slug): return f"theory-test-questions-{slug}.html"
BANK = json.loads(subprocess.run(["node", "-e", "global.window={};require('./theory-questions.js');process.stdout.write(JSON.stringify(window.THEORY_BANK))"], cwd=HERE, capture_output=True, text=True, check=True).stdout)
NQ = 30
DISC = "These questions are written by DriveSQ for practice. They are not DVSA's official questions and the real test may differ. Always follow the latest Highway Code."
TFACTS = kp([("50", "multiple-choice questions"), ("57 min", "to answer them"), ("43", "needed to pass"), ("14 clips", "hazard perception"), ("44 / 75", "hazard pass mark"), ("£23", "theory test fee")])


def theory_topic(cat, slug, name, about):
    qs = [q for q in BANK if q["cat"] == cat]; step = len(qs) / NQ; pick = [qs[int(i * step)] for i in range(NQ)]
    qh = "".join(f'<div class="q" data-a="{q["ans"]}"><p>{i + 1}. {e(q["q"])}</p>' + "".join(f'<button type="button">{e(o)}</button>' for o in q["opts"]) +
                 f'<details><summary>Show the answer</summary><p><b>Answer: {e(q["opts"][q["ans"]])}.</b> {e(q["exp"])}</p></details></div>' for i, q in enumerate(pick))
    others = '<div class="chips">' + "".join(f'<a href="{tfile(s)}">{e(n)}</a>' for c, s, n, _ in TOPICS if c != cat) + f'<a href="{THUB}">All theory topics</a></div>'
    body = (f'<p>{NQ} practice questions on {e(about)}. Tap an answer to see if you are right and why. We hold {len(qs)} questions on this topic; the rest, and 14 timed mock tests, are in the free practice app.</p>'
            f'<p class="note" id="score" aria-live="polite">0 answered so far</p>{qh}'
            f'<div class="btns np"><a class="btn" href="theory.html">Practise all {len(qs)} {e(name.lower())} questions</a><a class="btn g" href="theory.html">Take a timed mock test</a></div>'
            f'<h2>The theory test in numbers</h2>{TFACTS}<p class="note">{DISC}</p><h2>Other topics</h2>{others}' + src(["theory", "hc"]))
    faqs = [(f"How many {name.lower()} questions are in the theory test?", "DVSA does not publish a fixed number per topic. The test has 50 multiple-choice questions drawn from all topics, and you need 43 to pass."),
            ("Are these the real DVSA theory test questions?", "No. They are practice questions written by DriveSQ. The real test may differ."),
            ("Is the practice free?", f"Yes. These {NQ} questions, all {len(BANK)} questions and the timed mock tests are free and need no sign-up.")]
    t = f"{name}: {NQ} Free Theory Test Questions"; t = t if len(t) <= 62 else f"{name}: Free Theory Test Questions"
    d = f"{NQ} free theory test practice questions on {name.lower()}, with the answer and the reason for each. No sign-up. {len(qs)} more in the free app."
    page(tfile(slug), t, d if len(d) <= 160 else f"{NQ} free theory test practice questions on {name.lower()}, with answers and reasons. No sign-up.", name, f"{e(name)}: theory test practice questions", f"{NQ} questions with answers and reasons. Free, no sign-up.", body, faqs,
         extra=[{"@context": "https://schema.org", "@type": "Quiz", "name": f"{name}: theory test practice", "educationalLevel": "Learner driver", "about": {"@type": "Thing", "name": "UK car driving theory test"}, "isAccessibleForFree": True,
                 "provider": {"@type": "Organization", "name": "DriveSQ", "url": SITE}}], parent=("Theory test practice", THUB))


def theory_hub():
    n = {c: sum(1 for q in BANK if q["cat"] == c) for c, *_ in TOPICS}
    body = (TFACTS + f'<p>The car theory test has two parts, taken one after the other. You must pass both in the same sitting. A pass certificate lasts 2 years, and you need it to book your driving test.</p><h2>Practise by topic</h2>'
            + cards([(tfile(s), f"{n[c]} questions", nm, ab[0].upper() + ab[1:] + ".") for c, s, nm, ab in TOPICS])
            + '<h2>More ways to practise</h2>' + cards([t for t in LC["tools"] if t[0] not in (THUB, "theory.html")] + LC["ref"][:3] + LC["plan"][:1])
            + f'<h2>Timed mock tests and road signs</h2>' + cards([("sq-theory/", "Free app", "DriveSQ Theory Pack", f"All {len(BANK)} questions with spaced repetition, timed mock tests, 14 hazard perception clips, road signs and progress tracking. Works offline."), ("theory.html", "Free app", "DriveSQ Theory", f"All {len(BANK)} questions, 14 timed mock tests (50 questions, 57 minutes, pass mark 43), road signs and markings with pictures."),
                                                                  ("show-me-tell-me-questions-trainer.html", "Practical test", "Show me, tell me trainer", "The vehicle safety questions asked on the driving test."),
                                                                  (CHECK, "Lessons", "Progress checklist", "The 27 skills DVSA says a learner needs, with five levels.")])
            + "<h2>How the two parts work</h2>" + tbl(["Part", "What you do", "Pass mark"], [("Multiple choice", "50 questions in 57 minutes. Three are about a short silent video clip. You can flag questions and change answers.", "43 out of 50"),
                                                                                              ("Hazard perception", "14 video clips. Each has at least one developing hazard and one clip has two. Up to 5 points per hazard; clicking in a pattern scores nothing.", "44 out of 75")],
                                                      "If you fail you must take the whole test again, and wait at least 3 working days.") + f'<p class="note">{DISC}</p>' + src(["theory", "steps", "hc"]))
    faqs = [("How many questions are in the theory test?", "50 multiple-choice questions in 57 minutes, then 14 hazard perception clips."), ("What is the theory test pass mark?", "43 out of 50 for the multiple-choice part and 44 out of 75 for hazard perception. You must pass both."),
            ("How much is the theory test?", "£23 for a car theory test, booked on GOV.UK."), ("How long does a theory test pass last?", "2 years. You must pass your driving test in that time or take the theory test again."),
            ("Is DriveSQ theory practice free?", f"Yes. All {len(BANK)} questions and the mock tests are free and need no sign-up.")]
    page(THUB, "Free Theory Test Practice Questions by Topic | DriveSQ", f"Free UK theory test practice: {len(BANK)} questions in 8 topics with answers and reasons, 14 timed mock tests, and how the test is marked. No sign-up.",
         "Theory test practice", "Free theory test practice questions", f"{len(BANK)} questions in 8 topics, each with the answer and the reason. No sign-up, no cost.", body, faqs, btns='<a class="btn" href="theory.html">Open the practice app</a>')
    for t in TOPICS: theory_topic(*t)


# ───────────────────────── test centre finder ─────────────────────────
def centres():
    out = []
    for k in G.GC:
        s = G.SG[k]; la, lo = G.DP["centres"][k]; r = G.RD[f"c|{k}"]
        out.append({"n": G.GSHORT[k], "reg": "Greater Manchester", "lat": la, "lon": lo, "p": s["p"], "f": s["first"], "a": s["auto"], "w": s["med"], "rb": r["roundabouts"], "du": r["dual"], "u": G.gcpage(k), "ru": G.croad(k)})
    for k in BC:
        s = S[k]; la, lo = CPOS[k]; r = BR.RD[f"c|{k}"]
        out.append({"n": SHORT[k], "reg": "Birmingham", "lat": la, "lon": lo, "p": s["p"], "f": s["first"], "a": s["auto"], "w": s["med"], "rb": r["roundabouts"], "du": r["dual"], "u": cpage(k), "ru": f"{k}-driving-test-routes.html"})
    return out


def finder():
    C = centres(); pc = lambda v, u="%": "n/a" if v is None else f"{v:g}{u}"
    rows = [(f'<a href="{c["u"]}">{e(c["n"])}</a>', c["reg"], pc(c["p"]), pc(c["f"]), pc(c["a"]), pc(c["w"], " wks"), str(c["rb"]), f'{c["du"]:g} mi', f'<a href="{c["ru"]}">Roads</a>') for c in sorted(C, key=lambda c: -c["p"])]
    hi = max(C, key=lambda c: c["p"]); lo = min(C, key=lambda c: c["p"]); sw = min((c for c in C if c["w"] is not None), key=lambda c: c["w"])
    body = (f'<form class="tool" id="finder"><label for="pc">Your postcode, or just the first half</label><input type="text" id="pc" name="pc" autocomplete="postal-code" placeholder="M14 5 or B23" required/> <button class="btn" type="submit">Find test centres</button>'
            f'<p class="note" style="margin:10px 0 0">Covers M, BL, OL, SK, WN, WA and B postcodes. Your postcode is worked out in your browser and is not sent anywhere.</p><div class="res" id="fout" aria-live="polite"></div></form>'
            + kp([(str(len(C)), "test centres compared"), (pc(hi["p"]), f"highest pass rate ({e(hi['n'])})"), (pc(lo["p"]), f"lowest ({e(lo['n'])})"), (pc(NP), f"Great Britain, {Y}")])
            + f'<h2>All {len(C)} test centres compared</h2>' + tbl(["Test centre", "Region", f"Pass rate {Y}", "First attempts", "Automatic", f"Median wait ({e(WMO)})", "Roundabouts within a mile", "Dual carriageway within a mile", "Road guide"], rows,
                                                                   "Pass rates and waits: DVSA. Roundabouts and dual carriageway: OS Open Roads, counted within one mile of the centre.")
            + '<h2>How to choose a test centre</h2><ul><li><b>Start with the nearest.</b> You can have lessons on the roads around it, and every test starts and finishes there.</li>'
              '<li><b>Use pass rates with care.</b> A centre\'s pass rate depends on who takes tests there as well as on its roads. Nobody passes because of the centre alone.</li>'
              f'<li><b>Check the wait.</b> In {e(WMO)} the shortest median wait among these centres was {pc(sw["w"], " weeks")} at {e(sw["n"])}. Waits change every month.</li>'
              '<li><b>Look at the roads.</b> A centre with several roundabouts and dual carriageway nearby will usually test them, so practise them first.</li></ul>'
              '<p>DVSA does not publish test routes. The road guides list every named road around each centre.</p>'
            + cards([("greater-manchester-roads-for-learners.html", "Greater Manchester", "Roads for learners", "Roundabouts and dual carriageway near 763 places."), ("birmingham-roads-for-learners.html", "Birmingham", "Roads for learners", "The same counts for 140 Birmingham places."),
                     (CHECK, "Lessons", "Progress checklist", "The 27 DVSA skills to tick off before test day.")]) + src(["dvsa", "os", "steps"]))
    faqs = [("Which driving test centre is nearest to me?", "Enter your postcode above. The tool ranks the 14 Greater Manchester and Birmingham centres by straight-line distance and shows each one's DVSA pass rate and waiting time."),
            ("Which test centre has the highest pass rate?", f"Of these 14 centres, {hi['n']} had the highest pass rate in {Y} at {pc(hi['p'])}, and {lo['n']} the lowest at {pc(lo['p'])} (DVSA). The Great Britain figure was {pc(NP)}."),
            ("Should I pick the test centre with the highest pass rate?", "Usually not if it is far away. Most learners do better at the centre whose roads they have practised on."),
            ("Can I take my test at any centre?", "Yes. You choose the centre when you book on GOV.UK, and you can change it later."),
            ("Is my postcode stored?", "No. The lookup runs in your browser using Ordnance Survey open data. Nothing is sent to us.")]
    data = "<script>window.DSQ_CENTRES=" + json.dumps(C, separators=(",", ":")) + ";</script>"
    page(FINDER, "Driving Test Centre Finder: Nearest, Pass Rate and Wait", f"Free tool: enter your postcode to rank {len(C)} Greater Manchester and Birmingham driving test centres by distance, DVSA pass rate and waiting time.",
         "Test centre finder", "Which driving test centre should I pick?", f"Enter your postcode to rank {len(C)} test centres by distance, pass rate and waiting time.", data + body, faqs,
         extra=[{"@context": "https://schema.org", "@type": "WebApplication", "name": "Driving test centre finder", "url": f"{SITE}/{FINDER}", "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any",
                 "offers": {"@type": "Offer", "price": "0", "priceCurrency": "GBP"}, "provider": {"@type": "Organization", "name": "DriveSQ", "url": SITE}}], scripts=["dsq-sectors.js"])


# ───────────────────────── learning to drive at 17 (printable) ─────────────────────────
def guide():
    steps = [("Check you can start", "You can apply for a provisional licence at 15 years and 9 months and usually start driving a car at 17. You must be able to read a number plate from 20 metres, with glasses or contact lenses if you need them."),
             ("Get your provisional licence", "£34 online or £43 by post, from GOV.UK. You need it before any lesson, practice or test."),
             ("Start lessons and practice", "There is no minimum number of lessons. An instructor must show a green badge (qualified) or a pink badge (trainee). You can also practise with family or friends who are over 21 and have held a full licence for 3 years. The car needs L plates and insurance that covers you."),
             ("Pass the theory test", "£23. 50 multiple-choice questions (43 to pass) and 14 hazard perception clips (44 out of 75 to pass). The pass lasts 2 years."),
             ("Pass the driving test", "£62 on weekdays, £75 in the evening, at weekends and on bank holidays. You must have passed your theory test before you can book."),
             ("After you pass", "You can drive straight away, with insurance that covers you driving alone. Pass Plus is an optional extra course.")]
    fees = [("Provisional licence", "£34 online (£43 by post)", "Once"), ("Theory test", "£23", "Each attempt"), ("Driving test", "£62 weekdays; £75 evenings, weekends and bank holidays", "Each attempt"),
            ("Lessons", "Set by each instructor. There is no minimum or maximum price.", "Write yours here: ____ hours × £____"), ("Learner insurance for private practice", "Varies by insurer", "Only if you practise outside lessons")]
    rules = ["A learner must always be supervised and the car must show L plates.", "Learners can drive on a motorway only with an approved driving instructor in a car with dual controls, never with family or friends.",
             "A supervising driver must not use a mobile phone.", "Driving without the right supervision can mean a fine of up to £1,000 and up to 6 penalty points on a provisional licence.", "Speed limits for learners in England, Scotland and Wales are the same as for everyone else."]
    body = ('<p class="np"><button class="btn" type="button" data-print>Print this page</button> <a class="btn g" href="downloads/learning-to-drive-guide.pdf">Download the PDF</a></p>'
            + kp([("15 yrs 9 mths", "apply for a provisional"), ("17", "start driving a car"), ("£34", "provisional licence online"), ("£23", "theory test"), ("£62 / £75", "driving test")])
            + '<h2>The six steps</h2><ol class="steps">' + "".join(f"<li><b>{e(a)}</b>{e(b)}</li>" for a, b in steps) + "</ol>"
            + "<h2>What it costs</h2>" + tbl(["Item", "Cost", "How often"], [tuple(map(e, r)) for r in fees], "Official fees are set by DVSA and DVLA and are the same everywhere in Great Britain.")
            + "<h2>Rules every learner should know</h2><ul>" + "".join(f"<li>{e(r)}</li>" for r in rules) + "</ul>"
            + f'<h2 class="np">For schools, sixth forms and colleges</h2><div class="np"><p>This page is free to print, copy into a newsletter or link to from a student or careers page. It contains official steps and fees only, with no prices or offers from us. You do not need to ask permission.</p>'
              f'<p>To link to it, use: <code>{SITE}/{GUIDE}</code>. If a fee changes we update this page and the PDF.</p>'
            + cards([(CHECK, "For students", "Progress checklist", "The 27 skills DVSA says a learner needs."), (THUB, "For students", "Free theory practice", "Questions by topic with answers and reasons."), (FINDER, "For students", "Test centre finder", "Nearest centres with DVSA pass rates.")]) + "</div>"
            + src(["steps", "prov", "lessons", "theory", "cost", "eyes"]))
    faqs = [("How old do you have to be to learn to drive?", "You can apply for a provisional licence at 15 years and 9 months and usually start driving a car at 17."),
            ("How much does it cost to get a licence, before lessons?", "£34 for a provisional licence online, £23 for the theory test and £62 for a weekday driving test: £119 in official fees if you pass each first time."),
            ("How many driving lessons do I need?", "There is no minimum. GOV.UK says it depends on how quickly you learn."),
            ("Can my parents teach me to drive?", "Yes, if the person supervising is over 21, has held a full licence for the type of car for 3 years, and the car is insured for you and shows L plates. They cannot take you on a motorway."),
            ("Can schools use this guide?", "Yes. It is free to print, copy or link to, and contains official steps and fees only.")]
    page(GUIDE, "Learning to Drive at 17: Printable Step-by-Step Guide", "A free one-page guide to learning to drive at 17: the six steps, official fees and the rules, from GOV.UK. Free for schools and colleges to print or link.",
         "Learning to drive at 17", "Learning to drive at 17: the steps and the costs", "One page, official facts only. Free to print, copy or link to.", body, faqs, cta=False,
         extra=[{"@context": "https://schema.org", "@type": "HowTo", "name": "How to learn to drive a car in Great Britain", "step": [{"@type": "HowToStep", "position": i + 1, "name": a, "text": b} for i, (a, b) in enumerate(steps)]}])


# ───────────────────────── progress checklist ─────────────────────────
SKILLS = [("The basics", [(1, "Legal responsibilities", "Health, eyesight, drink, drugs, tiredness, phones; tax, MOT and insurance."), (2, "Safety checks", "Fuel, lights, oil, water, electrics and tyres before you set off."),
                           (3, "Cockpit checks", "Doors, seat, steering, seat belt and mirrors, in the right order."), (4, "Security", "Your own safety and the car's: where you park and what you leave on show.")]),
          ("Control and positioning", [(5, "Controls and instruments", "Using every control without looking down, and reading the instrument panel."), (6, "Moving away and stopping", "On the level, on a hill, at an angle and straight ahead."), (7, "Safe positioning", "Where the car sits in the road and in lanes.")]),
          ("Observations, signalling and planning", [(8, "Mirrors: vision and use", "Checking mirrors in good time and acting on what you see."), (9, "Signals", "Clear, well-timed signals that do not mislead."), (10, "Anticipation and planning", "Reading the road ahead and what others may do."),
                                                     (11, "Use of speed", "The right speed for the road, the limit and the conditions."), (12, "Other traffic", "Meeting, crossing and overtaking other vehicles safely."), (13, "Fuel-efficient driving", "Smooth driving that saves fuel.")]),
          ("Junctions, roundabouts and crossings", [(14, "Junctions", "Turning and emerging at every kind of junction."), (15, "Roundabouts", "Approach, lane choice, signals and exits, including mini-roundabouts."), (16, "Pedestrian crossings", "Each type of crossing and who has priority.")]),
          ("Manoeuvres", [(17, "Reversing", "Reversing slowly and under control, with all-round observation."), (18, "Turning the car around", "Choosing a safe method and place."), (19, "Parking", "Parallel parking and bay parking, forwards and in reverse."), (20, "Emergency stop", "Stopping quickly and under control.")]),
          ("Road types", [(21, "Country roads", "Bends, narrow lanes, hidden entrances and slow or large vehicles."), (22, "Dual carriageways", "Joining, leaving, lane changes and higher speeds."), (23, "Motorways", "Only with an approved driving instructor in a dual-control car.")]),
          ("Driving conditions", [(24, "Driving in the dark", "Using lights properly and judging speed and distance at night."), (25, "Weather conditions", "Rain, fog, ice, wind and bright sun."), (26, "Passengers and loads", "How people and luggage change the way the car handles.")]),
          ("Following routes", [(27, "Independent driving and using a sat nav", "Following signs or a sat nav while still driving safely.")])]
LEVELS = [("Introduced", "You have been shown the skill and can follow instructions."), ("Helped", "You are improving but still need some help."), ("Prompted", "You sometimes need a prompt, especially somewhere new."),
          ("Independent", "You do it consistently and confidently without help."), ("Reflection", "You can explain what you would do differently and why it makes you safer.")]


def checklist():
    rows = ""
    for g, sk in SKILLS:
        rows += f'<tr><th colspan="2">{e(g)}</th></tr>'
        for n, name, about in sk:
            rows += (f'<tr data-s="{n}"><td><b>{n}. {e(name)}</b><br/><span class="note">{e(about)}</span></td><td><div class="lv" role="radiogroup" aria-label="{e(name)}">'
                     + "".join(f'<label><input type="radio" name="s{n}" value="{i + 1}"/><span>{lv}</span></label>' for i, (lv, _) in enumerate(LEVELS)) + "</div></td></tr>")
    body = ('<p class="np"><button class="btn" type="button" data-print>Print this page</button> <a class="btn g" href="downloads/learner-driver-progress-checklist.pdf">Download a blank PDF</a> <button class="btn g" type="button" id="reset">Clear my levels</button></p>'
            '<p>DVSA\'s driver\'s record lists 27 skills in 8 groups, each marked at one of 5 levels. Instructors use it to track lessons. This page lets you keep your own copy: tap the level you and your instructor agree on after each lesson. It is saved on this device only.</p>'
            '<div class="np"><div class="bar"><i id="pbar"></i></div><p class="note" id="ptxt" aria-live="polite"></p></div>'
            "<h2>The five levels</h2>" + tbl(["Level", "What it means"], [(f"<b>{a}</b>", e(b)) for a, b in LEVELS])
            + f'<h2>The 27 skills</h2><div class="tw"><table class="sk" id="skills">{rows}</table></div>'
              '<p class="note">Skill names, groups and levels are from DVSA\'s driver\'s record (Open Government Licence v3.0). The one-line descriptions are DriveSQ\'s summaries. Fill it in after a lesson, never while you or your supervisor are driving.</p>'
              "<h2>How to use it</h2><ul><li><b>After each lesson</b>, ask your instructor which level you reached on the skills you covered.</li><li><b>Before private practice</b>, show your supervising driver which skills are still at Introduced or Helped.</li>"
              "<li><b>Before booking a test</b>, aim for Independent on every skill. Skill 23, motorways, is not part of the driving test.</li><li><b>Log private practice too.</b> DVSA has a separate form for practice with family or friends.</li></ul>"
            + cards([(FINDER, "Next step", "Test centre finder", "Nearest centres with pass rates and waits."), (THUB, "Theory", "Free theory practice", "Questions by topic with answers."), ("show-me-tell-me-questions-trainer.html", "Test day", "Show me, tell me trainer", "The vehicle safety questions."),
                     ("driving-test-fault-counter.html", "Mock test", "Would I have passed?", "Count faults the way an examiner does.")]) + src(["record", "private", "lessons"]))
    faqs = [("What is the DVSA driver's record?", "A form from DVSA that tracks a learner's progress against 27 driving skills in 8 groups, each at one of 5 levels from Introduced to Reflection."),
            ("How many skills do I need before my driving test?", "Aim to be at Independent on every skill your test can include. Motorway driving, skill 23, is not part of the test."),
            ("Is my progress saved?", "Yes, in your browser on this device only. Nothing is sent to us, and clearing your browser data removes it."),
            ("Can I print the checklist?", "Yes. Use the print button to print your current levels, or download the blank PDF.")]
    page(CHECK, "Learner Driver Progress Checklist: 27 DVSA Skills", "Free learner driver checklist: the 27 skills and 5 levels from DVSA's driver's record. Track your progress in your browser or print it.",
         "Progress checklist", "Learner driver progress checklist", "The 27 skills DVSA says you need, with five levels. Track them here or print the page.", body, faqs,
         extra=[{"@context": "https://schema.org", "@type": "WebApplication", "name": "Learner driver progress checklist", "url": f"{SITE}/{CHECK}", "applicationCategory": "EducationalApplication", "operatingSystem": "Any",
                 "offers": {"@type": "Offer", "price": "0", "priceCurrency": "GBP"}, "provider": {"@type": "Organization", "name": "DriveSQ", "url": SITE}}])


# ───────────────────────── hub ─────────────────────────
def hub():
    ex = [(f, k, t, d) for f, k, t, d in [("show-me-tell-me-questions-trainer.html", "Test day", "Show me, tell me trainer", "The vehicle safety questions asked on the driving test."), ("driving-test-fault-counter.html", "Mock test", "Would I have passed?", "Count driving faults the way an examiner does."),
                                         ("learner-driver-age-checker.html", "Getting started", "When can I start driving?", "Your dates for a provisional licence and first lesson."), ("cockpit-drill-checklist.html", "First lesson", "Cockpit drill checklist", "The checks before you start the engine."),
                                         ("which-lights-should-i-use.html", "Rules", "Which lights should I use?", "Dipped, main beam and fog lights."), ("passing-distance-guide.html", "Rules", "Passing distance guide", "How much room to give cyclists and horses."),
                                         ("manual-or-automatic-decider.html", "Choosing", "Manual or automatic?", "Which licence suits you."), ("greater-manchester-roads-for-learners.html", "Data", "Greater Manchester roads for learners", "Roundabouts and dual carriageway near 763 places."),
                                         ("birmingham-roads-for-learners.html", "Data", "Birmingham roads for learners", "The same counts for 140 Birmingham places.")] if os.path.exists(os.path.join(HERE, f))]
    L = LC
    body = ('<div class="lcband"><b>Free for every learner.</b> DriveSQ gives its students, and anyone else learning to drive, free learning resources: theory practice, hazard perception, road signs, calculators and guides. No account, no sign-up, nothing to pay.</div>'
            '<div class="lcband" style="background:#141414;border-color:#141414;color:#fff"><b>New: the DriveSQ Theory Pack app.</b> Every question in one place, with timed mock tests, 14 hazard perception clips, road signs, sound effects, streaks and a readiness score. It is free, needs no account and works offline once opened. <a href="/sq-theory/" style="display:inline-block;margin-top:10px;background:#D10A11;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:700">Open DriveSQ Theory Pack</a></div>'
            '<h2>Your progress</h2><div id="lcprog"></div><h2>Theory test tools</h2>' + cards(L["tools"]) + "<h2>Driving lessons and the driving test</h2>"
            + cards([(CHECK, "Lessons", "Progress checklist", "The 27 skills and 5 levels from DVSA's driver's record, saved in your browser."), (FINDER, "Test", "Driving test centre finder", "Rank 14 centres by distance, DVSA pass rate and wait.")] + ex[:4])
            + "<h2>Highway Code reference, with official pictures</h2>" + cards(L["ref"]) + "<h2>Planning and test day</h2>" + cards(L["plan"] + [(GUIDE, "Schools and parents", "Learning to drive at 17", "One printable page: the six steps, official fees and the rules.")])
            + "<h2>More free tools</h2>" + cards(ex[4:]) + '<h2>A four-week theory plan</h2><ol class="steps"><li><b>Week 1: learn</b>Read the reference pages and do 20 flashcards a day.</li><li><b>Week 2: practise by topic</b>One topic quiz a day; repeat your two weakest topics.</li>'
              '<li><b>Week 3: signs and hazards</b>Road signs trainer until every sign is known, and hazard perception practice every other day.</li><li><b>Week 4: mock tests</b>A timed mock test a day. Book when you score 46 or more, three times in a row.</li></ol>'
              '<h2>Who the Learning Centre is for</h2><ul><li><b>DriveSQ learners</b>: use it between lessons. Your instructor can point you to the right page.</li><li><b>Learners</b> at any driving school, or learning with family.</li><li><b>Parents</b> supervising private practice.</li><li><b>Schools, sixth forms and colleges</b>: everything here is free to print or link to.</li>'
              '<li><b>Driving instructors</b>: use the checklist, signs trainer and theory pages with your own pupils.</li></ul><p class="note">Nothing here needs an account. Your progress is saved in your browser on this device and is never sent to us.</p>' + src(["steps", "record", "theory", "hc", "dvsa"]))
    page(HUB, "DriveSQ Learning Centre: Free Theory and Driving Tools", "Free learning centre for learner drivers: theory questions, flashcards, hazard perception practice, road signs trainer, calculators and guides. No sign-up.",
         "Learning Centre", "DriveSQ Learning Centre", "Free theory practice, hazard perception, road signs, calculators and guides for every learner driver. No account needed.", body,
         [("Is the DriveSQ Learning Centre free?", "Yes. Every tool and guide is free, with no account and no sign-up."), ("Do I have to be a DriveSQ student to use it?", "No. DriveSQ students use it between lessons, and it is open to any learner, parent, school or instructor."),
          ("What is in the Learning Centre?", f"Theory questions in 8 topics, timed mock tests, flashcards, hazard perception practice, a road signs trainer with {L['nsigns']} official signs, a stopping distance calculator, a lesson cost calculator, Highway Code reference pages and test day guides."),
          ("Is my progress saved?", "Yes, in your browser on the device you use. It is not sent to DriveSQ."), ("Can schools link to or print the resources?", "Yes. You do not need to ask permission.")],
         extra=[{"@context": "https://schema.org", "@type": "CollectionPage", "name": "DriveSQ Learning Centre", "isAccessibleForFree": True, "provider": {"@type": "Organization", "name": "DriveSQ", "url": SITE},
                 "hasPart": [{"@type": "LearningResource", "name": t, "url": f"{SITE}/{f}"} for f, k, t, d in L["tools"] + L["ref"] + L["plan"]]}], scripts=("dsq-learning.js?v=" + TODAY.replace("-", ""),))


def link_in():
    """the Learning Centre strip on every public page: canonical, indexable, with a footer (idempotent; run after every other generator)"""
    old = re.compile(r"<!-- DSQ-RESOURCES -->.*?<!--/ DSQ-RESOURCES -->\n?", re.S); mark, end = "<!-- DSQ-LC -->", "<!--/ DSQ-LC -->"; cur = re.compile(re.escape(mark) + ".*?" + re.escape(end) + "\n?", re.S)
    st = "display:inline-block;margin:0 8px 8px 0;padding:7px 13px;border:1px solid rgba(209,10,17,.4);border-radius:999px;font-size:.85rem;text-decoration:none;background:#fff;color:#a3080e"
    items = [(HUB, "Learning Centre"), ("sq-theory/", "DriveSQ Theory Pack app"), (THUB, "Theory questions"), ("hazard-perception-practice.html", "Hazard perception practice"), ("road-signs-trainer.html", "Road signs trainer"), ("stopping-distance-calculator.html", "Stopping distances"),
             ("theory-test-flashcards.html", "Flashcards"), (FINDER, "Test centre finder"), (CHECK, "Progress checklist")]
    blk = (mark + '<aside aria-label="DriveSQ Learning Centre" style="background:#fff7e6;border-top:1px solid #f1d9a6;border-bottom:1px solid #f1d9a6;color:#141414"><div style="max-width:1100px;margin:0 auto;padding:20px 16px 12px">'
           '<b style="display:block;margin-bottom:4px;font-size:1.02rem">Free DriveSQ Learning Centre</b><p style="margin:0 0 12px;font-size:.92rem">DriveSQ gives every student free learning resources: theory practice, hazard perception, road signs and more. No sign-up.</p>'
           + "".join(f'<a href="/{a}" style="{st}">{b}</a>' for a, b in items) + "</div></aside>" + end)
    n = 0
    for p in sorted(glob.glob(os.path.join(HERE, "*.html"))):
        f = os.path.basename(p)
        if f in PAGES: continue
        h = open(p, encoding="utf-8", errors="ignore").read()
        if 'rel="canonical"' not in h or re.search(r'name="robots"[^>]*noindex', h): continue
        anchor = "<footer" if "<footer" in h else "</body>"
        new = cur.sub("", old.sub("", h)).replace(anchor, blk + "\n" + anchor, 1)
        if new != h: open(p, "w", encoding="utf-8").write(new)
        n += 1
    import generate_lc_promo
    print("Learning Centre box:", generate_lc_promo.apply(set(PAGES)))
    return n


def main():
    global LC
    import generate_learning
    LC = generate_learning.build(sys.modules[__name__])
    hub(); theory_hub(); finder(); guide(); checklist()
    for f, h in PAGES.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    open(os.path.join(HERE, "dsq-resources.css"), "w").write(CSS); open(os.path.join(HERE, "dsq-resources.js"), "w").write(JS)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in PAGES:
        loc = f"<loc>{SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    loc = f"<loc>{SITE}/sq-theory/</loc>"   # the DriveSQ Theory Pack app (built by tools/build_sq_theory.py)
    x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(PAGES), "Learning Centre pages | linked from", link_in(), "other pages")


if __name__ == "__main__":
    main()
