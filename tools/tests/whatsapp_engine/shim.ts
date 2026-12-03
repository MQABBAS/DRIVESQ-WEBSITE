
const ENV = { WHATSAPP_TOKEN:"tok", WHATSAPP_PHONE_ID:"123", WHATSAPP_VERIFY_TOKEN:"vt", WHATSAPP_APP_SECRET:"sec", EMAIL_ADMIN_KEY:"adm", ANTHROPIC_API_KEY:"sk-test", SUPABASE_URL:"https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY:"svc" };
globalThis.Deno = { env: { get: (k) => ENV[k] } };
globalThis.SEQ = 1; const uid = () => "id" + (globalThis.SEQ++);
globalThis.DB = {};
const T = (n) => (DB[n] = DB[n] || []);
const UNIQ = { auto_assign_jobs: "waiting_id" };
function builder(t) {
  const st = { f: [], op: "select", patch: null, rows: null, order: null, lim: null };
  const match = (r) => st.f.every(([k, o, v]) => o === "in" ? v.map(String).includes(String(r[k])) : o === "eq" ? String(r[k]) === String(v) : o === "neq" ? String(r[k]) !== String(v) : o === "gte" ? String(r[k]) >= String(v) : o === "gt" ? String(r[k]) > String(v) : o === "lt" ? String(r[k]) < String(v) : o === "lte" ? String(r[k]) <= String(v) : o === "is" ? (v === null ? r[k] == null : r[k] === v) : true);
  const run = () => {
    const tbl = T(t);
    if (st.op === "insert" && globalThis.FAIL_INSERT && globalThis.FAIL_INSERT.has(t)) return { data: null, error: { message: "simulated: column does not exist" } };
    if (st.op === "insert") { const out = []; for (const row of st.rows) { const u = UNIQ[t]; if (u && tbl.some((x) => String(x[u]) === String(row[u]))) return { data: null, error: { message: "duplicate key" } }; const r = { id: uid(), created_at: new Date().toISOString(), ...row }; tbl.push(r); out.push(r); } return { data: out, error: null }; }
    if (st.op === "upsert") { const row = st.rows, ex = tbl.find((x) => String(x.key) === String(row.key)); if (ex) { if (!st.ignoreDup) Object.assign(ex, row); } else tbl.push({ id: uid(), ...row }); return { data: [row], error: null }; }
    if (st.op === "delete") { if (globalThis.FAIL_DELETE && globalThis.FAIL_DELETE.has(t)) return { data: null, error: { message: "simulated: delete refused" } }; const hit = tbl.filter(match); hit.forEach((r) => tbl.splice(tbl.indexOf(r), 1)); return { data: hit, error: null }; }
    if (st.op === "update") { const hit = tbl.filter(match); hit.forEach((r) => Object.assign(r, st.patch)); return { data: hit, error: null }; }
    if (globalThis.FAIL_SELECT && globalThis.FAIL_SELECT.has(t)) return { data: null, error: { message: "simulated: timeout" } };
    let rows = tbl.filter(match); if (st.order) rows = rows.sort((a, b) => String(a[st.order]).localeCompare(String(b[st.order]))); if (globalThis.REAL_LIMIT) { if (st.desc) rows = rows.reverse(); if (st.lim) rows = rows.slice(0, st.lim); } if (st.rg) rows = rows.slice(st.rg[0], st.rg[1] + 1); else if (globalThis.MAXROWS && !st.lim) rows = rows.slice(0, globalThis.MAXROWS); if (globalThis.CLONE_SELECT) rows = rows.map((x) => ({ ...x })); return { data: rows, error: null };
  };
  const o = { select: () => o, in: (k, arr) => { st.f.push([k, "in", arr]); return o; }, delete: () => { st.op = "delete"; return o; }, eq: (k, v) => { st.f.push([k, "eq", v]); return o; }, neq: (k, v) => { st.f.push([k, "neq", v]); return o; }, gte: (k, v) => { st.f.push([k, "gte", v]); return o; }, order: (k, op) => { st.order = k; st.desc = !!(op && op.ascending === false); return o; }, limit: (n) => { st.lim = n; return o; }, lt: (k, v) => { st.f.push([k, "lt", v]); return o; }, lte: (k, v) => { st.f.push([k, "lte", v]); return o; }, gt: (k, v) => { st.f.push([k, "gt", v]); return o; }, is: (k, v) => { st.f.push([k, "is", v]); return o; }, range: (a, b) => { st.rg = [a, b]; return o; },
    insert: (rows) => { st.op = "insert"; st.rows = rows; return o; }, upsert: (rows, opt) => { st.op = "upsert"; st.rows = rows; st.ignoreDup = !!(opt && opt.ignoreDuplicates); return o; }, update: (p) => { st.op = "update"; st.patch = p; return o; },
    maybeSingle: async () => { const r = run(); return { data: (r.data || [])[0] || null, error: r.error }; }, single: async () => { const r = run(); return { data: (r.data || [])[0] || null, error: r.error }; },
    then: (res, rej) => (async () => { if (globalThis.DBHOOK) await globalThis.DBHOOK(t, st); return run(); })().then(res, rej) };
  return o;
}
const createClient = () => ({ from: (t) => builder(t) });
const GEO = { "M41AA": [53.4250, -2.4500], "M139AB": [53.4655, -2.2145], "M139AA": [53.4650, -2.2150], "WA31AA": [53.4000, -2.5500], "PR11AA": [53.7600, -2.7000], "M100AA": [53.4800, -2.2400], "M130PG": [53.4600, -2.2200], "M13": [53.4600, -2.2200], "M140AA": [53.4500, -2.2300], "M14": [53.4500, -2.2300], "M200AA": [53.4100, -2.2300], "M20": [53.4100, -2.2300], "M330AA": [53.4250, -2.3200], "M33": [53.4250, -2.3200], "WA140AA": [53.3880, -2.3480], "WA14": [53.3880, -2.3480], "BL10AA": [53.5800, -2.4300], "BL1": [53.5800, -2.4300], "M10AA": [53.4800, -2.2400], "M1": [53.4800, -2.2400], "M220AA": [53.3900, -2.2700], "M22": [53.3900, -2.2700] };
globalThis.CALLS = []; globalThis.FAIL_TEMPLATES = new Set();
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes("postcodes.io")) { const c = decodeURIComponent(u.split("/").pop()).toUpperCase(); const g = GEO[c]; return { ok: true, status: g ? 200 : 404, json: async () => g ? { result: { latitude: g[0], longitude: g[1] } } : { status: 404, result: null } }; }
  if (u.includes("osrm")) throw new Error("no osrm in test");
  if (u.includes("api.anthropic.com") && /"name":"save_details"/.test(String(opts.body)) && /"tool_choice"/.test(String(opts.body))) { const q = (globalThis.EXTRACT_Q || []); CALLS.push({ extract: JSON.parse(opts.body) }); if (globalThis.CLAUDE_FAIL) return { ok: false, status: 401, json: async () => ({ error: { message: "invalid x-api-key" } }) }; const r = q.length ? q.shift() : { content: [{ type: "tool_use", id: "e", name: "save_details", input: {} }] }; return { ok: true, status: 200, json: async () => ({ usage: { input_tokens: 100, output_tokens: 20 }, ...r }) }; }
  if (u.includes("api.anthropic.com") && /"tool_choice"/.test(String(opts.body))) { const q = (globalThis.CLASSIFY_Q || []); const bodyJ = JSON.parse(opts.body); CALLS.push({ classify: bodyJ }); if (globalThis.CLAUDE_FAIL) return { ok: false, status: 401, json: async () => ({ error: { message: "invalid x-api-key" } }) }; const r = q.length ? q.shift() : { content: [{ type: "text", text: "no label" }] }; return { ok: true, status: 200, json: async () => ({ usage: { input_tokens: 100, output_tokens: 20 }, ...r }) }; }
  if (u.includes("api.anthropic.com")) { CALLS.push({ claude: JSON.parse(opts.body) }); if (globalThis.CLAUDE_FAIL) return { ok: false, status: 401, json: async () => ({ error: { message: "invalid x-api-key" } }) }; const r = (globalThis.CLAUDE_Q || []).shift() || { content: [{ type: "text", text: "ok" }] }; return { ok: true, status: 200, json: async () => ({ usage: { input_tokens: 100, output_tokens: 20 }, ...r }) }; }
  if (u.includes("send-push")) { CALLS.push({ push: JSON.parse(opts.body) }); return { ok: true, status: 200, json: async () => ({}) }; }
  if (u.includes("graph.facebook.com") && globalThis.GRAPH) {   // a fake Meta: accounts, phone numbers, templates
    const G = globalThis.GRAPH, path = u.split("graph.facebook.com/")[1].replace(/^v[\d.]+\//, ""), method = (opts && opts.method) || "GET";
    if (path.startsWith("debug_token")) return { ok: true, status: 200, json: async () => ({ data: { app_id: "APP1", granular_scopes: [{ scope: "whatsapp_business_management", target_ids: G.wabas.map((w) => w.id) }, { scope: "business_management", target_ids: ["B1"] }] } }) };
    if (/\/subscribed_apps$/.test(path)) { G.subs = G.subs || []; if (method === "POST") { G.subs.push({ whatsapp_business_api_data: { id: "APP1", name: "DriveSQ Admin" } }); return { ok: true, status: 200, json: async () => ({ success: true }) }; } return { ok: true, status: 200, json: async () => ({ data: G.subs }) }; }
    const m = path.match(/^(\w+)(\/phone_numbers|\/message_templates)?/); const w = m && G.wabas.find((x) => x.id === m[1]);
    if (w) {
      if (m[2] === "/phone_numbers") return { ok: true, status: 200, json: async () => ({ data: w.phones }) };
      if (m[2] === "/message_templates" && method === "POST") { const b = JSON.parse(opts.body); G.created = G.created || []; G.created.push({ waba: w.id, ...b }); if (G.failCreate && G.failCreate.includes(b.name)) return { ok: false, status: 400, json: async () => ({ error: { message: "Invalid parameter", error_user_msg: "Body cannot start with a variable" } }) }; w.templates.push({ name: b.name, status: "PENDING", language: b.language, category: b.category }); return { ok: true, status: 200, json: async () => ({ id: "t" + b.name, status: "PENDING", category: b.category }) }; }
      if (m[2] === "/message_templates") return { ok: true, status: 200, json: async () => ({ data: w.templates }) };
      return { ok: true, status: 200, json: async () => ({ id: w.id, name: w.name }) };
    }
  }
  if (/\/messages$/.test(u)) { const b = JSON.parse(opts.body); if (b.type === "template" && globalThis.FAIL_TEMPLATES && globalThis.FAIL_TEMPLATES.has(b.template.name)) return { ok: false, status: 400, json: async () => ({ error: { code: 132001, message: "Template name does not exist in the translation" } }) }; CALLS.push({ wa: b }); return { ok: true, status: 200, json: async () => ({ messages: [{ id: "wamid." + uid() }] }) }; }
  return { ok: true, status: 200, json: async () => ({ display_phone_number: "+44" }) };
};
AbortSignal.timeout = AbortSignal.timeout || (() => undefined);
const serve = () => {};
