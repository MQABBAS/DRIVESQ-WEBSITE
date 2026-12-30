# Refreshing the Greater Manchester data (quarterly)

Source: GOV.UK "Car driving test data by test centre" (DVSA, Open Government Licence v3.0).
Files used: DRT122A (pass rates by test centre), DRT122C (first attempts by test centre), DRT121F (top 10 faults).

1. Download the three .ods files from https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre
2. Extract with `python3 tools/dvsa_ods_parse.py FILE.ods "SheetName1,SheetName2" out.json`
3. Rebuild `academy/data/gm-test-centres.json` (same shape as the current file: national, centres, months, first, faults).
4. Commit and push. The Academy tools read this file, so no code change is needed.

Greater Manchester centres in the DVSA list: Cheetham Hill, West Didsbury, Sale, Bury, Bolton, Atherton, Rochdale and Bredbury (each shown as "(Manchester)"). Hyde appears only in older years.

## Greater Manchester data pages (generate_gm.py, December 2026)

`python3 generate_gm.py` writes 19 pages from `_data/dvsa_centres_gm.json` and links them from 39 existing Manchester pages:

- a DVSA data page for each of 8 test centres (`<centre>-driving-test-centre-pass-rate-wait-time.html`; Bolton already had one);
- 7 region-wide pages: all 9 centres compared, waiting times, first-time pass rates, pass rate by age, men and women, best month, cancelled tests;
- 4 guides shared with Birmingham (reasons for failing, manoeuvres, private practice, automatic or manual). Show me, tell me was skipped because `show-me-tell-me-questions-manchester.html` already exists.

After a data refresh, rebuild the JSON and run the script again. It never overwrites a page it did not write.

## Every Greater Manchester place (generate_gm_places.py, December 2026)

1. `python3 build_gm_places.py <Code-Point Open folder> <OS Open Names folder>` writes `_data/gm_places.json`. Both datasets come from the OS Data Hub downloads API (CSV, GB).
2. `python3 generate_gm.py && python3 generate_gm_places.py` writes 742 pages:
   - 686 place pages, one for every named place in the ten boroughs that has no page yet. A place qualifies only with 40+ postcodes within 800 m and 12+ named roads within 700 m.
   - 35 college, university and NHS hospital pages (hand-checked list in `SITE_OK`).
   - 9 test-centre road guides: every named road within a mile of each centre.
   - 10 borough hubs, 1 Greater Manchester hub, and the app page `driving-lesson-app-manchester.html`.
3. The 79 places that already had a page keep it. Those pages, and the ten borough pages, get a block linking to their borough hub, nearby places and the app.

Each place page uses only measured facts: roads, postcodes, sectors, stations, schools, hospitals, nearby places, and the distance to each test centre with its DVSA pass rate and wait. Pages never overwrite a file this script did not write.

## Road features and the two-site plan (December 2026)

**What competitors publish.** The schools ranking for Manchester, Oldham and Stockport searches (the AA, BSM, Bill Plant, driveJohnson's,
PassMeFast, Rated Driving, Totaldrive, My Four Wheels, LDC) publish long town pages built from instructors, prices, reviews, nearby areas,
test tips and, at most, one pass rate for the local test centre. None of the pages we read publishes measured road data for a place.

**What we added.** `build_gm_roads.py <OS Open Roads folder>` reads OS Open Roads (tiles SD and SJ, shapefiles from
`https://api.os.uk/downloads/v1/products/OpenRoads/downloads`) and writes `_data/gm_roads.json`: for every place, college, hospital and
test centre, counted within one mile: full-size roundabouts and the roads they are on, small (mostly mini) roundabouts, miles of dual
carriageway, A road, B road and motorway, slip roads, junctions, dead ends, total road length and the three nearest motorway junctions.
`generate_gm_places.py` shows it as "What you'll meet on the road" on every place page, college/hospital page and test centre roads guide,
adds `greater-manchester-roads-for-learners.html` (test centres, boroughs and every place compared) and puts a measured block
(three nearest test centres with DVSA results, plus the road table) on the older hand-made place pages between the `DSQ-GM-PLACES` markers.

**How the two sites work together.** drivesq.co.uk holds the data: full road tables, street lists, DVSA results and waits.
sqdrivingschool.com holds the lesson notes: pick-up points, the roads lessons use, a 10-hour plan. They do not copy each other.
- `generate_gm_places.py` writes `_data/sq_export.json` (short facts per place). Copy it to `sqdrivingschool/_build/data/drivesq_places.json`
  and run `python3 _build/build.py` there: each matching neighbourhood page gets a short "by the numbers" table and one link to the DriveSQ data page.
- `_data/sq_hoods.json` lists the SQ neighbourhood pages that have lesson notes; the DriveSQ page for the same place links to them.
- Both sites therefore quote the same figures. When DVSA data changes, rebuild DriveSQ first, copy the export, then rebuild SQ.

Rules that still apply: counts are not test routes (DVSA does not publish routes) and the pages say so; no rankings claims, no invented reviews.

## Free learning resources (December 2026)

`generate_resources.py` (run it LAST, after `generate_gm.py`, `generate_gm_places.py` and `generate_birmingham.py`, because it adds a link block
between `DSQ-RESOURCES` markers to pages those scripts rewrite) builds 13 pages on a light, printable template (`dsq-resources.css`, `dsq-resources.js`):
- `free-learner-driver-resources.html`: hub.
- `theory-test-practice-questions.html` and eight `theory-test-questions-<topic>.html`: 30 questions per topic as plain HTML (from `theory-questions.js`), so
  search engines can read them; the rest stay in `theory.html`. They are DriveSQ's questions, not DVSA's, and the pages say so.
- `driving-test-centre-finder.html`: postcode to nearest of the 14 Greater Manchester and Birmingham centres. Uses `dsq-sectors.js`
  (`build_sector_points.py <Code-Point Open folder>`); the postcode never leaves the browser.
- `learning-to-drive-at-17-guide.html`: one printable page of GOV.UK steps and fees, with no DriveSQ prices, for schools to print or link to.
- `learner-driver-progress-checklist.html`: the 27 skills, 8 groups and 5 levels of DVSA's driver's record (OGL v3), saved in the browser.
PDFs: start `python3 -m http.server 8765`, then `node tools/make_resource_pdfs.js` writes `downloads/*.pdf` (guide = 1 page, checklist = 2).
When a GOV.UK fee changes, edit `guide()` and the theory facts, rerun, and remake the PDFs.

## DriveSQ Learning Centre (added 20 December 2026)

The free resources hub (`free-learner-driver-resources.html`) is now the **DriveSQ Learning Centre**. `generate_resources.py` still owns the page shell and must run **last**; it calls `generate_learning.py` for the new pages.

| Page | What it is | Source |
|---|---|---|
| `road-signs-trainer.html` | Quiz on 141 official signs, missed signs come back first | Highway Code images (OGL v3) in `img/hc/`, list in `_data/hc_images.json` |
| `uk-road-signs-and-meanings.html`, `road-markings-explained.html`, `traffic-lights-and-motorway-signals.html` | Picture reference pages | Highway Code |
| `stopping-distance-calculator.html` | Thinking, braking, overall; dry, wet, ice | Highway Code rules 126, 227, 230 |
| `hazard-perception-practice.html` | Six animated clips scored 5 to 0 (our own animations, not DVSA clips) | GOV.UK scoring rules |
| `theory-test-flashcards.html` | The 240 checked questions as spaced-repetition cards | `theory-questions.js` |
| `driving-lesson-cost-calculator.html` | Lessons at DriveSQ prices plus GOV.UK fees | Prices in `dsq-learning.js` — **update there if prices change** |
| `types-of-pedestrian-crossing.html`, `uk-speed-limits-by-vehicle.html`, `driving-glossary.html`, `theory-test-day-guide.html` | Guides | Highway Code rules 124, 191 to 199; GOV.UK theory test pages |
| `theory-test-centres-greater-manchester.html`, `theory-test-centres-birmingham.html` | Theory centre addresses | GOV.UK "Find a theory test centre", checked 20 December 2026 — **re-check addresses each quarter** |

- Tools run from `dsq-learning.js` (hand-written). Progress is saved in the browser under `dsq_lc_v1`; nothing is sent to the server.
- `link_in()` puts a "Free DriveSQ Learning Centre" strip (marker `<!-- DSQ-LC -->`) above the footer of every public page: canonical, indexable, with a footer. About 7,590 pages. It replaces the old `DSQ-RESOURCES` block.
- SQ Driving School links to the Learning Centre from its footer (`_build/layout.py`).
- Competitor check (20 December 2026): of the schools checked, none had a free on-site road signs trainer, stopping distance calculator, flashcards or hazard click practice without a login or app. driveJohnson's sells theory training for £6.99; PassMeFast has theory centre and test centre pages, which the two theory centre pages answer. Only driveJohnson's was read directly; the others came from search results.
- **Learning Centre box (`generate_lc_promo.py`)**, called from `link_in()`: a "Free DriveSQ Learning Centre for {area} learners" box (markers `<!-- DSQ-LCP -->`) placed before the second section of every Greater Manchester and Birmingham page, about a fifth to a third of the way down. It names the page's area (longest place name in the title or H1, else a postcode district) and its nearest theory test centre by straight-line distance from OS Code-Point positions. Instructor recruitment and ADI Part 3 pages are skipped; Learning Centre pages are skipped. About 7,530 pages, 6,660 of them with a named area.

## DriveSQ Theory Pack app (`/sq-theory/`)

A single-page app that installs from the browser and works offline. Capacitor project for the App Store and Google Play: `apps/theory` (see its README).

- Hand-written: `sq-theory/index.html`, `app.css`, `app.js` (core, practice, mock test), `app2.js` (hazard screens, signs, tools, stats, settings), `hazard.js` (14 clips, 15 hazards).
- Built by `python3 tools/build_sq_theory.py`: `data.js` (topics, key numbers, glossary, sign list, theory centres), icons, `manifest.webmanifest` and `sw.js` (from `tools/sq_theory_sw.tpl.js`). Run it after changing any app file or `theory-questions.js`, so the offline cache name changes and phones pick up the update.
- Questions come straight from `theory-questions.js`. All 700 were checked against The Highway Code on 20 December 2026 (240 earlier, 460 on that day; 75 corrected in total).
- Key numbers live in `FACTS` in `tools/build_sq_theory.py`. Re-check them, and the theory centre addresses, each quarter.
- Progress is stored in the browser under `sqtc_v1`. Nothing is sent to a server.
- The app is linked from the Learning Centre hub, the theory hub and the sitewide Learning Centre strip, and is in `sitemap-1.xml`.

## Lesson-type pages for every place (`generate_gm_services.py`)

One page per lesson type per Greater Manchester place, so "automatic driving lessons {place}" and similar searches land on a page about that place.

- Every place (763): automatic, manual, intensive course, female instructor. Towns only: refresher, prices ("cheap"), driving instructor. About 3,010 pages plus seven "every area" hubs.
- Run order: `generate_gm.py`, `generate_gm_places.py`, **`generate_gm_services.py`**, `generate_birmingham.py`, then `generate_resources.py` last, then `tools/build_sq_theory.py`.
- A page that already existed and was not written by our generators (no `id="gmFaq"`) is never overwritten: it is kept and linked instead. Places that share a name get a `-{borough}` suffix.
- What makes each page differ: the place's postcode district and sectors, nearest test centres and distances, DVSA automatic and manual pass rates, waits by month and women's and men's pass rates for those centres, and OS road counts within a mile.
- Each place's main page gets a "Lesson types in {place}" block (markers `DSQ-GM-SVC`); the GM hub gets links to the seven hubs (`DSQ-GM-SVCHUB`).
- Known limit: pages for neighbouring places are about 85% the same text. If Search Console shows them as "Crawled, not indexed", add more per-place content before adding more pages.

## The main Manchester page (generate_manchester_landing.py, December 2026)

`python3 generate_manchester_landing.py` rebuilds `driving-lessons-manchester.html`, the one page aimed at the search "driving lessons manchester".
Run it after `generate_gm.py` and before `generate_resources.py`.

- The booking form sits in the page header (beside the title on a computer, under it on a phone). The page frame (head, menu, footer) is copied from
  `greater-manchester-driving-test-centres-compared.html`, because the home page was redesigned and no longer has the dark header the generators expect.
- Refresh by hand when they change: `ENQ` (DriveSQ's own enquiry totals by postcode district; totals only, never anything about a person),
  `OTHERS` and `CHECKED` (other schools' published prices and the date they were read), and the GOV.UK fees in `cost_sec()`.
- Rules: no "number 1" or ranking claims, no quoted reviews (only the 5/5, 220+ Google banner), no test routes, every fact linked in the sources list.
- `improve.html` and `summer.html` are old copies of the home page: both are `noindex,follow` with a canonical to the home page, and neither is in the sitemap.

## The automatic Manchester page (generate_manchester_auto.py, December 2026)

`python3 generate_manchester_auto.py` rebuilds `automatic-driving-lessons-manchester.html` (title "Automatic Driving Lessons Manchester"). Run it straight after
`generate_manchester_landing.py`, which it imports.

- Its own material: `AUTO_M` in the landing generator (automatic share of DriveSQ's Greater Manchester enquiries by month, from the booking system; totals only),
  DVSA automatic test counts and pass rates per centre and for Great Britain, the GOV.UK licence rules, and the postcode test centre tool (`finder_sec()`).
- The postcode tool runs in the browser from `dsq-sectors.js`; centre positions come from each centre's postcode sector in `CPC`.
- Neither page talks about instructor badge types in its own sections. The site-wide footer notice is separate and unchanged.
- To refresh `AUTO_M`: count `waiting_list` rows with a Greater Manchester postcode by month, and those whose lesson type contains "auto".

## Bolton flagship page (`generate_bolton_landing.py`)

Builds `driving-lessons-bolton.html` in the same frame as the Manchester flagship (booking form in the hero). Run `python3 generate_bolton_landing.py` after `generate_manchester_landing.py`.
Refresh `ENQ_B` from `waiting_list` (postcodes BL1 to BL7, totals only; districts with fewer than 4 enquiries are grouped) and re-check the PassMeFast price note.
Rules: no instructor badge talk, no invented reviews, nothing about any one person.
