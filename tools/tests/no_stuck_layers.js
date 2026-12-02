// The page-wide fade-in and the nav entrance must not leave a finished animation holding the whole page as one big rendering layer
// (that made phones drop the page when scrolling down and back up).
const css=require('fs').readFileSync(__dirname+'/../../dsq-fx.css','utf8');let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const rule=(sel)=>css.split('\n').find(l=>l.includes(sel))||'';
ok(/fxFade \.5s ease backwards/.test(rule('body{animation:fxFade')),'body fade-in uses fill "backwards" (nothing kept after it ends)');
ok(/backwards/.test(rule('nav.s-nav')),'nav entrance uses "backwards"');
ok(/backwards/.test(rule('.fx-in{animation')),'panel entrance uses "backwards"');
ok(!/body\{animation[^}]*(both|forwards)/.test(css),'no page-wide animation keeps its end state');
console.log(f?'FAILED':'ALL PASS');process.exit(f?1:0);
