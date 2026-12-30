# Ludo Kick - Fun Unlimited

A Ludo game with classic pieces and a Fun mode with little people and animals.

- `index.html` is the whole game. It needs no build step.
- `lib/fb.js` is built from `src/fb.js` (Firebase sign in and cloud save).
- `firestore.rules` (accounts) and `database.rules.json` (online rooms) are the database rules. Paste each in Firebase under its own Rules tab.

Character bodies and animations: KayKit Adventurers by Kay Lousberg (CC0).

The Android app is built by GitHub (Actions, "Android app") from the folder `app`. The signed APK is under Releases.
