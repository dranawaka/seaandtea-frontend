# Guide dashboard v2

Solo guides keep the current dashboard when `FEATURE_GUIDE_DASHBOARD_V2_ENABLED` is `false`. Agencies disappear from the UI when `FEATURE_AGENCIES_ENABLED` is `false`. Both default to on. The API switch is `agencies.enabled` (default true).

## What changed relative to the code

- Register still posts `userType: 'guide'` and the API still creates a `USER`. The Travel agency card stores `agencyIntent` in `sessionStorage`. After login the app calls the existing upgrade endpoint, then opens `/agency/new`.
- A guide cart with no rows is an empty 200, not a 500. A guide who already has cart rows still sees them.
- There is no mail sender. Invite create returns the link once. The UI shows it. Raw tokens are not logged.
- Earnings copy says these figures are records of bookings. The pages do not say paid out, balance, or withdraw.
- Public profile contact fields already existed on `Guide`. The update form did not save them. The verification page and `PUT /guides/my-profile/public-contact` do.
- `GuideProfileViewer` no longer special-cases the company name `Ceylon My Dream`.
- Private document files are Cloudinary authenticated assets. The browser only receives a short-lived admin URL.

## Flags

Frontend (CRA, default on unless the variable is the string `false`):

- `REACT_APP_FEATURE_GUIDE_DASHBOARD_V2_ENABLED`
- `REACT_APP_FEATURE_AGENCIES_ENABLED`

Backend:

- `agencies.enabled` (default true)
- `bookings.providerSeesTravellerContact` (default false)
- Apply schema with `LIQUIBASE_ENABLED=true` once. Changesets `009-agency-core`, `010-agency-operations`, `011-commission-ledger`. They only add tables and nullable or defaulted columns. Roll back by dropping the new tables and columns in reverse order. Do not run that against production without a backup. Hibernate will not drop them on its own (`ddl-auto: none`).

## Not built

Settlements, payouts, managed guides without a login, drag-and-drop calendar, review replies, and on-site payment splitting.
