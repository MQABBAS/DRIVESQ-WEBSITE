#!/bin/sh
# New options and weekly shares tests (engine_algo.mts) against the in-memory mock database. Own temp dir, no network.
set -e
D=$(cd "$(dirname "$0")" && pwd); R=$(cd "$D/../../.." && pwd); T=${TMPDIR:-/tmp}/wa_algo_test; mkdir -p "$T"
python3 - "$R" "$D" "$T" <<'PY'
import re,sys
R,D,T=sys.argv[1:4]
s=open(R+'/supabase/functions/whatsapp/index.ts',encoding='utf-8').read()
s=re.sub(r'^import .*$','',s,flags=re.M).replace('serve(async (req) => {','globalThis.__h = (async (req) => {',1)
open(T+'/fn2.ts','w').write(open(D+'/shim.ts').read()+s)
t=open(D+'/engine_algo.mts').read().replace('__FN2__',T+'/fn2.ts').replace('__ROOT__',R)
open(T+'/engine_algo.mts','w').write(t)
PY
cd "$T" && node --experimental-strip-types engine_algo.mts 2>&1 | grep -v "Warning\|trace-warnings"
