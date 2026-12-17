# Star Village v4.9 — full-screen group chats

Copy this update over v4.8. Keep your `.env`. No dependencies, Firebase rules, indexes or data structures change in this update.

Village chats now fills the entire app viewport by default on desktop and mobile. The main app sidebar, top toolbar, demo ribbon, page heading and bottom navigation are hidden while chatting. A compact header shows the Star Village logo, connection/demo status, Panic and Back to village.

Desktop retains the room list beside the conversation. Mobile uses the full width for either the room list or the selected conversation. Back to rooms changes groups; Back to village restores the normal app navigation. Existing membership, gender restrictions and message permissions are unchanged. WhatsApp conversations still open in WhatsApp; this update concerns in-app Village chats.

The message list scrolls independently while the composer remains at the bottom. The layout uses the dynamic viewport height and device safe-area padding. Text input is 16px. Profile completion, group requests and empty room states remain available.

This is full-screen inside the web app; it does not force the browser or operating system into kiosk/full-screen mode.

## Build and deploy

If v4.8 is already deployed, only Hosting needs updating:

```bash
set -a
source .env
set +a

npm test &&
npm run build:production &&
npx firebase-tools deploy \
  --only hosting \
  --project starvillage-glen-5320e \
  --account 218310269@edu.vut.ac.za
```

If you have not deployed v4.8 yet, use `--only firestore,hosting` instead, because WhatsApp groups and live polls need the v4.8 rules/index. The complete source ZIP includes that release. The update ZIP contains only changes since v4.8.

## Checks

60 existing unit/gateway tests pass. The standalone demo builds, generated JavaScript parses and the diff passes whitespace checks. Browser checks confirmed a full-width desktop viewport, a 390×844 mobile viewport with no horizontal overflow, the composer aligned to the bottom, a usable draft input, mobile Back to rooms and Back to village. A screenshot shows the final desktop demo layout. A physical phone keyboard test and the Nuxt production build were not run here; run the build above with your installed dependencies and .env. Your Firebase project has not been changed by this delivery.
