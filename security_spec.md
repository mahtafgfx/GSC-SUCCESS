# Firestore Security Specification

## Core Invariants
1. **Default Deny**: Every unmatched path is denied (`match /{document=**} { allow read, write: if false; }`).
2. **PII Isolation**: Private contact fields (`phone`, private `email`, `proofUrl`) exist strictly inside `/submissions/{id}`, which is unreadable by the public and non-admin users. The separately consented `publicEmail` may be published on `/stories/{id}`.
3. **Submission Integrity**: Public users can only create `/submissions/{id}` documents with `status == 'pending'`, `consent == true`, `submittedAt == request.time`, no `proofVerified: true`, and no `rejectionNote` or `storyId`.
4. **Admin Gate**: Admin operations require a signed-in, verified account with a matching document in `/admins/{uid}`.
5. **Visit Counter Safety**: `/visits/{YYYY-MM-DD}` can only be created by the public with `count == 1` and `updatedAt == request.time`, or updated with `incoming.count == existing.count + 1` and `affectedKeys().hasOnly(['count', 'updatedAt'])`.
6. **Field Bounds & IDs**: Every document ID is checked by `isValidId()` / `isValidDateId()`, every string has explicit `.size()` bounds, URLs must begin with `https://`, and list fields are capped in size.
7. **Story interactions**: Voting uses a persistent browser-local ID and public create-only documents, so it requires no sign-in. This is a convenience limit, not reliable abuse prevention: clearing browser storage or scripting Firestore requests can create additional votes. Public comments are bounded and immutable after creation; only admins may delete comments. Enable the **Anonymous** provider in Firebase Console → Authentication → Sign-in method for public comments.

## Red Team Test Cases ("Dirty Dozen")
1. Public `GET /submissions/{id}` → `PERMISSION_DENIED`
2. Public `LIST /submissions` → `PERMISSION_DENIED`
3. Public `CREATE /submissions/{id}` with `status: "approved"` → `PERMISSION_DENIED`
4. Public `CREATE /submissions/{id}` with `proofVerified: true` → `PERMISSION_DENIED`
5. Public `CREATE /submissions/{id}` with `consent: false` → `PERMISSION_DENIED`
6. Public `CREATE /submissions/{id}` with shadow field `isAdmin: true` → `PERMISSION_DENIED`
7. Public `CREATE /stories/{id}` (bypassing review) → `PERMISSION_DENIED`
8. Verified account without a matching `/admins/{uid}` document → `PERMISSION_DENIED`
9. Public `CREATE /visits/2026-12-21` with `count: 100` → `PERMISSION_DENIED`
10. Public `UPDATE /visits/2026-12-21` incrementing `count` by `+5` → `PERMISSION_DENIED`
11. Public `CREATE /visits/invalid-date` → `PERMISSION_DENIED`
12. Public `UPDATE /settings/global` → `PERMISSION_DENIED`

## Notes on Emulator Testing
Before launching broadly, run the Firebase Local Emulator Suite (`firebase emulators:start --only firestore`) and test all 12 cases above using `@firebase/rules-unit-testing`. Review and tighten `firestore.rules` before production rollout.
