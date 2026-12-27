// DriveSQ — the "Learner booked (DriveSQ)" file for Google Ads, built from the database.
// Same rules as the admin button (admin-gads-upload.js): website enquiries that came from a Google ad click
// (a "Google click: gclid:…" line in waiting_list notes) and became a learner you confirmed booked (✅) in Referrals.
// Pure functions, so they can be tested without a database.
export const CONVERSION_NAME = "Learner booked (DriveSQ)";
const DAY = 864e5, DAYS = 90;
const CONFIRM = ["✅ Booked — confirmed by admin", "✅ Booked — confirmed by instructor", "✅ Booked — confirmed by student"];
const UNCONFIRM = "↩️ Booked mark removed by admin";

export function phoneKey(p) {
  let d = String(p || "").replace(/\D/g, "");
  if (d.startsWith("44")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  return d.length >= 9 ? d.slice(-10) : "";
}
const nameKey = n => String(n || "").toLowerCase().replace(/[^a-z]/g, "");

export function readClick(notes) {
  const m = /(^|\n)Google click: (gclid|gbraid|wbraid):([A-Za-z0-9_.\-]+)(?: @ (\S+))?/.exec(String(notes || ""));
  if (!m) return null;
  const at = m[4] ? Date.parse(m[4]) : NaN;
  return { kind: m[2], id: m[3], at: isNaN(at) ? null : at };
}

/* the same rule as admin.html _refAdminBooked */
export function booked(r) {
  if (!r || r.is_cancelled || r.is_credit) return false;
  if (r.is_paid) return true;
  if (r.flag_color !== "green") return false;
  const n = String(r.admin_notes || ""), a = Math.max(...CONFIRM.map(m => n.lastIndexOf(m))), b = n.lastIndexOf(UNCONFIRM);
  return a > b || (a < 0 && r.reply_status !== "booked");
}

export function confirmedAt(r) {
  if (!r) return null;
  const lines = String(r.admin_notes || "").split("\n").filter(l => /✅ Booked — confirmed by/.test(l));
  const m = lines.length ? /(\d{1,2} [A-Z][a-z]{2,8} \d{4})/.exec(lines[lines.length - 1]) : null;
  const t = m ? Date.parse(m[1] + " 12:00:00 GMT") : NaN;
  return isNaN(t) ? null : t;
}

export function ukTime(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/* wl: waiting_list rows with a Google click; refs: referrals; franchise: Set of franchise instructor ids; fee: default fee */
export function rows(wl, refs, { now = Date.now(), franchise = new Set(), fee = 30 } = {}) {
  const feeOf = r => { const v = franchise.has(String(r.instructor_id)) ? 0 : parseFloat(r.amount) || 0; return v > 0 ? v : fee; };
  const out = [];
  for (const e of wl || []) {
    const click = readClick(e.notes); if (!click || click.kind !== "gclid") continue;
    const clickAt = click.at || Date.parse(e.created_at);
    if (now - clickAt > DAYS * DAY) continue;
    const pk = phoneKey(e.student_phone), nk = nameKey(e.student_name), from = Date.parse(e.created_at) - DAY;
    const cands = (refs || []).filter(r => Date.parse(r.created_at) >= from && ((pk && phoneKey(r.student_phone) === pk) || (!pk && nk && nameKey(r.student_name) === nk)));
    const ref = cands.find(booked); if (!ref) continue;
    const at = Math.min(now - 60e3, Math.max(confirmedAt(ref) || Date.parse(ref.created_at), clickAt + 60e3));
    out.push({ gclid: click.id, at, value: feeOf(ref) });
  }
  const seen = new Set();
  return out.sort((a, b) => a.at - b.at).filter(r => !seen.has(r.gclid) && seen.add(r.gclid));
}

/* "2027-01-05 12:00:00+00:00" (UK time, with its offset): for Google Ads Data Manager, which has no time-zone line */
export function ukTimeOffset(ms) {
  const off = (new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", timeZoneName: "longOffset" }).formatToParts(new Date(ms)).find(x => x.type === "timeZoneName") || {}).value || "GMT";
  const m = /GMT([+-]\d{2}):?(\d{2})?/.exec(off);
  return ukTime(ms) + (m ? m[1] + ":" + (m[2] || "00") : "+00:00");
}

/* Data Manager (scheduled HTTPS import): the first line must be the column names. */
export function csvDataManager(list) {
  const lines = ["Google Click ID,Conversion Time,Conversion Value,Conversion Currency"];
  list.forEach(r => lines.push([r.gclid, ukTimeOffset(r.at), r.value.toFixed(2), "GBP"].join(",")));
  return lines.join("\n") + "\n";
}

export function csv(list) {
  const lines = ["Parameters:TimeZone=Europe/London", "Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency"];
  list.forEach(r => lines.push([r.gclid, CONVERSION_NAME, ukTime(r.at), r.value.toFixed(2), "GBP"].join(",")));
  return lines.join("\n") + "\n";
}
