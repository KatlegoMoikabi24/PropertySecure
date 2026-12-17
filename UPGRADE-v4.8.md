# Star Village v4.8 — WhatsApp invitations and working polls

Copy the update into your existing v4.7 app directory and keep your `.env`. No new npm dependencies, paid API or Cloud Function is introduced.

## WhatsApp groups

Community → WhatsApp groups lists administrator-published invitations. Administration → Manage WhatsApp groups opens the same section with editing controls.

Administrators add/edit the group name, description and official `https://chat.whatsapp.com/…` invitation URL, or archive/reactivate a listing. Only approved residents/admins with the existing Events/community access can see active invitations. Archived records remain available to admins. Up to 40 listings load per visit.

Joining opens WhatsApp in another tab. The app does not create WhatsApp groups, add people automatically, send messages or read chat history. WhatsApp members may see one another’s phone numbers and profiles. Archiving only hides a link here; revoke/reset a leaked invitation in WhatsApp, then update the URL here.

Demo starts without real invitations. An admin can add a sample link to test the UI, but demo join buttons show a preview message instead of contacting WhatsApp.

## Polls

The old feature was demo-only and explicitly refused live voting. It has been replaced by Community → Polls. Administration → Manage polls provides the publishing controls.

1. Create a question, optional description and 2–5 distinct options.
2. Keep it Draft while preparing, then set status Open and Save poll.
3. Residents tap an option. Their response persists in Firestore and the totals update in real time. They can change their choice while the poll is Open; turnout does not increase for a changed/repeated vote.
4. Set Closed to finish feedback collection; results remain visible but voting stops. Archive hides the poll from residents. Closed/archived polls can be reopened by an admin.

Published wording/options are locked, even before the first vote, so existing feedback retains its meaning. Create another poll for a different question. The latest 20 polls load; the resident view lists Open/Closed polls, and admins can also view Draft/Archived records within that loaded set. There is no free-text feedback form or automatic closing schedule in this release.

Each response uses the authenticated account UID, not a household ID. A poll is not anonymous: administrators can access a known account’s ballot under the rules, but the UI shows only aggregate totals and your own selected option. Resident ballot lists and other residents’ ballot reads are denied. App members can see aggregate results before voting.

A live vote transaction reads the current poll and the user’s ballot, then writes the ballot and matching aggregate together. Rules require that both changes agree; standalone ballot writes, fabricated counters, another user’s ballot, extra turnout and closed-poll votes are denied. Firestore retries transaction conflicts. Offline voting cannot be confirmed; the UI reports the failure and allows retrying. There is no hidden offline queue.

Both new sections use the existing Events/community feature entitlement, subscription and maintenance rules. Disabling that feature removes the data from the app’s current view. Publishing controls remain admin-only. Demo data is never seeded into Firebase, and old demo-only placeholder votes are not migrated.

## Verify and deploy

```bash
npm test

# Java and Firebase CLI required; local emulator only
npx firebase-tools emulators:exec --only firestore --project demo-starvillage \
  "node scripts/check-community-rules.mjs"
```

Deploy the rules AND the new poll query index with Hosting. Wait for the poll index to become Enabled in Firebase. Use your configured project directory:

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

No manual collection creation is needed. After deployment, create official WhatsApp records and at least one Open poll inside the live app. Test from a separate approved resident account: vote, refresh, change choice, and verify totals from the admin account. Close it and confirm voting is disabled.

## Validation

60 Node unit/gateway tests pass, including URL validation, publishing permissions, atomic vote writes, changed/repeated responses, invalid choices, closed polls, protected published wording and isolated demo data. JavaScript syntax, standalone demo build and diff whitespace checks pass.

Browser checks exercised voting and changing a choice without increased turnout; admin WhatsApp creation/edit/archive; poll creation, publication, wording lock and closing. The screenshot is a demo screen, not live resident feedback. The final responsive CSS uses stacked cards/fields on narrow screens, but a visual phone pass was not completed for this release.

The Firestore emulator binary/CLI and installed Nuxt dependencies were unavailable here, so rule integration tests and the Firebase production build were not executed in this workspace. The smoke script includes first vote, change, forged totals, private ballots, closed voting and invitation archiving checks for local execution. Your Firebase project has not been deployed by this delivery. The private preview uses demo data only.
