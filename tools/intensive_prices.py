#!/usr/bin/env python3
"""Intensive course prices (set by the owner, 28 Dec 2026):
     10 hours £380 · 20 hours £770 · 30 hours £1,160 · 40 hours £1,550 · £40 per hour
   No cheaper intensive price for new learners, NHS staff, students or any postcode.
   Weekly lessons are unchanged (£35/hr, 10-hour block £350, new learner £330, NHS/student £320).

   apply(text) rewrites the old intensive prices in one page; run this file from the repo root to do the whole site:
     python3 tools/intensive_prices.py          (changes files)
     python3 tools/intensive_prices.py --dry    (counts only)
"""
import re, sys, subprocess, collections

P = r'(?:£|&pound;|&#163;)'          # a pound sign, however the page wrote it
RULES = []                            # (name, compiled regex, replacement)
def rule(name, pat, rep, flags=0, only=None):
    RULES.append((name, re.compile(pat, flags), rep, re.compile(only) if only else None))
def lit(name, old, new):
    RULES.append((name, re.compile(re.escape(old)), new.replace('\\', '\\\\'), None))

# ---- booking form: the price each package quotes ----
lit('wiz-fn-10', 'case "Intensive 10 hrs": return ["£350", 350];', 'case "Intensive 10 hrs": return ["£380", 380];')
lit('wiz-fn-20', 'case "Intensive 20 hrs": return ["£700", 700];', 'case "Intensive 20 hrs": return ["£770", 770];')
lit('wiz-fn-30', 'case "Intensive 30 hrs": return ["£1,050", 1050];', 'case "Intensive 30 hrs": return ["£1,160", 1160];')
rule('wiz-opt-10', r'(Intensive · 10 hrs</b><small>)' + P + r'350', r'\1£380')
rule('wiz-opt-20', r'(Intensive · 20 hrs</b><small>)' + P + r'700', r'\1£770')
rule('wiz-opt-30', r'(Intensive · 30 hrs</b><small>)' + P + r'1,050', r'\1£1,160')

# ---- the standard intensive page (one per town) ----
rule('std-meta', r'(Intensive driving courses in [^"<>]{0,90}?: )' + P + r'350 per 10 hours', r'\1£380 for 10 hours')
rule('std-faq', P + r'350 for every 10 hours, so ' + P + r'700 for 20 hours and ' + P + r'1,050 for 30\. New learners get their first 10 hours for ' + P + r'330\.',
     '£380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours.')
rule('std-tick', r'(<i class="bi bi-cash-coin"></i>)' + P + r'350 per 10 hrs', r'\1From £380')
rule('std-kpi', r'<b>' + P + r'350</b><span>per 10 hours</span>', '<b>£380</b><span>for 10 hours</span>')
rule('std-row-10', r'(weeks</td><td>)' + P + r'350 \(' + P + r'330 new learners\)', r'\1£380')
rule('std-row-20', r'(weeks</td><td>)' + P + r'700 \(' + P + r'680 new learners\)', r'\1£770')
rule('std-row-30', r'(weeks</td><td>)' + P + r'1,050 \(' + P + r'1,030 new learners\)', r'\1£1,160')
rule('std-note', r'Blocks are ' + P + r"350 for 10 hours; a new learner(?:'|&#x27;|&#39;|’)s first 10 hours are " + P + r'330\.',
     'Intensive courses are £380 for 10 hours, £770 for 20 and £1,160 for 30.')

# ---- short labels used across the site ----
rule('from-350', r'(Intensive (?:courses |Courses |course |Course )?from )' + P + r'350', r'\1£380')
rule('from-330', r'((?:I|i)ntensive[^<>.{}"\n]{0,70}?\b(?:from|From|start at|starting at|start from|starting from)(?: just)? )' + P + r'330', r'\1£380')
rule('FROM-330', r'(INTENSIVE COURSES FROM )' + P + r'330', r'\1£380')
rule('hours-from', r'(from 10 to 40 hours(?: for [^<>."]{0,60}? learners)?,? (?:starting )?from )' + P + r'3[35]0', r'\1£380')
rule('title-from', r'(Intensive Driving Courses? [^"<>|]{0,40}\| DriveSQ \| From )' + P + r'330', r'\1£380')


# ---- package cards (name / hours / price) ----
NEW = {10: '£380', 20: '£770', 30: '£1,160', 40: '£1,550'}
OLD = {10: r'3[35]0', 20: r'700', 30: r'1,050', 40: r'1,400'}
_card = re.compile(r'(?P<head>(?:<span class="pk-tag[^>]*>(?P<tag>[^<]*)</span>\s*)?<div class="pk-name">(?P<name>[^<]*)</div>\s*<div class="pk-hrs">(?P<hrs>[^<]*)</div>\s*<div class="pk-price">)(?P<price>[^<]*)(?P<mid>(?:<[^>]*>[^<]*)*?</div>\s*<div class="pk-per">)(?P<per>[^<]*)(?P<tail></div>(?P<rest>.{0,1500}?)</div>)', re.S)
def _card_fix(m):
    tag, name, hrs, per = (m.group(g) or '' for g in ('tag', 'name', 'hrs', 'per'))
    label = tag + ' ' + name
    wa = re.search(r'wa\.me/[^"]*', m.group('rest'))
    by_link = bool(wa and re.search(r'intensive|crash', wa.group(0), re.I))
    if not (re.search(r'intensive|fast-track|crash', label, re.I) or by_link
            or (name.strip() == 'Boost Package')
            or (name.strip() in ('40hr Complete', '40-Hour Course') and tag.strip() in ('Full Course', 'Full Intensive', 'Intensive'))):
        return m.group(0)
    if re.search(r'\bBlock\b', name) and not by_link: return m.group(0)
    h = re.search(r'\b(10|20|30|40)\b', name) or re.search(r'\b(10|20|30|40)\b', hrs)
    if not h: return m.group(0)
    h = int(h.group(1))
    price, n = re.subn(r'(?:£|&pound;)' + OLD[h] + r'(?!\d|,\d)', NEW[h], m.group('price'))
    if not n: return m.group(0)
    per = re.sub(r'^(?:from )?(?:£|&pound;)35/hr\s*(?:·|&middot;)\s*', 'for 20 hours · ' if 'Fast-Track' in name else '', per)
    per = re.sub(r'\s*\((?:£|&pound;)35/hr\)', '', per)
    return m.group('head') + price + m.group('mid') + per + m.group('tail')
RULES.append(('card', _card, _card_fix, None))
rule('card-big', r'(<div class="price-big">)' + P + r'700(</div>\s*<div class="price-sub">/20 hours</div>\s*<h3[^>]*>Intensive Course)', r'\1£770\2')

# ---- Birmingham and Solihull pages ----
rule('bs-title', r'(Intensive Driving Courses (?:Birmingham|Solihull) \| )' + P + r'35/hr', r'\1From £380')
rule('bs-meta', r'(ntensive and semi-intensive driving courses in [^"<>]{0,90}?) at ' + P + r'35/hr(?: with no premium)?', r'\1 from £380 for 10 hours')
rule('bs-faq1', r'DriveSQ charges its normal ' + P + r'35 an hour, so (?:a )?20(?: hours|-hour course) is ' + P + r'700 and 30 hours ' + P + r"1,050, plus the DVSA test fee\.(?: There(?:'|&#x27;|&#39;|’)s no intensive premium\.)?",
     'Intensive courses are £380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours, plus the DVSA test fee.')
rule('bs-faq2', P + r'35 an hour with no (?:intensive )?premium: 20 hours (?:is )?' + P + r'700(?:, 30 hours ' + P + r'1,050)?, plus the DVSA test fee\.',
     '£380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours, plus the DVSA test fee.')
rule('bs-tick', r'(dsqx-h1-sub">intensive course [^<]*</span></h1>\s*<ul class="dsqx-hero-ticks">(?:<li>(?:<i[^>]*></i>)?[^<]*</li>)*?<li><i class="bi bi-cash-coin"></i>)' + P + r'35/hr', r'\1From £380')
rule('bs-h1', r'(dsqx-h1-sub">intensive course (?:in [^<]{0,70}?|from home), )' + P + r'35/hr', r'\1from £380')
rule('bs-kpi1', r'<b>' + P + r'35/hr</b><span>no intensive premium</span>', '<b>£380</b><span>10-hour intensive course</span>')
rule('bs-card', r'<b>No premium</b><span>' + P + r'35 an hour: 20 hours is ' + P + r'700\.</span>', '<b>Clear prices</b><span>10 hours £380, 20 hours £770, 30 hours £1,160.</span>')
rule('bs-home', r'(Semi-intensive and intensive lessons from home anywhere in [^<]{0,60}?), at our normal ' + P + r'35/hr\.', r'\1, from £380 for 10 hours.')
rule('bs-tick2', r'(<i class="bi bi-cash-coin"></i>)(?:No premium|' + P + r'35/hr, no premium)(</li>)', r'\1From £380\2')
rule('bs-th', r'<th>Price at ' + P + r'35/hr</th>(<th>Test fee</th>)', r'<th>Intensive price</th>\1')
rule('bs-row1', r'(\(semi-intensive\)</td><td>)' + P + r'1,050–' + P + r'1,400', r'\1£1,160–£1,550')
rule('bs-row2', r'(<td>20–30 hours over 1–2 weeks</td><td>)' + P + r'700–' + P + r'1,050', r'\1£770–£1,160')
rule('bs-row3', r'(<td>10–15 hours in the week before your test</td><td>)' + P + r'350–' + P + r'525', r'\1From £380')
lit('bs-nofee', 'No booking fee and no premium for intensive courses.', 'No booking fee. Intensive courses are from £380 for 10 hours.')
lit('bs-compare', '40 hours with DriveSQ is £1,380 for a new learner (£1,400 standard)', 'A 40-hour intensive course with DriveSQ is £1,550')

# ---- hours + "intensive" + price, in running text ----
rule('txt-20', r'(20[- ]?h(?:ou)?rs?[^<>.;{}"£&]{0,45}?ntensive[^<>.;{}"£&]{0,30}?)' + P + r'700(?!\d|,\d)', r'\1£770')
rule('txt-20b', r'(ntensive[^<>.;{}"£&]{0,25}?20[- ]?h(?:ou)?rs?[^<>.;{}"£&]{0,20}?)' + P + r'700(?!\d|,\d)', r'\1£770')
rule('txt-30', r'(30[- ]?h(?:ou)?rs?[^<>.;{}"£&]{0,45}?ntensive[^<>.;{}"£&]{0,30}?)' + P + r'1,050', r'\1£1,160')
rule('txt-30b', r'(ntensive[^<>.;{}"£&]{0,25}?30[- ]?h(?:ou)?rs?[^<>.;{}"£&]{0,20}?)' + P + r'1,050', r'\1£1,160')
rule('txt-10', r'(10[- ]?h(?:ou)?rs?[^<>.;{}"£&]{0,30}?ntensive[^<>.;{}"£&]{0,30}?)' + P + r'350', r'\1£380')
rule('txt-from10', r'(ntensive[^<>.{}"]{0,80}?(?:from|From) 10 hours \()' + P + r'330(\) (?:up )?to 40 hours \()' + P + r'1,400\)', r'\1£380\2£1,550)')
rule('txt-just350', r'(Starting from just )' + P + r'350( for 10 hours, our intensive packages)', r'\1£380\2')
rule('txt-stock', r'(intensive driving courses lessons [^"<>]{0,140}?), from ' + P + r'35/hr', r'\1, intensive courses from £380')


# ---- an "Intensive ..." label followed by its price in the next element ----
_MAP = {'330': '£380', '350': '£380', '700': '£770', '1,050': '£1,160', '1,400': '£1,550'}
_lab = re.compile(r'(?P<label>[^<>]{0,60}(?:ntensive|rash [Cc]ourse)[^<>]{0,40})(?P<gap>(?:\s*</?(?:div|h3|h4|td|span|strong|b|small|p)\b[^>]*>){1,5}\s*(?:from )?)(?:£|&pound;)(?P<amt>700|1,050|1,400|350|330)(?!\d|,\d)')
RULES.append(('label', _lab, lambda m: m.group('label') + m.group('gap') + _MAP[m.group('amt')], None))
rule('tpl-20', r'(pk-name\\">20-Hour Course</div><div class=\\"pk-price\\">)' + P + r'700', r'\1£770')
rule('tpl-40', r'(pk-name\\">40-Hour Course</div><div class=\\"pk-price\\">)' + P + r'1,400', r'\1£1,550')

# ---- pages that are only about intensive / crash / one-week courses: every course total on them is an intensive price ----
THEMED = r'^(?:intensive-driving-course-manchester-1-week|one-week-driving-course-manchester|crash-course-driving-manchester|crash-course-driving-lessons-manchester|99004-crash-course-driving-lessons-manchester|98012-intensive-driving-courses-manchester|intensive-driving-course-manchester|intensive-driving-courses-manchester-guide|5-day-intensive-driving-course-manchester|pass-driving-test-quickly-manchester)[^/]*\.html$'
rule('one-week-faq', r'The course costs ' + P + r'35 per hour, the same as our regular lessons\. A 20-hour week costs ' + P + r'700, and a 40-hour week costs ' + P + r'1,400\.', 'A 20-hour week costs £770, a 30-hour week £1,160 and a 40-hour week £1,550.')
rule('crash-faq', r'DriveSQ charges just (?:<strong>)?' + P + r'35 per hour(?:</strong>)? for both manual and automatic crash course lessons\. A typical 30-hour crash course (?:would cost|costs) around (?:' + P + r'1,050|£1,160)\. There are no hidden fees and you get the same low rate whether you choose manual or automatic\.',
     'DriveSQ crash courses are £380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours. There are no hidden fees and the price is the same whether you choose manual or automatic.')
rule('crash-faq2', r'The popular 20-hour crash course is ' + P + r'700\. All crash courses are ' + P + r'35/hr for both manual and automatic\.', 'The popular 20-hour crash course is £770 and 30 hours is £1,160, for both manual and automatic.')
rule('crash-card', r'(<span class="pk-tag">20 Hours</span><div class="pk-price">)' + P + r'700(</div><div class="pk-per">)from ' + P + r'35/hr', r'\1£770\2crash course')
rule('5day-a', r'our intensive driving lessons are priced at just ' + P + r'35 per hour for both manual and automatic — the same affordable rate\. A typical 5-day intensive course involves around 30 hours of tuition, costing approximately ' + P + r'1,050',
     'our intensive courses are £380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours, for both manual and automatic. A typical 5-day intensive course involves around 30 hours of tuition, costing £1,160')
rule('5day-b', r'(both manual and automatic intensive driving courses at the same price) of ' + P + r'35 per hour\.', r'\1, from £380 for 10 hours.')
rule('icm-faq', r'DriveSQ charges the same ' + P + r"35/hr rate for intensive courses as weekly lessons\. A 30-hour intensive course costs (?:" + P + r'1,050|£1,160)\. There is no intensive surcharge\.',
     'Intensive courses are £380 for 10 hours, £770 for 20 hours, £1,160 for 30 hours and £1,550 for 40 hours. Weekly lessons are £35 an hour.')
rule('icm-list', r'<li><strong>' + P + r'35/hr</strong> — same rate as weekly lessons</li>', '<li><strong>10-hour package: £380</strong></li> <li><strong>20-hour package: £770</strong></li>', only=THEMED)
rule('icg-a', r'No\. DriveSQ charges the same ' + P + r'35 per hour whether you take intensive daily lessons or weekly sessions\. The only difference is pace\. You pay the same hourly rate but reach your test faster\.',
     'A little. Intensive courses are £380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours; weekly lessons are £35 per hour. With an intensive course you reach your test faster.')
rule('icg-b', r'(intensive courses are available in both manual and automatic vehicles at the same) ' + P + r'35 per hour\.', r'\1 price.')
rule('fast-a', r'intensive driving lessons cost just ' + P + r'35 per hour for both manual and automatic cars\. This is the same competitive rate whether you choose weekly lessons or an intensive fast-track course\. There are no hidden fees or premium charges for intensive scheduling\.',
     'intensive driving courses cost £380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours, for both manual and automatic cars. Weekly lessons are £35 per hour. There are no hidden fees.')
rule('fast-b', r'For a complete beginner taking an intensive course, the total investment would be approximately ' + P + r'1,400 to ' + P + r'1,750 \(40-50 hours at ' + P + r'35/hr\)\.', 'For a complete beginner, a 40-hour intensive course is £1,550.')
rule('fast-c', r'(Intensive courses from )' + P + r'35/hr\.', r'\1£380.')
rule('half-term', r'No, half-term intensive lessons are charged at our standard ' + P + r'35/hr rate\.', 'Half-term intensive courses are £380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours; weekly lessons are £35 an hour.')
rule('growth', r'Intensive courses are ' + P + r'35 an hour\.', 'Intensive courses are from £380 for 10 hours.')
rule('bolton-a', r'Intensive courses are ' + P + r'35/hr \(10 hours ' + P + r'350, 20 hours ' + P + r'700, 30 hours ' + P + r'1,050\)\.', 'Intensive courses are £380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours.')
rule('eccles', r'(ntensive course — )' + P + r'700( for 20 hours)', r'\1£770\2')
rule('man-40', r'(20-hour intensive is £770, and a 40-hour )complete course is ' + P + r'1,400', r'\1intensive course is £1,550')
rule('faq-40', r'(20-hour intensive package is £770, and the complete 40-hour course is )' + P + r'1,400', r'\1£1,550')
rule('faq-start', r'(ntensive courses start at £380 for 10 hours, )' + P + r'700( for 20 hours, and )' + P + r'1,400( for 40 hours)', r'\1£770\2£1,550\3')
rule('dvsa-40', r'(ntensive courses start from (?:<strong>)?£380(?:</strong>)? \(10 hours\) up to )' + P + r'1,400', r'\1£1,550')
rule('bot-list', r'(⚡ 10hrs — )' + P + r'330(<br>⚡ 20hrs — )' + P + r'700( \(most popular\)<br>⚡ 30hrs — )' + P + r'1,050(<br>⚡ 40hrs — )' + P + r'1,400', r'\1£380\2£770\3£1,160\4£1,550')
lit('admin-tpl', r'- **10 hours — £350**\n- **20 hours — £700**\n- **30 hours — £1,050**', r'- **10 hours — £380**\n- **20 hours — £770**\n- **30 hours — £1,160**')
lit('admin-hl', 'highlightValue: "£35/hr", highlightLabel: "Intensive courses', 'highlightValue: "From £380", highlightLabel: "Intensive courses')
rule('adv-a', r'(Intensive 10hrs )' + P + r'350 · ' + P + r'35/hr', r'\1£380')
rule('adv-b', r'(10-Hour Intensive Course \()' + P + r'350\)', r'\1£380)')
rule('adv-c', r'(10-hour intensive for )' + P + r'3[58]0 \(' + P + r'35/hr\)', r'\1£380')
rule('adv-d', r'(The intensive course \()' + P + r'350 for 10 hours, ' + P + r'35/hr\)', r'\1£380 for 10 hours)')
rule('adv-e', r'(Intensive Course )' + P + r'350(</a>)', r'\1£380\2')
rule('adv-f', r'(Intensive course )' + P + r'350( / 10hrs)', r'\1£380\2')
rule('adv-g', r'(10-hour intensive course for )' + P + r'3[58]0, or ' + P + r'35 per hour\.', r'\1£380, 20 hours for £770 and 30 hours for £1,160.')
rule('adv-h', r'— ' + P + r'35/hr for standard and intensive lessons\. No premium, ever!', '— £35/hr for lessons, and intensive courses from £380. No automatic premium, ever!')
rule('cheadle-a', r'(20-hour intensive at £770) \(' + P + r'29/hr\)', r'\1')
rule('cheadle-b', r'(the 20-hour course at )' + P + r'700( — gets most learners)', r'\1£770\2')
rule('cheadle-c', r'(pc-label">40-Hour Full Programme</div>\s*<div class="pc-price">)' + P + r'1,400(</div>\s*<div class="pc-per">)' + P + r'35/hr · ', r'\1£1,550\2')
rule('cheadle-d', r'(pc-label">20-Hour Intensive</div>\s*<div class="pc-price">£770</div>\s*<div class="pc-per">)' + P + r'35/hr · ', r'\1')
rule('cost26-a', r'(ntensive course packages starting from )' + P + r'1,050( for 30 hours)', r'\1£1,160\2')
rule('cost26-b', r'(Intensive Course \(30hrs\)</td>\s*<td>[^<]*</td>\s*<td>[^<]*</td>\s*<td[^>]*>)' + P + r'1,050(</td>\s*<td><span[^>]*>Up to )' + P + r'510', r'\1£1,160\2£340')
rule('offers', r'(Intensive Course Special</h3>.{0,260}?<div class="offer-price">from )' + P + r'700', r'\1£770', re.S)
rule('p98020', r'(Intensive Course Pricing</h2><ul><li>10-hour starter course — )' + P + r'330(.{0,70}?</li><li>20-hour standard course — )' + P + r'700(.{0,70}?</li><li>30-hour comprehensive course — )' + P + r'1,050(.{0,70}?</li><li>40-hour full course — )' + P + r'1,400', r'\1£380\2£770\3£1,160\4£1,550')
rule('cheapest-a', r'For intensive course students, 20 hours at £770 represents even better value\.', 'For intensive course students, 20 hours is £770.')
rule('cheapest-b', r'(20-hour intensive: £770) \(save ' + P + r'40\)', r'\1')
rule('billplant', r'DriveSQ maintains a transparent ' + P + r'35/hr rate whether you book individual lessons or a complete intensive course, with', 'DriveSQ keeps its prices clear: £35/hr for lessons and intensive courses from £380 for 10 hours, with')
rule('themed-20', P + r'700(?!\d|,\d)', '£770', only=THEMED)
rule('themed-30', P + r'1,050(?!\d|,\d)', '£1,160', only=THEMED)
rule('themed-40', P + r'1,400(?!\d|,\d)', '£1,550', only=THEMED)


# ---- the "intensive vs regular" guide: it used to say both cost the same ----
IVR = r'^intensive-vs-regular-driving-lessons\.html$'
D = r'(?:—|&mdash;)'; A = r'(?:&amp;|&)'; M = r'(?:·|&middot;)'
_ivr_answer = 'Weekly lessons are £35 per hour, or £330 for a new learner&#39;s first 10 hours. Intensive courses are £380 for 10 hours, £770 for 20 hours, £1,160 for 30 hours and £1,550 for 40 hours.'
rule('ivr-og', r'DriveSQ Manchester offers both at ' + P + r'35/hr\.', 'DriveSQ Manchester offers both.', only=IVR)
rule('ivr-faq1', r'At DriveSQ, both intensive and regular lessons cost the same ' + P + r'35 per hour\. The total cost depends on how many hours you need, not whether you learn intensively or weekly\. Our 10-hour package is ' + P + r'330, 20 hours is ' + P + r'700, and 40 hours is ' + P + r'1,400\.',
     _ivr_answer.replace('&#39;', "'"), only=IVR)
rule('ivr-faq2', r'At DriveSQ, both intensive and regular lessons cost exactly the same ' + D + r' ' + P + r'35 per hour with no surcharges, premiums or hidden fees\. The total cost depends only on how many hours you need to reach test standard, not how those hours are scheduled\. Our 10-hour package is ' + P + r'330, our 20-hour package is ' + P + r'700, and our 40-hour complete package is ' + P + r'1,400\. These prices apply whether you take the hours intensively or weekly\.',
     _ivr_answer, only=IVR)
rule('ivr-bar', r'(<strong[^>]*>)' + P + r'35/hr ' + D + r' Intensive ' + A + r' Regular</strong>', r'\1Weekly £35/hr · Intensive from £380</strong>', only=IVR)
rule('ivr-lead', r'DriveSQ offers both at the same ' + P + r'35/hr rate across Manchester\.', 'DriveSQ offers both across Manchester: weekly lessons at £35/hr and intensive courses from £380 for 10 hours.', only=IVR)
rule('ivr-chip', P + r'35/hr Either Way', 'Weekly £35/hr · Intensive from £380', only=IVR)
rule('ivr-li1', r'<li>Same ' + P + r'35/hr rate as regular</li>', '<li>From £380 for 10 hours</li>', only=IVR)
rule('ivr-li2', r'<li>Same ' + P + r'35/hr rate as intensive</li>', '<li>£35 per hour</li>', only=IVR)
rule('ivr-row1', r'(Cost per Hour</strong></td>\s*<td>)' + P + r'35/hr(</td>\s*<td>' + P + r'35/hr</td>)', r'\1From £380 for 10 hours\2', only=IVR)
rule('ivr-row2', r'(Total Cost \(avg 30hrs\)</strong></td>\s*<td>)' + P + r'1,050(</td>\s*<td>' + P + r'1,050</td>)', r'\1£1,160\2', only=IVR)
rule('ivr-para', r'One of the biggest misconceptions about intensive driving courses is that they cost more per hour\. At many driving schools, that is true ' + D + r' intensive lessons carry a premium of ' + P + r'5(?:–|&ndash;)' + P + r'15 per hour above the standard rate\. At DriveSQ, there is no intensive surcharge whatsoever\. Whether you take one lesson per week or five, the rate is ' + P + r'35 per hour\.</p>\s*<p>This means the total cost of learning to drive is determined entirely by how many hours you need, not how you schedule those hours\. A learner who needs 30 hours of tuition will pay ' + P + r'1,050 regardless of whether they complete those hours in two weeks or five months\. The financial equation is identical\.</p>\s*<p>The only real cost difference is in how you pay\.',
     'Intensive courses usually cost more per hour than weekly lessons. At many driving schools the premium is £5–£15 per hour above the standard rate. At DriveSQ the difference is small: weekly lessons are £35 per hour, and intensive courses are £380 for 10 hours, £770 for 20 hours, £1,160 for 30 hours and £1,550 for 40 hours.</p> <p>So a learner who needs 30 hours of tuition will pay £1,160 on an intensive course, or £1,050 as weekly lessons spread over several months.</p> <p>The other cost difference is in how you pay.', only=IVR)
rule('ivr-pk-intro', r'(<p[^>]*>)Same ' + P + r'35/hr rate whether you learn intensively or weekly\. Block-book and save\.</p>', r'\1Weekly lesson packages are below. Intensive courses are £380 for 10 hours, £770 for 20 hours, £1,160 for 30 hours and £1,550 for 40 hours.</p>', only=IVR)
rule('ivr-pk1', P + r'35/hr ' + M + r' no surcharge', 'weekly lessons', only=IVR)
rule('ivr-pk2', P + r'35/hr ' + M + r' block discount', 'weekly lessons · £35/hr', only=IVR)
rule('ivr-same', r'and the same ' + P + r'35 per hour rate with no hidden fees or weekend surcharges\. The only thing that changes is how many days per week you sit in the driving seat\.', 'and clear prices with no hidden fees or weekend surcharges.', only=IVR)
rule('ivr-cta', P + r'35/hr intensive ' + A + r' regular', 'Weekly £35/hr · intensive from £380', only=IVR)


# ---- last one-offs ----
rule('crash-pill', r'(Crash Course from )' + P + r'330', r'\1£380')
rule('crash-same', r'(same price), always ' + P + r'35/hr', r'\1')
rule('crash-same2', r'(crash courses in both manual and automatic cars at the same price) of ' + P + r'35/hr', r'\1')
rule('bot-range', r'(ntensive courses range from 10 to 40 hours[^<]{0,120}?Packages start from )' + P + r'330', r'\1£380')
rule('howmany', r'(ntensive driving courses (?:—|&mdash;) starting from 10 hours \()' + P + r'330', r'\1£380')
rule('costguide', r'(DriveSQ intensive at )' + P + r'700(/20hrs)', r'\1£770\2')

# ---- intensive pages whose descriptions only quoted the weekly lesson rate ----
TF = r'^(?!intensive-vs-regular)[^/]*(?:intensive|crash-course|one-week|two-week)[^/]*\.html$'
rule('tf-expert', r'([Ee]xpert instructors) from ' + P + r'35/hr', r'\1. Intensive courses from £380', only=TF)
rule('tf-from', r'((?:[.—–-]|&mdash;) )From ' + P + r'35/hr', r'\1Intensive courses from £380', only=TF)
rule('tf-title', r'(DriveSQ) ' + P + r'35/hr( \| [A-Za-z -]{0,40}?Intensive [^"<|]{0,40})', r'\1\2 from £380', only=TF)


# ---- homepage (and old copies of it): FAQ answers, fact list and the on-page assistant ----
S1 = r'(?:<strong>)?'; S2 = r'(?:</strong>)?'
rule('home-faq1', r'Intensive courses are ' + P + r'35/hr (?:—|&mdash;) 10 hours for ' + P + r'350 or 20 hours for ' + P + r'700\.', 'Intensive courses are £380 for 10 hours, £770 for 20 hours and £1,160 for 30 hours.')
rule('home-faq2', r'Intensive courses are ' + S1 + P + r'35(?: per hour|/hr)' + S2 + r'\. A 10-hour intensive is (' + S1 + r')' + P + r'3[58]0(' + S2 + r') and a 20-hour intensive is (' + S1 + r')' + P + r'7[07]0(' + S2 + r')\.',
     r'A 10-hour intensive is \1£380\2, 20 hours is \3£770\4 and 30 hours is \3£1,160\4.')
rule('home-fact', r'<b>' + P + r'350</b>(<span>10-hour intensive course \(20 hours )' + P + r'7[07]0(, 30 hours )' + P + r'1,050\)', r'<b>£380</b>\1£770\2£1,160)')
rule('home-faq3', r'Intensive courses are ' + P + r'35/hr (?:—|&mdash;) 10 hours <strong>' + P + r'3[58]0</strong>, 20 hours <strong>' + P + r'7[07]0</strong>\.', 'Intensive courses: 10 hours <strong>£380</strong>, 20 hours <strong>£770</strong>, 30 hours <strong>£1,160</strong>.')
rule('bot-table', r'(Intensive courses</b> \(manual or automatic, ' + P + r'40/hr\):<table><tr><td>10 hours</td><td>)' + P + r'350(</td></tr><tr><td>20 hours</td><td>)' + P + r'700(</td></tr><tr><td>30 hours</td><td>)' + P + r'1,050', r'\1£380\2£770\3£1,160')

rule('home-card', r'(Intensive Courses</div>.{0,700}?>10 hours: <strong[^>]*>)' + P + r'350(</strong>.{0,200}?>20 hours: <strong[^>]*>)' + P + r'700', r'\g<1>£380\g<2>£770', re.S)

def apply(text, fname=''):
    counts = collections.Counter()
    if 'ntensiv' not in text and 'NTENSIV' not in text and 'Fast-Track' not in text:
        return text, counts
    for name, rx, rep, only in RULES:
        if only and not only.search(fname): continue
        text, n = rx.subn(rep, text)
        if n: counts[name] += n
    return text, counts

# summer.html is an old seasonal offer page with its own discounted prices: left for the owner to decide.
SKIP = {'summer.html'}

def site_files():
    out = subprocess.run(['git', 'ls-files'], capture_output=True, text=True).stdout.split('\n')
    return [f for f in out if f.rsplit('.', 1)[-1] in ('html', 'js', 'json', 'py', 'xml', 'txt', 'md', 'ts')
            and not f.startswith(('private-docs/', 'apps/', 'node_modules/', 'tools/intensive_prices', 'tools/tests/', 'tools/home-build/'))
            and f not in SKIP]

if __name__ == '__main__':
    dry = '--dry' in sys.argv
    total = collections.Counter(); changed = 0
    for f in site_files():
        try: t = open(f, encoding='utf-8').read()
        except (UnicodeDecodeError, FileNotFoundError): continue
        new, c = apply(t, f)
        if new != t:
            changed += 1; total.update(c)
            if not dry: open(f, 'w', encoding='utf-8').write(new)
    print(('would change' if dry else 'changed'), changed, 'files')
    for k, v in sorted(total.items(), key=lambda x: -x[1]): print('%7d  %s' % (v, k))
