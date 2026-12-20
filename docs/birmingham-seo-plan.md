# Birmingham SEO: competitor audit, market map and page architecture (December 2026)

Goal: rank DriveSQ for every driving-school search in Birmingham: the big head terms ("driving lessons Birmingham"), every service, every neighbourhood and every niche question. To do that, we publish pages that are more useful than any competitor's, using official data nobody else uses well. The DriveSQ Portal app is the headline difference.

Research method: web searches on 13–14 December 2026 (titles, URLs, prices and offers shown in results). Competitor sites could not be opened directly from our build environment, so details are what their pages show in search. Data: DVSA tables DRT122A–F and DRT112A (GOV.UK, OGL) and OS Code-Point Open postcodes and wards.

---

## 1. Who competes for Birmingham searches

| Competitor | Type | How their Birmingham pages are built | Prices and offers seen | Own learner app |
|---|---|---|---|---|
| Rated Driving (rateddriving.com) | National matching service | **Service × area grid**: driving lessons, driving instructors, female instructors and intensive courses × Birmingham, Erdington, Selly Oak, Sutton Coldfield… Also an "intensive costs 2025" article | "From £35/hr"; intensive cost guide | Not advertised |
| driveJohnson's | National school | One page per area (Birmingham, Edgbaston, Selly Oak, Small Heath, Erdington, Kingstanding, Sutton Coldfield…); branch addresses on Bristol Road and Coventry Road | Postcode-only prices; claims a "92–93% first-time pass rate" (its own figure) | Not advertised |
| Bill Plant | National franchise | Hub plus area pages (Harborne, Kings Heath, Acocks Green, Erdington, Sutton Coldfield, Elmdon); a "Birmingham test centres" blog post | "From £35"; each instructor sets their own price; no intensive courses in Birmingham | Not advertised |
| PassMeFast | Intensive broker | Birmingham hub plus area pages (e.g. Small Heath) plus a page per test centre | 10 hours from £565, 40 hours from £1,780 | Not advertised |
| LDC (learnerdriving.com) | Franchise | Birmingham hub plus a "B postcode" page | Prices not shown in results | LDC Driving Skills (theory/skills) |
| My Four Wheels | National school | Location pages (Birmingham, Selly Oak, Kings Norton) plus a mock-test page | From £28 single, £260 for 10 | Theory software |
| The AA, BSM | National schools | City page plus Sutton Coldfield page; AA quotes centre pass rates (out of date: South Yardley 32%) | Intro offers | Not advertised |
| Just Pass, Just Drive, i Love Drive | Regional schools | Female/automatic/intensive pages for Birmingham; "pass guarantee" claims | Varies | Not advertised |
| RSM Driving School (B10) | Regional school | Area pages; about 900 Trustpilot reviews (4.9) | £35/hr | Not advertised |
| Local independents | Aceway (2 hrs £60 manual, £62 automatic), 1Driving (B28, ex-examiner), Select Drive (Quinton/Harborne), Brum Driving School, Birmingham Automatic Driving School (B38), Learn2Drive, MNM Automatic, KXR, Ladies 1st / Girlpower (female instructors, Acocks Green) | Home page plus Google, Trustpilot and FreeIndex reviews | £22–£40/hr | None |
| Data and directory sites | passrates.uk, Veygo, drivingtesttips.biz, Yell, Thomson Local, Bark, FreeIndex, Total Drive | Rank for test-centre and "near me" searches | — | — |

### What wins in Birmingham
1. **Service × place grids.** Rated Driving and driveJohnson's cover dozens of Birmingham districts with near-identical templates. Volume, not depth.
2. **Test-centre pages.** passrates.uk, Veygo and PassMeFast own "Kingstanding / Garretts Green / South Yardley / Kings Heath test centre" searches. Their figures disagree and are often a year or more old (the AA still shows South Yardley at 32%).
3. **Price signals in titles** ("from £35/hr", "£28 a lesson", "first lesson £15").
4. **Reviews** on Trustpilot and Google, which carry the independents.

### Gaps nobody fills
- **No school uses the 2025-26 DVSA data** for all five Birmingham centres: pass rates by age, by month, first attempt, automatic, female/male, cancellations and November 2026 median waits.
- **Nobody explains Sutton Coldfield test centre's absence**: DVSA tables show no car tests there after 2023-24, but directories still list it.
- **Nobody compares Birmingham's theory test pass rate** (40.6% in 2025-26 against 44.8% nationally; Sutton Coldfield 42.6%).
- **No local guides for Birmingham's hardest roads**: Spaghetti Junction (M6 J6), the A38 Queensway tunnels, the Middleway, the Clean Air Zone.
- **No neighbourhood page shows real local data**: the postcode sectors, the distance to each test centre and the matching pass rate.
- **No school offers its own App Store app** for lessons, progress, 700+ theory questions and 14 mock tests. That is DriveSQ's single biggest difference.

---

## 2. The search-term universe

| Group | Examples | Pages that answer it |
|---|---|---|
| Head terms | driving lessons Birmingham, driving school Birmingham, driving instructor Birmingham | Landing, hub, best school, near me |
| Services | automatic, intensive / crash course / fast pass, female instructor, cheap, block booking, nervous, refresher, Pass Plus, motorway | 18 service pages |
| People | 17-year-olds, students (UoB, Aston, BCU, UCB, Newman), NHS staff (QEH, Heartlands, City), mature learners | Service pages |
| Places | driving lessons Erdington / Sutton Coldfield / Selly Oak / Small Heath / Kings Heath… | 42 area pages |
| Place × service | automatic driving lessons Sutton Coldfield, female driving instructor Small Heath, intensive course Erdington… | 36 grid pages |
| Test centres | Kingstanding test centre pass rate, Garretts Green test routes, easiest test centre Birmingham | Centre pages, compare, easiest |
| Data questions | Birmingham pass rate, best month for a test Birmingham, waiting times Birmingham, pass rate by age | Data pages |
| Local road fears | Spaghetti Junction learner, Clean Air Zone learner, city centre driving | Topic pages |
| Theory | theory test Birmingham pass rate, theory test centres Birmingham | Theory page |
| App | driving lesson app Birmingham, learner driver app | App page |

---

## 3. Architecture (approved; Phase 1 is being built now)

### Tier 0: money pages (5)
- `driving-lessons-birmingham.html`: the landing page (prices, app, centres, areas, compare, booking).
- `birmingham.html`: the hub with every Birmingham page.
- `birmingham-driving-schools-compared.html`: what every competitor publishes, side by side.
- `driving-lesson-app-birmingham.html`: the DriveSQ Portal app (App Store) and what it does for Birmingham learners.
- `driving-lessons-cost-birmingham.html`: published Birmingham prices compared, plus what a full course costs.

### Tier 1: test centres and data (10)
- `kingstanding-driving-test-centre-pass-rate-wait-time.html`: new; the other four Birmingham centres already have pages.
- `birmingham-driving-test-centres-pass-rates.html`: Birmingham's 5 centres plus the 8 nearest outside the city.
- `easiest-driving-test-centre-birmingham.html`
- `birmingham-driving-test-waiting-times.html`
- `birmingham-driving-test-pass-rate-by-age.html`
- `best-month-driving-test-birmingham.html`: 2025-26 month by month for each centre.
- `birmingham-driving-test-cancellations.html`
- `birmingham-first-time-pass-rate.html`
- `sutton-coldfield-driving-test-centre.html`: where Sutton learners test now.
- `birmingham-theory-test-pass-rate.html`

### Tier 2: Birmingham road guides (2)
- `spaghetti-junction-learner-drivers.html`
- `birmingham-clean-air-zone-learner-drivers.html`

### Tier 3: service pages (18)
- Automatic, intensive, female instructor, cheap, block booking, nervous, refresher, Pass Plus, motorway, 17-year-olds, students, NHS staff, evening and weekend, near me, first lesson, mock test, mature learners, best school.
- File names follow `<service>-birmingham.html`.

### Tier 4: neighbourhood pages (42)
- `driving-lessons-<area>.html` for each of 42 areas built from Birmingham's 69 wards.
- Every page shows:
  - the wards, postcode districts and sectors (OS Code-Point Open);
  - the main roads and landmarks;
  - the distance to all five Birmingham test centres, with each centre's 2025-26 pass rate, first-attempt and automatic rates, and November 2026 median wait;
  - a note on what driving there is like;
  - the app;
  - nearby areas.

### Tier 5: service × area grid (36)
- Automatic, intensive and female instructor × 12 high-demand areas: Sutton Coldfield, Erdington, Selly Oak, Kings Heath, Small Heath, Hall Green, Edgbaston, Harborne, Handsworth, Northfield, Acocks Green, Kingstanding.

**Phase 1 total: about 113 pages.**

### Linking
- **Hub and landing page:** link everything.
- **Each service page:** links its 12 grid pages and the landing page.
- **Each area page:** links its nearest test-centre page, its grid pages (if any), 6 neighbouring areas and the services.
- **Each grid page:** links its area, its service page and its sibling areas.
- **Existing pages:** the four Birmingham centre pages and the Solihull hub link to the Birmingham hub.

### Rules (non-negotiable)
- **Prices:** only DriveSQ's published prices (£35/hr for 2 hours or more, £40 single, 10 hours £350, first 10 hours £330 for new learners, £320 NHS and students).
- **Coverage:** availability is confirmed by postcode before anything is paid. No promise that an instructor is on every street.
- **No invented content:** no invented reviews, no pass-rate claims for DriveSQ, no "#1" claims, and no aggregateRating schema on Birmingham pages.
- **Facts:** every fact is sourced from GOV.UK, DVSA, Brum Breathes, National Highways or OS, with a link.
- **Competitors:** described only by what their own pages show, linked with `rel="nofollow"`, with no disparagement.

## 4. Phase 2 (built 14 December 2026)
- **36 postcode district pages** (`driving-lessons-b1.html` … `driving-lessons-b76.html`). Each shows its wards, every postcode sector with its nearest test centre, distances to all five centres with DVSA figures, and its named streets (OS Open Names). B25–B28 and B33–B37 already had pages from the Solihull build and are linked.
- **5 "roads around the test centre" guides** (`<centre>-driving-test-routes.html`). Every named road within a mile of each centre; DVSA doesn't publish routes, and the pages say so.
- **Service × area grid extended to all 42 neighbourhoods** (126 pages: automatic, intensive, female instructor).
- **Test-centre positions now come from OS Code-Point Open** for the centre postcodes, so all distances were recalculated.

Total Birmingham pages: 244.

## 5. Phase 3 (after Search Console data, about 4–6 weeks)
- **Grid expansion:** extend the grid to the areas that earn impressions (manual, cheap and nervous × area).
- **Black Country and nearby towns:** West Bromwich, Smethwick, Oldbury, Halesowen, Dudley, Walsall, Wolverhampton, Lichfield and Tamworth, using the Wednesbury, Dudley, Wolverhampton, Featherstone and Lichfield centre data already built in `_data/dvsa_centres_brum.json`.
- **Reviews:** a "Google reviews" link per area once the Birmingham Google Business Profile has reviews.
- **Instructor recruitment:** a Birmingham recruitment page (ADI and PDI) to grow real coverage behind the pages.

## 6. driveJohnson's audit (14 December 2026)

driveJohnson's is the strongest all-round Birmingham competitor. On 14 December 2026 we fetched its sitemaps and 26 West Midlands area pages directly. Everything below is what those pages showed that day.

### How their site is built
- WordPress with Yoast. The sitemaps hold 1,129 pages: **812 "areas we cover" pages** across the UK, 242 instructor profiles, about 200 learning-centre articles and 38 blog posts.
- There are 26 area pages for Birmingham and the West Midlands. The Birmingham-specific ones are Birmingham, Edgbaston, Selly Oak, Northfield, Harborne, Handsworth, Kingstanding, Perry Common, Great Barr, Erdington, Sutton Coldfield, Boldmere, Small Heath, Hall Green, Kings Heath, Yardley Wood, Quinton and Castle Bromwich. They also have pages for Solihull, Shirley, Knowle, West Bromwich, Smethwick, Oldbury, Walsall, Dudley and Halesowen.
- Each page is about 900–2,000 words and about 65–87 KB of HTML.
- Every page uses the same template: H1 "Driving Lessons In X", a "No. 1 Driving School in X" block, "Extras other schools can't offer", a Trustpilot block, FAQs, a callback form and "Where to find us" (Suite 8b, Chip Close, B38 8XF).
- Titles mix "Cheap", "Quality", "Affordable", "Trusted" and "Established", and one says "Halesown". Descriptions are hand-written. Some mention a sale.

### What they do well (and what we did about it)
| Their strength | What we have or did |
|---|---|
| A **live "Recent success stories" feed** with first names, driver faults, the date (the day before we checked) and the instructor's name, linking to the instructor's profile. It appears on about 18 of the 26 pages. | We **cannot copy this honestly yet**: there are no real Birmingham passes. Phase 3: once there are real passes and consent, show them from the app's data. This is the most powerful freshness signal they have. |
| **Instructor profile pages** (242) showing covered postcodes, languages spoken and opening hours. | Phase 3: real DriveSQ Birmingham instructors, each with covered postcodes and **languages** (Urdu, Punjabi, Bengali and others matter in Birmingham). Never invent them. |
| A "no-quibble refund on unused block lessons" message on every page. | **Done:** a "Your money is protected in X" section on all 244 pages. It is backed by our published terms (14-day cooling-off, unused hours refunded minus hours taken at £35, full refund if we can't find an instructor, free moves with 24 hours' notice) and has worked examples. It is more specific than theirs. |
| FAQs about anxiety, a bad experience with another school, the first lesson, test routes and female instructors. | **Done:** the same questions answered for each place (the nervous-learner answer names a local main road, the routes answer names the nearest centre) on area, district, grid and landing pages, **with FAQPage schema**. Their pages have no FAQ schema. |
| A "Test tip of the month" from a named local instructor. | Our route guides already list every named road within a mile of each centre. Named tips can come with real instructors. |
| Celebrities, "National Driving School of the Year", a 4.9 Trustpilot score, "92% first-time pass rate" and "26 hours average". | We don't make claims we can't prove. We answer with published prices, published terms and DVSA data. |
| A learner app ("observe your instructor feedback"). | Ours is a full app with its own landing page, App Store listing and MobileApplication schema: booking, progress, 700+ theory questions and 14 mock tests. |

### Where they are weak (and where we already win)
1. **Prices hidden behind a postcode** on every area page and the prices page. We publish £35/hr, £330 and £350 in titles, descriptions and on every page.
2. **Stale DVSA data.** Where they show test centres (Kings Heath, South Yardley and Shirley on about 9 pages), the figures are first-attempt rates for 2021-22 to 2023-24 with no waiting times. 17 of the 26 pages show no centre data at all. We show 2025-26 overall, first-attempt and automatic rates plus November 2026 median waits for all five centres, on every page.
3. **Schema.** They have only Organization, WebSite, WebPage and BreadcrumbList. There is no LocalBusiness or DrivingSchool, no FAQPage and no ratings. We have DrivingSchool (no rating), FAQPage, BreadcrumbList and MobileApplication.
4. **A template bug on the Birmingham page.** The "Popular Areas In Birmingham" section links to 24 **Greater Manchester** towns (Bury, Oldham, Rochdale, Salford and others). It links to none of their own Birmingham areas, so it passes no internal link equity to them. Our hub and landing page link all 42 areas, 36 postcode districts and 5 route guides.
5. **Coverage depth.** They have 18 Birmingham neighbourhood pages, no postcode-district pages, no automatic, intensive or female-instructor pages per area, and no test-route pages. We have 42 areas, 36 districts, 36 service-by-area pages, 5 route guides and 16 data guides.
6. **Generic, old reviews.** On the Birmingham page the reviews date from 2020–21, name instructors outside Birmingham, and the panel says "Based on 31 customer reviews".
7. **Page weight.** Their pages are about 65–87 KB of HTML. Ours were about 330 KB because about 270 KB of CSS and JS was repeated inline. **Done:** that code now lives in content-hashed files under `assets/dsq/` (cached once, safe to cache forever). An area page is now about 75 KB.

### What still decides the ranking (not code)
Their domain has about 20 years of links and a Google Business Profile at B38 8XF with hundreds of reviews. Better pages alone won't overtake that. The order of work stays the same: Birmingham instructors → Google Business Profile → real reviews and pass photos → instructor profiles → local links (colleges, universities, community groups).

## 7. Phase 4: the DriveSQ Student Portal (built 14 December 2026)

The portal is the one thing most Birmingham schools can't match, so it is now advertised everywhere. Every feature named comes from the live portal (`student.html`).

- **On all 254 pages:** the app section is now "The DriveSQ Student Portal for X learners". It shows 6 of the 12 headline features (all 12 on the landing and app pages), a "Most schools vs DriveSQ" row, and a link to all 20 features.
- **Landing page:** a new "Why the portal makes DriveSQ different" section with an 11-row comparison table and links to every portal page.
- **10 new pages** (group "Student portal" on the hub):

| Page | Main search terms |
|---|---|
| student-portal-birmingham.html | student portal driving school, driving school app Birmingham |
| learner-driver-app-birmingham.html | learner driver app, best app for learner drivers |
| book-driving-lessons-online-birmingham.html | book driving lessons online Birmingham |
| driving-lesson-progress-tracker-birmingham.html | driving lesson progress tracker, driving syllabus |
| theory-test-practice-birmingham.html | theory test practice Birmingham, mock theory test |
| driving-test-readiness-checklist-birmingham.html | am I ready for my driving test |
| stopping-distances-calculator-birmingham.html | stopping distances, stopping distance calculator (a working tool, likely to attract links) |
| change-driving-instructor-birmingham.html | change driving instructor, unhappy with driving instructor |
| driving-school-with-app-birmingham.html | best driving school Birmingham, driving school with app |
| driving-test-day-birmingham.html | driving test day, what to bring to driving test |

The real portal data these pages use: 33 syllabus topics in 5 groups, the 4 rating levels, the 6-point readiness checklist, 9 video lessons, 8 achievement badges, reschedule and change-instructor requests, lesson ratings, and chat with push notifications.

**Next:** App Store screenshots on the portal page (they need images from the app); a short screen-recording video (VideoObject schema); and Android users told about home-screen install on every page.

## 8. Phase 5: real screenshots, pass photos and instructor recruitment (built 14 December 2026)

- **Screenshots** (`img/portal/`, 14 images at 480 px wide in WebP format) come from the owner's iPhone.
  - Screens that showed learners' names, phone numbers, emails, addresses or map locations were **left out**: the instructor's pupil profile, a referral card, the add-lesson list, pupils by distance, and the pupil map.
  - On two screens, names are blurred.
  - The theory screen was left out because it showed "0 questions" while loading.
- **Where the screenshots appear:** a 4-screen strip in the app section of every Birmingham page; a full gallery on the student-portal page; the right screens on the tracker, learner-app and change-instructor pages; and the instructor screens on the recruitment pages. The URLs are also listed in the MobileApplication schema.
- **Pass photos** (`img/passes/`) appear on the landing, portal, school-with-app and all 42 area pages. They are captioned honestly as Greater Manchester passes, and each area page starts the set at a different photo so pages don't all look the same.
- **Instructor recruitment** (group "Instructor jobs" on the hub, a section on the landing, and links from the 8 existing pages). Every figure comes from `instructor-package-terms.html`, GOV.UK, or the fees on our ADI Part 3 pages.

| Page | Main search terms |
|---|---|
| driving-instructor-jobs-birmingham.html | driving instructor jobs / vacancies Birmingham, ADI jobs |
| become-a-driving-instructor-birmingham.html | become a driving instructor Birmingham, ADI training |
| driving-instructor-franchise-birmingham.html | driving instructor franchise Birmingham, cheap franchise |
| trainee-driving-instructor-birmingham.html | PDI jobs, trainee driving instructor Birmingham |
| driving-instructor-app-birmingham.html | driving instructor app, instructor diary app |

**Note:** `driving-instructor-jobs-manchester.html` still says "no weekly franchise fees", which contradicts the weekly packages in `instructor-package-terms.html`. One of them needs updating.

## 9. Phase 6: every named Birmingham place (98 pages)

- Source: OS Open Names "Suburban Area" places inside Birmingham that had no page, kept only where there are at least 60 postcodes within 800 m and 8 named roads within 700 m (`build_birmingham_places.py` → `_data/birmingham_places.json`). Queslett and Streetly dropped as too thin.
- Picks up the names that were only the second half of a combined area page (Aston, Yardley Wood, Ward End, Sparkbrook, Tyseley, Hockley, Tile Cross, Cotteridge, Frankley, Rubery, West Heath, Oscott, Wylde Green, Pype Hayes…), so "driving lessons Aston" has an exact-match page.
- Each page is measured from its own point: postcode district, ward, postcodes and sectors within ½ mile, every named road within 700 m, stations and places within 2 km, colleges and hospitals within 2.5 km, distance and DVSA pass rate/wait for all five test centres, money protection, store card and app section.
- Linked from the parent area page ("Every part of X we cover") and the hub group "Every Birmingham place"; each links back to its area, district, nearest centre routes and the service × area pages.

## 10. Phase 7: search terms that still had no page (6 pages)

manual-driving-lessons, failed-driving-test, car-for-driving-test, driving-lessons-foreign-licence, how-many-driving-lessons and provisional-licence (all `-birmingham.html`, `generate_birmingham_services2.py`). Rules quoted from GOV.UK (10 working days to a retest, appeals can't change a result, own-car rules, 185 days' residence and £34 for a provisional, the non-GB licence checker). Manual pass rates are derived (all tests minus automatic) and labelled as such. The free test car repeats what the site already says for DriveSQ learners. Added to the service chips on every service page.

## 11. Entity schema

The Birmingham `DrivingSchool` (landing page) now has `parentOrganization` → the sitewide `/#school` entity and `sameAs` → the App Store listing, Instagram and the Google profile, so Google can tie the school, the app and the profile together. The `MobileApplication` publisher points at `/#school`. Every other local page (331) carries a `Service` with `areaServed` = its place and `provider` → the Birmingham school.

## 12. Phase 8: manual by area, campuses, hospitals and GOV.UK guides (December 2026)

70 new pages (433 Birmingham pages in total).

- **Manual lessons in each of the 42 areas** (`manual-driving-lessons-<area>.html`). The manual pass rate is worked out from DVSA figures (all tests minus automatic tests) and labelled as such on every page.
- **23 campus and hospital pages** (`driving-lessons-near-<name>.html`): 14 universities and colleges, 9 hospitals. Only measured facts: distances to the five test centres, nearest areas and places, and the £320 student/NHS price.
- **Five guides** built on GOV.UK/DVSA text: show me, tell me questions (all 21); DVSA's top 10 reasons for failing; test manoeuvres; practising with family; automatic or manual (with both pass rates per centre).
- **Correction:** GOV.UK now says the test involves "around 35 minutes" of driving. Six places that said 40 minutes were changed.

## 13. Phase 9: measured road data and the SQ Driving School section (20 December 2026)

**Search check, 20 December 2026.** Searches for "driving lessons Birmingham", automatic/intensive and area terms (Erdington, Sutton Coldfield, Selly Oak)
still return the same field as section 1: BSM, the AA, Bill Plant, PassMeFast, driveJohnson's, My Four Wheels, Rated Driving, Totaldrive, LDC, Acclaim,
plus local schools on Google Business Profile (Aceway, Pass Track, KXR Learn2Drive, MNM Automatic) and directories (Airtasker, FreeIndex, Groupon).
Their pages lead with price, instructors and reviews; none of the results showed measured road data for an area or a test centre.

**What was added on drivesq.co.uk.**
- `build_birmingham_roads.py <OS Open Roads folder>` (tiles SP, SO, SK, SJ) writes `_data/birmingham_roads.json`: roundabouts, small roundabouts,
  dual carriageway, A/B roads, slip roads, dead ends, junctions and nearest motorway junctions within a mile of the 42 areas, 98 named places,
  23 campuses and hospitals and 5 test centres. The measuring code is shared with Greater Manchester (`build_gm_roads.measure`).
- `generate_birmingham_roads.py` + `generate_roads_common.py`: a "What you'll meet on the road" section and FAQ on every area, place, campus,
  hospital and test-route page, and `birmingham-roads-for-learners.html` comparing all of them.
- The sitemap date now changes only for pages whose content changed. `tools/tests/birmingham.js` selects pages by the generator's marker, not by date.

**What was added on sqdrivingschool.com.** A Birmingham section that did not exist before: `driving-lessons-birmingham.html` and
`birmingham/<area>.html` for the 42 areas (`_build/pages_birmingham.py`). Each area page is a 10-hour lesson plan written from that area's own numbers
(quiet roads, junctions, roundabouts, faster roads, test-style driving), with the Student Portal app and one link to the DriveSQ data page.
DriveSQ area pages link back to the plan. To refresh: run `generate_birmingham.py`, copy `_data/sq_export_birmingham.json` to
`sqdrivingschool/_build/data/drivesq_birmingham.json`, run `python3 _build/build.py` there.

**Roles.** DriveSQ = the data (full tables, streets, DVSA results, waits). SQ Driving School = the plan. Neither copies the other's text.
