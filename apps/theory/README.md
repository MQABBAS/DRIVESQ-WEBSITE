# DriveSQ Theory Pack: iPhone and Android app

The app is the web app in `/sq-theory`, wrapped with Capacitor so it can go on the App Store and Google Play.
It runs fully offline: every question, clip and picture is inside the app.

Live web version (installable from the browser): https://www.drivesq.co.uk/sq-theory/

## What you need

- A Mac with Xcode (iPhone build) and an Apple Developer account (the one that holds DriveSQ Portal).
- Android Studio (Android build) and a Google Play Console account (one-off £20 / $25 fee).
- Node.js 20 or newer.

## First time

```
cd apps/theory
npm install
npm run build:www
npx cap add ios
npx cap add android
npx capacitor-assets generate --iconBackgroundColor '#000000' --splashBackgroundColor '#0b0b0d'
```

`capacitor-assets` reads `assets/icon.png` (1024 x 1024, supplied) and makes every icon and splash size.

## iPhone builds with Codemagic (no Mac needed)

The iOS project (`ios/`) is committed, with the icon, splash, iPhone-only, portrait-only and
"no encryption" settings already made. Codemagic workflow: `ios-theory` in `codemagic.yaml`
at the repository root. It uses the same App Store Connect API key integration (`Codemagic`)
and `signing` group as the Portal app. Start it by hand in Codemagic; it uploads to TestFlight.
Fill in `APP_STORE_APP_ID` once the app exists in App Store Connect.

## Every release (on a Mac)

```
npm run ios        # builds www, syncs, opens Xcode
npm run android    # builds www, syncs, opens Android Studio
```

In Xcode: choose the DriveSQ team, set the version, then Product > Archive > Distribute App.
In Android Studio: Build > Generate Signed App Bundle, then upload the `.aab` in Play Console.

## When the questions change

Edit `theory-questions.js` in the repository root, then run from the root:

```
python3 generate_resources.py        # website topic pages
python3 tools/build_sq_theory.py     # app data file and offline cache
```

The web app updates as soon as it is pushed. The store apps need a new release (`npm run ios` / `npm run android`).

## Store answers

- Privacy: the app collects no data. Progress is stored on the device only.
- Age rating: 4+ / Everyone.
- Category: Education.
- The questions are DriveSQ's own, not DVSA's. Say so in the listing (see `STORE_LISTING.md`). Do not use the words "official" or the DVSA logo.
