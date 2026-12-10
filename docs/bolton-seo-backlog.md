# Bolton SEO pages: log and backlog

Generators (re-run safely, they rewrite pages + sitemap + chips): `generate_bolton.py` (centre/areas/students/prices), `generate_bolton_topics.py` (age, auto vs manual, vs-pages...), `generate_bolton_more.py` (batch 3).
Tests: `tools/tests/bolton_topics.js`, `tools/tests/bolton_more.js` (server on :8765).
Rules: only facts from repo data (DVSA, OS Code-Point/Open Roads, DfT, Bolton Council) or computed; no invented instructor/language/price claims. Titles <=60 chars, descriptions 100-160.

## Done
- Batch 1-2: test centre, compare, theory, roads, town/bus lanes, 20 ward pages, students, prices, age, auto-vs-manual, first-time, waits, best month, cancelled, is-hard, gender, vs-pages x6 + hub, ~45 service/topic pages.
- Batch 3 (2026-12-10): postcode districts BL1-BL7, pass-rate history, how many lessons calculator, driving in the dark (sunrise/sunset).
- Batch 4: theory pass rate history, how busy is Bolton test centre.
- Batch 5: free driving lesson app page; every Bolton page now carries App Store button + lesson alerts/chat/test-date cards (portal_sec in generate_bolton.py).
- Batch 6: Greater Manchester centres ranked (all 11 centres in _data/dvsa_centres_gm.json). Unused data: vs-pages for Chadderton, Sale, West Didsbury, Bredbury (low relevance for Bolton learners).
- Batch 7 (generate_bolton_terms.py): search-term pages: best driving school, what happens on the test, show me tell me, provisional licence, learner insurance, test day checklist, manoeuvres, first lesson, 17-year-olds, become an instructor. Plus a "More Bolton guides" block on the hubs and ~30 older Bolton service pages (link_hubs in generate_bolton_more.py).
- Batch 8 (generate_bolton_terms2.py): move test from Bolton, failed test retakes (retake pass rate derived), town centre, roundabouts and lanes, eco driving, evening lessons, NHS lessons, mature learners.
- Open: ADHD/autism-friendly lessons (needs careful wording), vs-pages for Chadderton/Sale/West Didsbury/Bredbury, ward x season pages. Safe data-backed ideas are now thin; new data (more DVSA centres, Search Console queries) would unlock the next wave.

## Backlog (ideas, data-backed first)
- Ward x topic pages: "test centre nearest <ward>" is covered; add "<ward> road safety" from DfT casualty data if ward-level data is available.
- Theory test: pass rate history by year (X['theory'] has 2022-23+), best month for theory.
- "Bolton test centre: how to get there / parking / waiting room" (only with verified facts).
- Retake rules and fees page (GOV.UK: fees, 10 working-day notice, 3 working days between tests).
- Learner-group pages (over 25s, parents, shift workers, nervous drivers exist) - write only generic, accurate guidance.
- Province comparison pages: Bolton vs Wigan/Salford/Manchester centres if DVSA data added to _data/dvsa_centres_gm.json.
