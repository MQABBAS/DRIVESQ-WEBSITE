#!/bin/sh
# Tests the instructor-login function against an in-memory mock database (no network).
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); T=${TMPDIR:-/tmp}/instructor_login_test; mkdir -p "$T"
python3 - "$R" "$T" <<'PY'
import re,sys
R,T=sys.argv[1:3]
s=open(R+'/supabase/functions/instructor-login/index.ts',encoding='utf-8').read()
s=re.sub(r'^import .*$','',s,flags=re.M).replace('export async function','async function').replace('export function','function')
mock='''
globalThis.Deno={env:{get:(k)=>({SUPABASE_SERVICE_ROLE_KEY:"svc",SUPABASE_ANON_KEY:"anon"})[k]}};
globalThis.USERS=[];globalThis.AUTHFAIL=false;globalThis.TOKENS={};
const serve=()=>{};
globalThis.DB={instructors:[],instructor_credentials:[],instructor_secrets:[],instructor_login_attempts:[]};let SEQ=1;
const KEYS={instructor_credentials:"instructor_id",instructor_secrets:"instructor_id"};
const createClient=()=>({auth:{
 getUser:async(t)=>TOKENS[t]?{data:{user:{app_metadata:TOKENS[t]}},error:null}:{data:{},error:{message:"bad token"}},
 signInWithPassword:async({email,password})=>{if(AUTHFAIL)return{data:{},error:{message:"auth down"}};const u=USERS.find(x=>x.email===email&&x.password===password);return u?{data:{session:{access_token:"at."+email,refresh_token:"rt",expires_in:3600}},error:null}:{data:{},error:{message:"Invalid login credentials"}}},
 admin:{createUser:async(o)=>{if(USERS.some(x=>x.email===o.email))return{error:{message:"already registered"}};USERS.push({id:"u"+USERS.length,...o});return{data:{},error:null}},
  listUsers:async()=>({data:{users:USERS},error:null}),updateUserById:async(id,o)=>{Object.assign(USERS.find(x=>x.id===id),o);return{error:null}}}},from:(t)=>{const st={f:[],op:"select",rows:null,patch:null,ret:false};
 const m=r=>st.f.every(([k,o,v])=>o==="eq"?String(r[k])===String(v):String(r[k])>=String(v));
 const run=()=>{const tb=DB[t];if(!tb)return{data:null,error:{message:"missing"}};
  if(st.op==="insert"){const out=st.rows.map(r=>{const n={id:"id"+(SEQ++),at:new Date().toISOString(),...r};tb.push(n);return n});return{data:st.ret?out:null,error:null}}
  if(st.op==="upsert"){st.rows.forEach(r=>{const k=KEYS[t],i=tb.findIndex(x=>String(x[k])===String(r[k]));if(i>-1)Object.assign(tb[i],r);else tb.push({...r})});return{data:null,error:null}}
  if(st.op==="update"){tb.filter(m).forEach(r=>Object.assign(r,st.patch));return{data:null,error:null}}
  if(st.op==="delete"){DB[t]=tb.filter(r=>!m(r));return{data:null,error:null}}
  return{data:tb.filter(m),error:null}};
 const o={select:()=>{if(st.op==="insert")st.ret=true;return o},eq:(k,v)=>{st.f.push([k,"eq",v]);return o},gte:(k,v)=>{st.f.push([k,"gte",v]);return o},insert:r=>{st.op="insert";st.rows=r;return o},upsert:r=>{st.op="upsert";st.rows=r;return o},update:p=>{st.op="update";st.patch=p;return o},delete:()=>{st.op="delete";return o},
  maybeSingle:async()=>{const r=run();return{data:(r.data||[])[0]||null,error:r.error}},then:(a,b)=>Promise.resolve(run()).then(a,b)};return o}});
'''
t=open(R+'/tools/tests/instructor_login_test.mts').read()
open(T+'/fn.ts','w').write(mock+s)
open(T+'/t.mts','w').write(t.replace('__FN__',T+'/fn.ts'))
PY
cd "$T" && node --experimental-strip-types t.mts 2>&1 | grep -v "Warning\|trace-warnings"
