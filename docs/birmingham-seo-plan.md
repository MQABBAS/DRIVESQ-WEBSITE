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
