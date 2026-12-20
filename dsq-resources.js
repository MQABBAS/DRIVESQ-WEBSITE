/* DriveSQ free learner resources: theory question reveal, test centre finder, progress checklist. Nothing typed here is sent anywhere. */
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
