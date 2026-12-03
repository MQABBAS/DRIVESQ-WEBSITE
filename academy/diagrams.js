/* DriveSQ Academy: animated diagrams (SVG + SMIL), drawn by DriveSQ. Top-down views, driving on the left. */
(function(){
'use strict';
var E=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
/* ---------- diagram building blocks (top-down, drive on the left) ---------- */
var ROAD='#3a3f45',LINE='#e8e8e8';
function car(path,dur,o){o=o||{};var kp=o.kp?' keyPoints="'+o.kp+'" keyTimes="'+o.kt+'" calcMode="linear"':'';
  var ind=o.sig?'<circle cx="15" cy="-6.5" r="2.4" fill="#F5A623"><animate attributeName="opacity" values="1;0;1" dur=".6s" repeatCount="indefinite"/></circle>':'';
  return '<g><g transform="scale('+(o.s||1)+')"><rect x="-17" y="-8" width="34" height="16" rx="5" fill="'+(o.c||'#F5C518')+'"/><rect x="3" y="-6" width="9" height="12" rx="2" fill="#1b1b1b" opacity=".75"/>'+ind+'</g>'+
    '<animateMotion dur="'+dur+'s" repeatCount="indefinite" rotate="'+(o.rev?'auto-reverse':'auto')+'" path="'+path+'"'+kp+'/></g>';}
function txt(x,y,t,o){o=o||{};return '<text x="'+x+'" y="'+y+'" fill="'+(o.c||'#fff')+'" font-size="'+(o.s||9)+'" font-family="Inter,Arial,sans-serif" font-weight="700" text-anchor="'+(o.a||'middle')+'">'+E(t)+'</text>';}
function svg(inner){return '<svg viewBox="0 0 300 220" role="img" aria-hidden="true"><rect width="300" height="220" fill="#23272c"/>'+inner+'</svg>';}

var D={
roundabout:function(){
  return svg('<circle cx="150" cy="110" r="45" fill="none" stroke="'+ROAD+'" stroke-width="30"/>'+
  '<rect x="135" y="140" width="30" height="80" fill="'+ROAD+'"/><rect x="0" y="95" width="120" height="30" fill="'+ROAD+'"/><rect x="180" y="95" width="120" height="30" fill="'+ROAD+'"/><rect x="135" y="0" width="30" height="80" fill="'+ROAD+'"/>'+
  '<circle cx="150" cy="110" r="29" fill="#2f6b3a"/><line x1="135" y1="172" x2="165" y2="172" stroke="'+LINE+'" stroke-width="2" stroke-dasharray="4 3"/>'+
  txt(150,112,'Centre',{s:8,c:'#cfe8d3'})+
  car('M195,110 A45,45 0 0 1 150,155 A45,45 0 0 1 105,110 L-40,110',10,{c:'#9aa3ad',s:.85,kp:'0;1;1',kt:'0;0.6;1'})+
  car('M150,215 L150,155 A45,45 0 0 1 105,110 L-40,110',10,{kp:'0;0.19;0.19;1',kt:'0;0.15;0.4;1',sig:true})+
  txt(222,70,'Give way to traffic',{s:8.5,c:'#F5C518'})+txt(222,81,'from your right',{s:8.5,c:'#F5C518'})+txt(150,214,'You',{s:8,a:'middle',c:'#ccc'}));
},
junction:function(){
  return svg('<rect x="0" y="62" width="300" height="56" fill="'+ROAD+'"/><rect x="132" y="118" width="40" height="102" fill="'+ROAD+'"/>'+
  '<line x1="0" y1="90" x2="300" y2="90" stroke="'+LINE+'" stroke-width="1.5" stroke-dasharray="8 6"/><line x1="132" y1="124" x2="172" y2="124" stroke="'+LINE+'" stroke-width="3"/>'+
  car('M290,104 L-40,104',8,{c:'#9aa3ad',s:.85})+
  car('M158,215 L158,128 C158,108 170,80 200,76 L290,76',8,{kp:'0;0.32;0.32;1',kt:'0;0.3;0.66;1',sig:true})+
  txt(228,48,'Give way to traffic',{s:8.5,c:'#F5C518'})+txt(228,59,'from both directions',{s:8.5,c:'#F5C518'})+txt(100,150,'Stop. Look. Then go.',{s:8.5,c:'#fff'}));
},
parallel:function(){
  return svg('<rect x="0" y="0" width="300" height="38" fill="#4b5560"/><rect x="0" y="38" width="300" height="130" fill="'+ROAD+'"/><line x1="0" y1="108" x2="300" y2="108" stroke="'+LINE+'" stroke-width="1.5" stroke-dasharray="8 6"/>'+
  '<g transform="translate(70,55)"><rect x="-22" y="-8" width="44" height="16" rx="5" fill="#8a2b2b"/></g><g transform="translate(228,55)"><rect x="-22" y="-8" width="44" height="16" rx="5" fill="#8a2b2b"/></g>'+
  car('M232,86 L196,86 C150,86 160,56 132,56 L116,56',9,{rev:true,sig:true,kp:'0;0;1',kt:'0;.2;1'})+
  txt(150,24,'Kerb',{s:8.5,c:'#ddd'})+txt(150,140,'Reverse in slowly. Look all round.',{s:9,c:'#F5C518'}));
},
bay:function(){
  return svg('<rect x="0" y="0" width="300" height="220" fill="'+ROAD+'"/><g stroke="'+LINE+'" stroke-width="1.5"><line x1="60" y1="120" x2="60" y2="215"/><line x1="105" y1="120" x2="105" y2="215"/><line x1="150" y1="120" x2="150" y2="215"/><line x1="195" y1="120" x2="195" y2="215"/></g>'+
  '<g transform="translate(82,172) rotate(-90)"><rect x="-17" y="-8" width="34" height="16" rx="5" fill="#8a2b2b"/></g><g transform="translate(172,172) rotate(-90)"><rect x="-17" y="-8" width="34" height="16" rx="5" fill="#8a2b2b"/></g>'+
  car('M215,92 L150,92 C128,92 127.5,110 127.5,140 L127.5,176',9,{rev:true,sig:true,kp:'0;0;1',kt:'0;.2;1'})+
  txt(150,40,'Your bay',{s:9,c:'#F5C518'})+txt(127,210,'↑',{s:12,c:'#F5C518'}));
},
lanes:function(){
  return svg('<rect x="90" y="0" width="120" height="220" fill="'+ROAD+'"/><line x1="150" y1="0" x2="150" y2="220" stroke="'+LINE+'" stroke-width="1.5" stroke-dasharray="10 8"/><line x1="90" y1="0" x2="90" y2="220" stroke="'+LINE+'" stroke-width="2"/><line x1="210" y1="0" x2="210" y2="220" stroke="'+LINE+'" stroke-width="2"/>'+
  '<g transform="translate(120,92)"><rect x="-13" y="-22" width="26" height="44" rx="4" fill="#6b7280"/></g>'+
  car('M120,215 L120,150 C120,125 180,135 180,100 L180,70 C180,45 120,55 120,10',9,{sig:true})+
  txt(250,70,'Mirrors, signal,',{s:8.5,c:'#F5C518'})+txt(250,81,'blind spot, then move',{s:8.5,c:'#F5C518'})+txt(48,90,'Slow vehicle',{s:8.5,c:'#ddd'})+txt(48,102,'in your lane',{s:8.5,c:'#ddd'}));
},
hill:function(){
  var steps=['Handbrake on. Clutch down. First gear.','Gas up a little. Find the biting point.','Mirrors, then blind spot.','Release the handbrake slowly.','Move off smoothly.'];
  var tx=steps.map(function(t,i){var k=i/5,k2=(i+1)/5;return '<text x="150" y="30" fill="#F5C518" font-size="10" font-weight="700" font-family="Inter,Arial,sans-serif" text-anchor="middle" opacity="0"><animate attributeName="opacity" dur="12s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;'+(k)+';'+(k+0.02)+';'+(k2-0.02)+';'+(k2)+';1"/>'+(i+1)+'. '+E(t)+'</text>';}).join('');
  return svg('<polygon points="0,190 300,110 300,220 0,220" fill="'+ROAD+'"/><line x1="0" y1="190" x2="300" y2="110" stroke="'+LINE+'" stroke-width="2"/>'+tx+
  '<g transform="translate(70,166) rotate(-15.0)"><g><rect x="-26" y="-22" width="52" height="20" rx="6" fill="#F5C518"/><rect x="5" y="-19" width="16" height="12" rx="2" fill="#1b1b1b" opacity=".75"/><circle cx="-14" cy="0" r="6" fill="#111"/><circle cx="14" cy="0" r="6" fill="#111"/>'+
  '<animateTransform attributeName="transform" type="translate" dur="12s" repeatCount="indefinite" values="0 0;0 0;0 0;0 0;0 0;110 0;110 0" keyTimes="0;0.6;0.8;0.8;0.8;0.95;1"/></g></g>');
}};



/* --- more diagrams --- */
D.stopping=function(){
  var rows=[[20,6,6],[30,9,14],[40,12,24],[50,15,38],[60,18,55],[70,21,75]],y=22,out='';
  rows.forEach(function(r,i){var t=r[1]*2.2,b=r[2]*2.2,yy=y+i*30;
    out+=txt(40,yy+11,r[0]+' mph',{s:8,a:'end',c:'#cbd5e1'})+'<rect x="46" y="'+yy+'" width="0" height="14" fill="#F5C518"><animate attributeName="width" from="0" to="'+t+'" dur="1.2s" begin="'+(i*0.25)+'s" fill="freeze"/></rect>'+
    '<rect x="'+(46+t)+'" y="'+yy+'" width="0" height="14" fill="#e11d2e"><animate attributeName="width" from="0" to="'+b+'" dur="1.2s" begin="'+(i*0.25+0.6)+'s" fill="freeze"/></rect>'+txt(50+t+b,yy+11,(r[1]+r[2])+' m',{s:8,a:'start',c:'#fff'});});
  return svg(out+'<rect x="32" y="204" width="8" height="8" fill="#F5C518"/>'+txt(44,211,'Thinking distance',{s:7.5,a:'start',c:'#cbd5e1'})+'<rect x="130" y="204" width="8" height="8" fill="#e11d2e"/>'+txt(142,211,'Braking distance',{s:7.5,a:'start',c:'#cbd5e1'}));};
D.twosecond=function(){
  return svg('<rect x="0" y="70" width="300" height="80" fill="'+ROAD+'"/><line x1="0" y1="110" x2="300" y2="110" stroke="'+LINE+'" stroke-width="1.5" stroke-dasharray="10 8"/><line x1="0" y1="120" x2="300" y2="120" stroke="transparent"/>'+
    '<g transform="translate(220,130)"><rect x="-17" y="-8" width="34" height="16" rx="5" fill="#9aa3ad"/></g>'+
    '<g transform="translate(110,130)"><rect x="-17" y="-8" width="34" height="16" rx="5" fill="#F5C518"/></g>'+
    '<line x1="127" y1="148" x2="203" y2="148" stroke="#fff" stroke-width="1.5"/>'+
    '<text x="165" y="168" fill="#fff" font-size="9" font-weight="700" text-anchor="middle" font-family="Arial">Count: only a fool breaks the two-second rule</text>'+
    '<text x="165" y="60" fill="#F5C518" font-size="11" font-weight="700" text-anchor="middle" font-family="Arial">Pick a fixed point. When the car in front passes it, say it.</text>'+
    '<circle cx="165" cy="100" r="0" fill="#e11d2e"><animate attributeName="r" values="0;4;0" dur="3s" repeatCount="indefinite"/></circle>');};
D.zebra=function(){
  var stripes='';for(var i=0;i<7;i++)stripes+='<rect x="'+(112+i*11)+'" y="78" width="7" height="64" fill="#eee"/>';
  return svg('<rect x="0" y="78" width="300" height="64" fill="'+ROAD+'"/>'+stripes+'<line x1="0" y1="110" x2="300" y2="110" stroke="'+LINE+'" stroke-width="1" stroke-dasharray="8 6"/>'+
    '<g><circle r="5" fill="#fbbf24"><animateMotion dur="9s" repeatCount="indefinite" path="M150,50 L150,160" keyPoints="0;0;1;1" keyTimes="0;.4;.7;1" calcMode="linear"/></circle></g>'+
    car('M10,125 L120,125 L150,125 L290,125',9,{kp:'0;.29;.29;.55;1',kt:'0;.38;.72;.85;1',s:.8,sig:false})+
    '<text x="150" y="30" fill="#F5C518" font-size="10" font-weight="700" text-anchor="middle" font-family="Arial">Slow down. Stop for a pedestrian on the crossing.</text>'+
    '<text x="150" y="190" fill="#fff" font-size="9" text-anchor="middle" font-family="Arial">No overtaking in the zig-zag area before a zebra crossing</text>');};
D.motorwayjoin=function(){
  return svg('<rect x="0" y="40" width="300" height="42" fill="'+ROAD+'"/><rect x="0" y="82" width="300" height="42" fill="'+ROAD+'"/><line x1="0" y1="82" x2="300" y2="82" stroke="'+LINE+'" stroke-width="1.5" stroke-dasharray="14 8"/>'+
    '<path d="M-10,168 L110,168 C160,168 185,140 225,114" fill="none" stroke="'+ROAD+'" stroke-width="30" stroke-linecap="butt"/>'+
    car('M20,168 L110,168 C150,168 175,142 205,116 L290,104',9,{c:'#F5C518',sig:true,s:.85})+
    car('M-30,104 L330,104',6,{c:'#9aa3ad',s:.85})+
    '<text x="150" y="26" fill="#F5C518" font-size="10" font-weight="700" text-anchor="middle" font-family="Arial">Match the speed of the traffic on the slip road, then merge</text>');};
D.turnroad=function(){
  return svg('<rect x="0" y="60" width="300" height="100" fill="'+ROAD+'"/><rect x="0" y="52" width="300" height="8" fill="#4b5560"/><rect x="0" y="160" width="300" height="8" fill="#4b5560"/>'+
    car('M90,135 L190,135 C215,135 215,95 190,95 L190,95 C170,95 165,120 100,125 L60,125',12,{sig:true,s:.9})+
    '<text x="150" y="30" fill="#F5C518" font-size="10" font-weight="700" text-anchor="middle" font-family="Arial">Turn in the road: three moves, steer fully, look all round</text>');};


D.tram=function(){
  return svg('<rect x="0" y="60" width="300" height="100" fill="'+ROAD+'"/><line x1="0" y1="96" x2="300" y2="96" stroke="#9ca3af" stroke-width="2"/><line x1="0" y1="106" x2="300" y2="106" stroke="#9ca3af" stroke-width="2"/>'+
    '<rect x="150" y="164" width="60" height="10" fill="#6b7280"/>'+txt(180,185,'Tram stop',{s:8,c:'#d1d5db'})+
    '<g><rect x="-30" y="92" width="90" height="18" rx="5" fill="#f59e0b"/><rect x="-24" y="95" width="14" height="8" fill="#1b1b1b" opacity=".6"/><rect x="-6" y="95" width="14" height="8" fill="#1b1b1b" opacity=".6"/><rect x="12" y="95" width="14" height="8" fill="#1b1b1b" opacity=".6"/><rect x="30" y="95" width="14" height="8" fill="#1b1b1b" opacity=".6"/>'+
    '<animateTransform attributeName="transform" type="translate" dur="9s" repeatCount="indefinite" values="0 0;130 0;130 0;350 0" keyTimes="0;.3;.6;1"/></g>'+
    car('M10,130 L110,130',9,{s:.85,kp:'0;0.6;0.6;1',kt:'0;.4;1;1'})+
    txt(150,38,'Trams run on fixed tracks and cannot swerve',{s:10,c:'#F5C518'})+txt(150,52,'Never stop or park on the tracks',{s:9,c:'#fff'}));};

window.DSQ_DIA=D;window.DSQ_DIA_HELP={car:car,txt:txt,svg:svg,ROAD:ROAD,LINE:LINE};
})();
