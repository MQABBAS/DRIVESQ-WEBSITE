/* Unit test for admin-numbers.js: one rule for enquiries, bookings and referrals. Run: node tools/tests/numbers_rules.js */
const N = require('../../admin-numbers.js'); const assert = require('assert');
const now = new Date('2026-12-26T12:00:00Z');
// UK ranges
assert.deepStrictEqual(N.range('month', { now }), { from: '2026-12-01', to: '2026-12-26', label: 'This month' });
assert.strictEqual(N.range('week', { now }).from, '2026-12-21');
assert.deepStrictEqual([N.range('last', { now }).from, N.range('last', { now }).to], ['2026-11-01', '2026-11-30']);
assert.strictEqual(N.range('custom', { now, from: '2026-12-10', to: '2026-12-01' }).from, '2026-12-01');
// 23:30 UTC on 31 Oct is still 31 Oct in the UK (GMT), but 00:30 BST on 1 Jul is 30 Jun 23:30 UTC
assert.strictEqual(N.ukDay('2026-06-30T23:30:00Z'), '2026-07-01');
// phones
assert.strictEqual(N.normPhone('+44 7700 900123'), '07700900123');
assert.strictEqual(N.normPhone('7700900123'), '07700900123');
// enquiries: same phone within 90 days counts once
const E = (id, ph, at, o = {}) => Object.assign({ id, student_name: 'P' + id, student_phone: ph, status: 'waiting', notes: '[WEB]\nSource: Google Ads', created_at: at }, o);
const enq = N.uniqueEnquiries([E(1, '07700000001', '2026-12-02T10:00:00Z'), E(2, '+447700000001', '2026-12-05T10:00:00Z'), E(3, '07700000002', '2026-08-01T10:00:00Z'), E(4, '07700000002', '2026-12-03T10:00:00Z'), E(5, '', '2026-12-04T10:00:00Z', { notes: '[CALL]\nSource: Google search' })]);
assert.strictEqual(enq.length, 4, 'repeat within 90 days merged, after 90 days a new enquiry');
// referrals
const R = (id, ph, name, at, o = {}) => Object.assign({ id, student_phone: ph, student_name: name, created_at: at, is_paid: false, is_cancelled: false, is_credit: false, flag_color: null, admin_notes: '' }, o);
const refs = [
  R('a', '07700000001', 'P1', '2026-12-03T10:00:00Z', { is_paid: true }),                                    // booked (paid)
  R('b', '07700000002', 'P4', '2026-12-04T10:00:00Z', { flag_color: 'green' }),                               // green, no confirm note -> booked by fallback rule (no _refAdminBooked here)
  R('c', '07700000009', 'Nobody', '2026-12-06T10:00:00Z', { is_paid: true }),                                 // booked, no enquiry -> unlinked
  R('d', '07700000008', 'Mover', '2026-12-07T10:00:00Z', { is_paid: true, is_cancelled: true, admin_notes: 'Moved to X on 8/12/2026' }), // moved after paying -> still booked
  R('e', '07700000008', 'Mover', '2026-12-08T10:00:00Z'),                                                      // the new referral for the same student -> same student, not double counted
  R('f', '07700000007', 'Gone', '2026-12-09T10:00:00Z', { is_cancelled: true }),                              // cancelled -> not counted
  R('g', '07700000006', 'Credit', '2026-12-09T10:00:00Z', { is_credit: true }),                               // credit -> not counted
  R('h', '07700000005', 'Old', '2026-11-20T10:00:00Z', { is_paid: true })                                     // last month
];
N.link(enq, refs);
assert.strictEqual(refs[0]._enq.id, 1); assert.strictEqual(refs[2]._enq, null);
const s = N.summarise({ range: N.range('month', { now }), enquiries: enq, refs });
assert.strictEqual(s.enquiries, 3, 'Dec enquiries (2, 4 merged? no: 4 is new after 90 days) -> ids 1,4,5');
assert.strictEqual(s.given, 4, 'a, b, c, Mover (d+e once)');
assert.strictEqual(s.booked, 4, 'a, b, c, Mover');
assert.strictEqual(s.unlinked.length, 2, 'c and Mover have no enquiry');
assert.strictEqual(s.byChannel.g.booked, 2); assert.strictEqual(s.byChannel.none.booked, 2);
assert.strictEqual(s.tab.rows, 7); assert.strictEqual(s.tab.moved, 1);
// the reconciliation adds up: booked rows − same student twice − booked before these dates = students booked
assert.strictEqual(s.tab.bookedRows - s.tab.duplicateStudents - s.tab.earlier, s.booked);
// a student first booked in November and booked again in December counts in November only
const again = refs.concat([R('i', '07700000005', 'Old', '2026-12-10T10:00:00Z', { is_paid: true })]); N.link(enq, again);
const s2 = N.summarise({ range: N.range('month', { now }), enquiries: enq, refs: again });
assert.strictEqual(s2.booked, 4); assert.strictEqual(s2.tab.earlier, 1);
assert.strictEqual(s2.tab.bookedRows - s2.tab.duplicateStudents - s2.tab.earlier, s2.booked);
assert.strictEqual(N.summarise({ range: N.range('last', { now }), enquiries: enq, refs: again }).booked, 1);
// spend: real month figures win over the daily budget
const sp = N.spendFor({ from: '2026-11-01', to: '2026-11-30' }, { months: { '2026-11': { g: 1680.84, ig: 0 } }, daily: { g: 53, ig: 6 } });
assert.strictEqual(sp.g, 1680.84); assert.strictEqual(sp.estimated, false);
const sp2 = N.spendFor({ from: '2027-01-01', to: '2027-01-31' }, { daily: { g: 53, ig: 6 } });
assert.strictEqual(sp2.total, 1829); assert.strictEqual(sp2.estimated, true);
// forecast learns cost per booking
const fc = N.forecast([{ month: '2026-11', spend: 1680, enquiries: 220, booked: 60, days: 30 }, { month: '2026-12', spend: 1550, enquiries: 220, booked: 50, days: 31 }], { fee: 35, payShare: 0.88, days: 31, budgets: [53, 60] });
assert.ok(fc.costPerBooking > 28 && fc.costPerBooking < 31, fc.costPerBooking);
assert.ok(fc.plans[1].bookings > fc.plans[0].bookings && fc.plans[1].costPerBooking > fc.plans[0].costPerBooking, 'more spend, more bookings, each a bit dearer');
// a Google ad is recognised on any Source line or from a saved Google click; WhatsApp with no source is its own channel
assert.strictEqual(N.channelOf({ notes: 'Source: WhatsApp chat (details read by Claude)\nGoogle click: gclid:X @ t\nSource: Google Ads (website WhatsApp button)' }), 'g');
assert.strictEqual(N.channelOf({ notes: 'Source: WhatsApp chat (details read by Claude)\nSource: Google Ads (WhatsApp button on the ad)' }), 'g');
assert.strictEqual(N.channelOf({ notes: '[WEB]\nSource: Google search\nGoogle click: gclid:abc @ t' }), 'g');
assert.strictEqual(N.channelOf({ notes: 'Source: WhatsApp chat (details read by Claude)' }), 'wa');
assert.strictEqual(N.channelOf({ notes: '[WEB]\nSource: Google search' }), 'seo');
assert.ok(N.CHANNELS.some(([k]) => k === 'wa'));
// spend typed part-way through a month covers up to that day; later days are estimated at the same daily rate
assert.deepStrictEqual((({ g, estimated }) => ({ g, estimated }))(N.spendFor({ from: '2026-12-01', to: '2026-12-27' }, { months: { '2026-12': { g: 1350, asof: '2026-12-27' } }, daily: { g: 40 } })), { g: 1350, estimated: false });
assert.deepStrictEqual((({ g, estimated }) => ({ g, estimated }))(N.spendFor({ from: '2026-12-01', to: '2026-12-28' }, { months: { '2026-12': { g: 1350, asof: '2026-12-27' } }, daily: { g: 40 } })), { g: 1390, estimated: true });
assert.strictEqual(N.spendFor({ from: '2026-12-01', to: '2026-12-28' }, { months: { '2026-12': { g: 1350, asof: '2026-12-27' } }, daily: { g: 0 } }).g, 1400, 'no £/day set: the month rate carries on');
assert.strictEqual(N.spendFor({ from: '2026-11-01', to: '2026-11-30' }, { months: { '2026-11': { g: 1929 } }, daily: { g: 40 } }).g, 1929);
// real daily Google Ads spend wins over the typed month figure for the days it covers
assert.deepStrictEqual((({ g, estimated }) => ({ g, estimated }))(N.spendFor({ from: '2026-11-29', to: '2026-12-02' }, { months: { '2026-11': { g: 3000 }, '2026-12': { g: 310 } }, daily: { g: 40 }, days: { '2026-11-29': [50, 9, 99, 1], '2026-11-30': [60, 9, 99, 1], '2026-12-01': [70, 9, 99, 1] } })), { g: 190, estimated: false });
// 2026 rule: a WhatsApp enquiry with no recorded source counts as Google Ads; from 1 Jan 2027 it is its own channel again; a source set by admin always wins
assert.strictEqual(N.channelOf({ created_at: '2026-12-20T10:00:00Z', notes: 'Source: WhatsApp chat (details read by Claude)' }), 'g');
assert.strictEqual(N.channelOf({ created_at: '2027-01-01T09:00:00Z', notes: 'Source: WhatsApp chat (details read by Claude)' }), 'wa');
assert.strictEqual(N.channelOf({ created_at: '2026-12-20T10:00:00Z', notes: 'Source: Friend or family (set by admin)\nSource before: WhatsApp chat (details read by Claude)' }), 'other');
// free group: search, Maps, AI assistants, direct and the SQ Driving School website; an ad click still wins
assert.strictEqual(N.channelOf({ notes: '[WEB]\nSource: AI assistant: ChatGPT' }), 'seo');
assert.strictEqual(N.channelOf({ notes: '[WEB]\nSource: Direct' }), 'seo');
assert.strictEqual(N.channelOf({ notes: '[SQ DRIVING SCHOOL]\nSource: Friend or family' }), 'seo');
assert.strictEqual(N.channelOf({ notes: '[SQ DRIVING SCHOOL]\nSource: Google Ads' }), 'g');
assert.strictEqual(N.channelOf({ notes: '[WEB]\nSource: Friend or family' }), 'other');
assert.strictEqual(N.freeKindOf({ notes: '[WEB]\nSource: AI assistant: ChatGPT' }), 'AI assistants (ChatGPT etc.)');
// bookings from pullaway.co.uk: named as their own free route
const PA = { notes: '[WEB][PULLAWAY] Booking form — pullaway.co.uk/driving-lessons/bolton/\nSource: PullAway SEO page\nFound via: Google search\nLanding: pullaway.co.uk/driving-lessons/bolton/' };
assert.strictEqual(N.sourceOf(PA), 'PullAway SEO page'); assert.strictEqual(N.channelOf(PA), 'seo'); assert.strictEqual(N.freeKindOf(PA), 'PullAway SEO pages');
console.log('numbers_rules: all passed');
