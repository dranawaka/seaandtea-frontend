# Enquiries and in-site chat

The UI treats Sea & Tea as a place to send an enquiry and talk in the site's chat. It does not offer checkout, and it does not show a guide or agency phone, WhatsApp, or e-mail. Backend findings, the Phase 3 mapping, and the sweeper example are in the API repo's `docs/enquiry-notes.md`. This file records the frontend as it was before the chat rebuild.

## Existing messaging

- Page: `src/modules/messages/pages/Messages.js`. Route `/messages` in `src/app/App.js` (no guard).
- The page reads `isAuthenticated` and redirects to `/login` without waiting for `AuthContext.isLoading`, so a signed-in reload can bounce to login. `RequireAccount.js` waits for `isLoading` and stores `pathname + search`. `RequireAuth` copies that pattern.
- Header renders `partnerEmail`. That line is removed in both the old and the new page.
- Filters All / Personal / Agency use `conv.agencyId`. The API already returns `agencyId`. It does not return it as a thread id.
- Page size 20. Composer limit 5000 on the legacy page. New threads use 2000.
- Entry uses router state `startConversation` from:
  - `src/modules/tours/pages/TourDetail.js` (`contactGuide`)
  - `src/modules/guides/pages/Guides.js`
  - `src/modules/guides/components/GuideProfileViewer.js`
- `AgencyPages.js` `AgencyPublicPage` links to `/messages` with no partner.
- Navbar (`Navbar.js`) calls `getUnreadCountApi` once. `DashboardShell.js` links to `/messages` with no badge.
- `AgencyInbox` renders `getAgencyInbox` as a flat list of `{senderFirstName}: {message}`.

Client names in `src/shared/config/api.js`: `sendMessageApi`, `getConversationsApi`, `getConversationMessagesApi` (there is no `getConversationApi`), `markConversationReadApi`, `getUnreadCountApi`, `getAgencyInbox`. `markBookingPaid` has no UI caller.

## Flags

Switches come from the API through `useFeatures()`, not from env vars. `enquiries` is on by default. `payments` is off by default. An admin changes them at `/admin/settings`.

## What the UI does not say

Screens and e-mail templates do not say book now, instant booking, checkout, secure payment, deposit, balance, paid in full, paid out, withdraw, escrow, guaranteed, we hold, or that Sea & Tea confirmed a booking. They do not tell anyone to call, WhatsApp, or e-mail a guide.

Short disclaimer: "Prices and payment are arranged directly with the guide or agency. Sea & Tea is not a party to the payment."

The arranged label is the constant `ARRANGED_LABEL` in `src/modules/bookings/utils/policy.js`, value `Arranged`.
