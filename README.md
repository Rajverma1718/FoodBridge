# FoodBridge

A responsive food-sharing website for donors and nearby people. Anyone can browse free food; signed-in users can share food and reserve portions. No income proof is requested.

## Current delivery status

The website runs locally in an explicitly labelled demonstration mode. Firebase project `foodbridge-467a1` and its web app have been created, email/password authentication configured, and a Standard Firestore database provisioned in Mumbai (`asia-south1`). Production rules, live integration tests and public hosting deployment are pending. This delivery is not yet a verified public launch.

## Run

Install Node.js 20 or newer, then run `node serve.cjs` from this folder. Open http://127.0.0.1:4180. No package install is needed for this preview.

Run `npm test` for domain checks. JavaScript syntax checks: `node --check dist/app.js` and `node --check dist/store.js`.

## Features

- Search and filter free listings by neighbourhood, category and diet.
- Donor listing form with portions, preparation time, pickup deadline, allergens and storage details.
- Reservation capacity checks, cancellation with portion restoration, and donation management.
- Private pickup addresses, reservation codes, and donor-confirmed collection.
- Password recovery when Firebase is connected.
- Concern reporting stored for an administrator to review in Firebase Console.
- Responsive layouts, labelled form controls, keyboard-friendly native dialogs, and escaped user content.

Illustrations are original inline SVG artwork. Sample listings are fictional and only exist in local demo mode. Demo sign-in creates no Firebase account. Its browser storage is not an access-control boundary.

## Connect and deploy Firebase

1. Sign in with Firebase CLI: `firebase login --reauth` using the project owner account.
2. Review and deploy rules: `firebase deploy --only firestore --project foodbridge-467a1`.
3. Change the script in `dist/index.html` from `config.js` to `firebase-config.js` to enable live Firebase mode. The web configuration is public, not an admin credential.
4. Deploy hosting: `firebase deploy --only hosting --project foodbridge-467a1`.
5. Verify Authentication's authorised domains include the deployed host. Use the Hosting URL printed by Firebase CLI.
6. Test two separate real test accounts: donor creates a listing; recipient reserves; donor sees the request; recipient cancels and capacity returns; recipient reserves again; donor confirms collection using the code.
7. Test that an unrelated account cannot read pickup details or another person's reservation, and simultaneous requests cannot reserve more than the available portions. Run these against the Firebase Emulator before public release.

Live mode intentionally starts with no fictional donations. Add genuine listings only after operational review. Do not use real contact details in test records.

## Data and access

`listings` holds public food data and neighbourhoods. `pickup` holds exact addresses. `reservations` holds recipient and donor records. `reports` holds concerns. Rules allow owners to close listings and use coupled atomic writes to maintain available portions. Administrators require a trusted `admin` custom claim set outside the browser. No user can grant themselves administrator access. This version uses Firebase Console for report administration; it does not include an admin web dashboard.

Food information is self-reported. The application does not certify food safety, arrange delivery, send SMS/push notifications, or verify donor identities. Nearby search uses neighbourhood filters, not GPS distance. The six-digit code is a handover aid visible to both participants, not an independent identity check.

Before a broader launch, complete Firebase rule emulator tests, abuse controls/App Check, pagination for growing collections, operational report handling, and the live two-account acceptance checks. This version reads the listings collection and refreshes reservation views periodically; Firebase usage quotas apply.
