# Conference Contacts

A small private address book for people you meet at conferences. It installs on a phone or
computer from the browser, works offline, and syncs between devices.

Business cards are read from a photo on the device itself, using Tesseract. Photos are never uploaded.

This repository holds only the app's code. Contacts live in a Firebase project and are
readable only by the account they belong to (see `firestore.rules`).

## Develop

- `npm install`
- `npm run build` type-checks and builds to `dist`
- `npm test` checks how card text is sorted into fields (Node 22.18 or later)
- `npm run test:e2e` runs the app against local Firebase emulators. It needs Java 21 and Chrome;
  set `CHROME` to the Chrome executable's path.

Pushing to `main` publishes the app to GitHub Pages.

## Connect a Firebase project

1. Turn on Email/Password sign-in and add the user by hand.
2. Create a Firestore database and publish `firestore.rules`, pinned to that user's UID.
3. Put the web app's config in `src/firebase-config.ts`.
