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
