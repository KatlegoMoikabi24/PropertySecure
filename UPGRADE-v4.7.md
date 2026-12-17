# Star Village v4.7 — shorter posts and user management

Copy the update over v4.6 in your existing app directory. Keep your `.env`. No new npm dependencies, paid service, image storage or Cloud Function is introduced.

## Changes

- Long community, fitness and education posts, rewards, neighbour requests, business descriptions and place descriptions show a short excerpt with See more / See less. Full text is preserved. Short posts do not show an unnecessary button. Expansion is independent for each post and resets when the text changes.
- Administration → Users & roles is a searchable directory. Manage user opens a popup for that specific account; the long inline editor is removed. Save closes the popup after success; errors keep it open.
- Filters: account approval, subscription (active, expired, inactive, suspended), role, plan, gender and extension. Search matches name, house number, extension and UID. More filters holds the less frequently used fields.
- Check individual accounts or Select all matching users, then Manage selected. Review changes shows exactly which fields will change before applying. Every field defaults to Leave unchanged. You can change approval, plan, subscription/expiry and individual feature access; system administrators can also change roles.
- Select all and filters apply to loaded pages, not every account in Firestore. Load more users includes the next page of 40. Up to 100 distinct users can be updated in one operation. Changing any filter or search clears the selection. The selected-user count and protected-account count stay visible.
- Your own account and system-admin targets are protected. Ordinary administrators can manage residents; system administrators can manage other eligible staff. No bulk system-admin flag, password, personal-profile or household editing is offered.
- The live gateway rereads each target, merges changed feature switches against current values and commits all selected accounts plus an audit record in one transaction. A missing, protected or invalid target rejects the whole operation. An uncertain network error asks the operator to refresh before retrying.
- Activating subscriptions requires every selected user to have a future expiry, or an explicit new future expiry. Feature switches still follow existing global controls and subscription checks. Editing the plan label alone does not automatically enable features.
- Access-only updates can handle older profiles without requiring unrelated date-of-birth/address changes. Missing legacy access fields receive safe defaults needed by the existing rules. Personal-profile edits retain their existing validation.

## Verify locally

```bash
npm test
node scripts/build-demo.mjs
npm run dev
```

For Firestore rule validation with real authorization requests against a local emulator (Java and Firebase CLI required):

```bash
npx firebase-tools emulators:exec --only firestore --project demo-starvillage \
  "node scripts/check-community-rules.mjs"
```

The script refuses non-local targets. v4.7 adds checks for legacy access-only changes, self/staff/system-admin protection, role escalation and all-or-nothing rejection of a mixed-target commit. Demo records are never seeded into production.

## Build and deploy

Run from your configured app directory:

```bash
set -a
source .env
set +a

if [ "$NUXT_PUBLIC_FIREBASE_PROJECT_ID" = "starvillage-glen-5320e" ]; then
  npm test &&
  npm run build:production &&
  npx firebase-tools deploy \
    --only firestore,hosting \
    --project starvillage-glen-5320e \
    --account 218310269@edu.vut.ac.za
else
  echo "Stopped: check the Firebase project in .env."
fi
```

Deploy both rules/indexes and Hosting. Deploy `.output/public` using the existing firebase.json, not the standalone `dist` demo. Keep the v4.6 indexes. Existing profiles need no bulk data migration.

## Validation for this delivery

52 Node unit/gateway tests pass, including combined filters, protected targets, explicit-field patches, expiry validation, transaction read/write ordering, returned updates, post truncation and the actual Options API filter-selection watchers. Demo build, JavaScript syntax checks and diff whitespace check pass.

Browser checks exercised a specific-user popup and save, combined selection/review, a two-user Marketplace-only update with unrelated access preserved, filter selection reset, protected select-all exclusion and See more / See less. At a 390px mobile frame, the directory and popup had no horizontal overflow and inputs used 16px text. Mobile screenshot capture was unavailable, so a full visual mobile pass remains advisable on a phone.

The Firebase emulator and live project were unavailable here. The supplied emulator checks were not executed, and the Nuxt production build requires the installed dependencies and .env on your computer. The private hosted preview is a demo; your Firebase deployment has not been changed by this delivery.
