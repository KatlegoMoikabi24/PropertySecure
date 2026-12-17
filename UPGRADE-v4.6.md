# Star Village v4.6 — community groups, rewards and centres

Copy this update over your existing project. Keep your existing `.env` and Firebase project settings. No new npm dependencies, paid service, file storage or Cloud Function is added.

## What changed

- Admin portal button in the header and account menu. Resident view returns to the community without signing out or changing the account’s permissions. Real role selection still comes from the protected member record; the demo role chooser is demo-only.
- Sidebar sections: Community, Explore & grow, My home & safety, and Administration. One section expands at a time. Direct links open household, CCTV, reports, neighbour help, group management and other destinations. Mobile More opens the same drawer. Large feature-navigation grids and cross-feature tab bars have been removed.
- Admin → Group chats: create, rename, edit guidelines, archive and reopen groups. Archived groups keep message history, block resident access and cannot receive new messages. Reopening restores the history. Admin moderation access remains available through the rules.
- Village chats → Request a group: residents submit a name and purpose. My requests shows pending/approved/declined plus feedback. Approval atomically creates the group and records the review. Residents join an approved group themselves; a request does not grant membership.
- Gender is collected in registration and household member requests, carried into approved member records and editable in Users & roles. Existing approved users without a recorded gender can complete it once from Village chats. Later corrections go through an administrator. Existing pending requests without gender can still be approved as Unspecified, then completed by the resident.
- Male residents see the men’s group, female residents see the ladies’ group. Other / Prefer not to say / Unspecified profiles see open groups. Admins see all groups for moderation. Gender is private; it is not included in chat messages or public directory records. Existing saved room membership does not bypass the gender check. Admin-created custom groups can also be restricted to Men or Women; the two built-in restricted groups cannot be made public.
- Explore & grow → Fitness centre and Education centre: administrator-written feeds, topic filters, optional HTTPS resource links, editing, archiving and older-post pagination. Plain text is rendered safely. Publishing is admin-only; residents read published posts.
- Explore & grow → Rewards: Upcoming and Our winners. Administrators add the prize, eligibility/participation details and announcement date; edit/archive rewards; then publish agreed winner display names. Winner announcements require a permission confirmation. Selection is manual: there is no automatic prize draw, payment, referral tracking or guaranteed reward.
- Fitness, education and rewards are included for approved residents by default, including existing profiles. Their switches are available in Users & roles and System controls. They respect global maintenance and individual feature denial. Existing paid features keep their subscription and expiry checks. New feature keys are optional in old records, so existing configuration/member documents do not need a bulk migration.
- Branded purple splash before JavaScript loads and during the saved-session check. The welcome/login screen is shown only after startup. Returning approved users go straight to their account. A slow connection gets a retry option without assuming the user is signed out.

## Existing group metadata

Built-in groups work without root `/rooms/{id}` metadata. Their nested message documents are unchanged. If you previously created root room documents using an experimental version without `audience`, open each in Admin → Group chats and Save once to add the audience. Resident directory queries use explicit allowed audiences and cannot list unrestricted metadata.

The directory currently loads up to 60 group definitions; proposals load up to 40 own requests / 40 pending requests. Processing the admin queue brings in the next pending proposals. Feeds/rewards load 20 newest records, with older-page loading. Topic and status filters apply to loaded records.

## Verify locally

```bash
npm test
node scripts/build-demo.mjs
npm run dev
```

The standalone demo is separate from Firebase. Demo posts, people and rewards are illustrative and stored only on the device. They are never seeded into the live project.

To compile rules and run real rules checks against the local Firestore emulator (Java and Firebase CLI required):

```bash
npx firebase-tools emulators:exec --only firestore --project demo-starvillage \
  "node scripts/check-community-rules.mjs"
```

The smoke script refuses non-local endpoints. It checks gender restrictions even with old room membership, allowed-directory queries, one-time gender completion, self-role protection, archived history, admin-only publishing, winner consent and individual feature denial. No production data is used.

## Build and deploy your configured Firebase project

From the app directory, after your checks pass:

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

Deploy Firestore rules AND indexes with Hosting. The new feed indexes are in `firestore.indexes.json`; wait until Firebase marks them Enabled before exercising live resident feeds. Do not deploy only Hosting or only the standalone `dist` demo.

## Validation for this delivery

42 Node unit/gateway tests pass, JavaScript syntax checks and demo build pass. Browser checks exercised resident gender completion and group requests, admin approval, portal switching, fitness publishing, reward creation/winner announcements, and the 390 px mobile viewport. One narrow admin heading and one date display issue were fixed during QA. `docs/mobile-v4.6.jpg` is the final mobile check.

The Firebase emulator and live Firebase project were unavailable in the build workspace. The emulator script is supplied but was not executed here; the Nuxt production build also needs your installed project dependencies and `.env`. Run the emulator checks and the production build before releasing the Firebase update. The hosted preview uses demo data, not your live residents.
