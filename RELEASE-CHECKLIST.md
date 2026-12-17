# Star Village 4.0 — release status and deployment handover

This release is an interactive demonstration plus Firebase application source. It is NOT approved for operational emergency response or gate control. The Sites deployment uses `dist/`, built without Firebase. It cannot authenticate real residents or deliver real alerts.

## Completed in this release

- Softer warm light theme, elevated panels, mobile navigation.
- Private date of birth and calculated age; house, street and extension.
- Administrator member lookup and edit: approved status, plan label, expiry, six per-user feature switches.
- System administrator global switches, optional-feature pause, staff role management, optional/required/off scan-out. System-admin status cannot be granted by the web client.
- Browser GPS request with high accuracy enabled; coordinates, accuracy and capture time attached to panic alerts. Guards see a link opening the numeric pin in Google Maps. Permission refusal falls back to the written address. No background location tracking. GPS older than two minutes is omitted on send. GPS accuracy and authenticity are not guaranteed.
- Foreground Firestore alert listener for signed-in staff, in-app banner and acknowledgement. No push, SMS, automatic dispatch, escalation or guaranteed response.
- Swipeable local interests, saved shortlist and a finite caught-up state. Interests stay on the device.
- Firestore rules updated for feature permissions, subscription expiry, system configuration, account management and scan policy. Rules have NOT been executed in an emulator here.

## Configuration needed before a live release

1. Install dependencies in a network-enabled build environment (`npm install`). The provided environment returned HTTP 403 for the npm registry; a full Nuxt/Firebase build was therefore not completed. Review dependency versions and commit the resulting lockfile after a successful installation.
2. Set all `.env.example` Firebase values using environment variables. `npm run build:production` deliberately fails if essential configuration is absent. Never put service-account credentials into public runtime configuration.
3. Enable Firebase Authentication email/password, register the hosting domain, configure App Check and enforce it after testing actual devices.
4. Provision the first administrator via trusted Firebase Console / server tooling: `members/<AUTH_UID>` with `approved:true`, `role:'Admin'`, `systemAdmin:true`, verified displayName, householdId, street, extension, dob, rooms `['community']`, and lastMessageAt as an old Firestore Timestamp. Protect the owner’s Firebase account and limit project IAM.
5. Create `configuration/application`: scanOutMode `'optional'`, maintenance `false`, features map with boolean chat, market, help, places, events and cctv. The system administrator can then manage it in the app. Optional features fail closed at the rules layer if this document is missing.
6. Migrate legacy members with verified dob (YYYY-MM-DD), extension and street. Do not invent missing dates of birth. Set subscriptionStatus, subscriptionUntil (Firestore Timestamp), plan and explicit features. Basic essential services remain available to approved accounts. Payment collection and renewal reconciliation are manual; no billing provider or payment webhook is connected.
7. New Membership requests now use the in-app approval review to create/link a verified household and resident together. Both identity and household checks are mandatory; conflicting addresses and existing member records are rejected. The first system administrator still requires trusted provisioning. Migrate existing households with `number`, `street`, `extension`, verified `residents` entries (uid, name, relationship, status, optional dob and controlled photoUrl), `activeNames` and approved vehicles. A member’s household reassignment does not add them to the trusted gate registry. Verify identity and update that registry using trusted administration before access. Household DOB is private to that household and authorised staff. Do not put it in public directories or chat.
8. Deploy and exercise Firestore rules/indexes in staging, then Firebase Hosting using `firebase deploy --only firestore,hosting --project YOUR_PROJECT_ID`. The Firebase hosting directory is `.output/public`; the demo `dist/` is not a live Firebase build. Do not publish the source tree as static files.
9. Private CCTV still requires an authorised camera provider and backend-issued short-lived viewing sessions which verify the same entitlements. A UI switch alone does not secure a stream. Public demonstration links are not community surveillance.
10. Connect a monitored guard dispatch service with authenticated delivery, retries, acknowledgement deadlines and escalation. Test on two real devices with a resident and an on-duty guard. Provide a staffed fallback; do not advertise the current foreground inbox as 24/7 monitoring.

## Required release tests (not completed here)

- Compile the Nuxt production bundle and validate Firestore rules with the emulator. Test unauthorized direct SDK writes, self-escalation, systemAdmin mutation, private DOB access and revoked/suspended accounts.
- Test paid/unpaid, expired, disabled and global-paused features through direct Firestore SDK requests. Ordinary admin must not promote staff or alter their own authority. Check rule document-access limits for gate transactions.
- Verify concurrent QR replay: one event wins; visitor token cannot be reused. Off mode consumes entry passes without occupancy; optional mode permits a new resident entry without recorded departure; required mode blocks re-entry while inside. Test switching policies with existing open visits. Manual logs do not reconcile QR occupancy: supervisor reconciliation remains a trusted backend operation.
- Test fresh and stale GPS, denied permission, low accuracy, poor connection and cancelled countdown. Check resident acknowledgement feedback and end-to-end alert delivery; current UI only confirms persistence, not response.
- Test registration recovery after partial network failure and confirm approved household identity. Test small screens, keyboard access, real camera scanner, assistive tech and slow mobile connections.
- Establish incident retention, access reviews, deletion process, backups, restore drills and operating ownership before collecting real personal data. No automatic retention purge is implemented.

## Validation performed

20 Node domain tests pass, including age, subscription expiry, feature permissions and location validation. Static demonstration build and JavaScript syntax checks pass. Browser QA covers member feature edits (chat denied after saving), mobile saved interests, panic sample coordinates arriving in the guard view, and disabling scan-out hiding the exit action. Real GPS was not requested from this cloud browser. This does not replace Firebase integration or operational security acceptance.
