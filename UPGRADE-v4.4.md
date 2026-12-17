# Star Village 4.4 — onboarding and administration

Extract the update into your existing project directory. Keep your existing .env, Firebase project identity and installed dependencies. No paid service was added.

## Deploy the application AND its updated rules

```bash
set -a
source .env
set +a
npm test
npm run build:production
npx firebase-tools deploy --only firestore,hosting --project starvillage-glen-5320e --account 218310269@edu.vut.ac.za
```

Stop if any command fails. Deploying only Hosting will leave the new workflow blocked by old rules.

## Onboarding

Signed-in applicants see Awaiting approval with their application details and progress. The applicant's own request is observed in real time. Approval transitions to the live community automatically. Declined applicants see the administrator's feedback. An interrupted initial submission can be completed using the same signed-in account.

Administrators open My village → Administration → Overview → Approval inbox. Approve opens an explicit review. Confirm the identity and household checks after doing the verification. The Firestore transaction creates or links the household, creates the Resident member, records the review and writes an audit entry. It fails for a conflicting street/extension, a reviewed request or an existing member profile. Existing unrelated household residents and vehicles are preserved. Feature access starts disabled and can be configured under Users & roles.

For existing requests manually marked Approved without a member record, trusted project administration must reconcile them; this workflow deliberately does not overwrite existing authority or reopen reviewed requests.

## Users and roles

Users & roles includes member profile, approved status, plan, features and subscription controls. Load more users pages through all member records, 40 at a time; exact UID lookup remains available. The inbox processes the next 40 pending requests as earlier requests are resolved.

Only system administrators can assign Resident, Security or Admin roles. Self edits and system-admin accounts are protected. A system administrator is not created by registering, selecting a demo role or changing the role field. The first system administrator still needs trusted Firebase provisioning. App access can be revoked using Account approved; this does not delete the Firebase Authentication identity. Authentication accounts that never submitted an application are not enumerated by the client.

## Businesses

Business records are marketplace listings, not a second authentication role. Businesses tab lets administrators add, edit, approve, decline and archive listings, including external website/app URLs. All existing listings without an external URL must be edited before publication. New listing submissions require a public HTTPS URL. Links open in a separate tab with opener protection. Demo links point to example.com and do not represent actual local businesses.

## Validation and limits

28 Node tests cover domain logic and mocked gateway transactions. Demo browser checks cover mandatory review flags, creating an approved sample member, editing business URLs and mobile form sizing (16px inputs, no horizontal overflow at 375px content width). A fictional state fixture was used to inspect the pending screen; fixtures are excluded from this release.

The Firebase production bundle and rules-emulator integration were not run in this environment. After deploying rules, test real signup, pending screen, approval on a second device, decline feedback, role revocation, pagination and direct unauthorised writes in a staging Firebase project. iOS input sizing prevents the usual focus zoom; test actual Safari with your installed PWA. Pinch zoom stays enabled.
