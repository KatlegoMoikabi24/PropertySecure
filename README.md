# Star Village 4.0

Start with [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md). The hosted Sites build is a demo. Live Firebase deployment, rules-emulator checks, billing automation, private camera integration and monitored emergency dispatch are not completed.

## Run the included demo

```bash
node scripts/build-demo.mjs
npm run dev
```

Open the URL printed by the local server. Choose Explore roles → Admin → Members & plans / System controls. All demo changes remain in this browser. The sample date of birth is fictional.

## Build for a configured Firebase project

```bash
npm install
npm test
npm run build:production
firebase deploy --only firestore,hosting --project YOUR_PROJECT_ID
```

Export the configuration variables in `.env.example` before building. Follow the migration and guard-response acceptance steps in the release checklist. The source uses Nuxt, Vue Options API and Vuetify; `build:demo` does not produce the authenticated build.

