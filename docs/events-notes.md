# Events notes

Inspection of the existing Things to do code, then the differences between that code and the events prompt.

## What already existed

- `Event` extends `ThingBase` (slug, status, summary, description, hero image, destination, latitude, longitude, last verified, needs verification, SEO).
- Occurrences, sources, and gallery images already had tables. Gallery rows already store alt text and credit.
- Public `GET /api/v1/events` and `GET /api/v1/events/{slug}`, the admin editor, and the things-to-do prerender already existed.
- Enquiry and chat code is in the working tree (`Booking`, threads, `createBooking`, `openThreadApi`). Plan a trip uses that path when the Enquiries switch is on, and links to `/guides` when it is off.
- The Online payments switch is off by default. Event screens do not add Book, Buy, Pay, Reserve, or checkout.

## Differences from the prompt

- Venue coordinates stay on `latitude` / `longitude`. There are no `venue_lat` / `venue_lng` columns.
- Tags are the `event_tags` table (element collection), not a Postgres `text[]`.
- The gallery is the existing `event_images` table. No second gallery table.
- `is_free` was `NOT NULL`. It is now a nullable `Boolean` so "price not published" is distinct from free and ticketed. Existing true/false rows are left alone.
- `island_wide` is nullable so an existing row is not treated as "already set to false". The page treats null as not island-wide.
- There is no event-to-activity relation. Seed `linkedActivitySlugs` are skipped and logged.
- The listing asks the API for up to 50 events and pages the two groups in the browser. The published catalogue is small enough for that.
- `EventsSeedImporter` does not run on startup. Set `events.seed.enabled=true`. Add `events.seed.apply=true` to write. Without `apply`, it only logs the diff.
- A confirmed occurrence now requires a start date and an `https` status source URL.
- New organiser, official, ticket, and status-source URLs must be `https`.
- The old prerender no longer writes `build/things-to-do/events`, so those files do not beat the 301 to `/events`.
- `sand` in Tailwind is one colour, so tradition pills use `bg-sand`. The filter chip lives in `FilterBar.js`.
- `primary` stops at 900, so dark surfaces use `bg-primary-900`.
- Maven was not on PATH in this environment, so the Spring tests were not executed here.
- Production prerender was not re-checked against a live Vercel build in this session. See the open question below.

## Migration

`seaandtea-application/src/main/resources/db/changelog/014-events-experience.xml`

Included from `db.changelog-master.xml` after changelog 013. Liquibase runs it when the application starts. Changesets use preconditions and `MARK_RAN`, so a second start does not repeat them.

Changesets:

- `014-event-experience-columns`
- `014-event-occurrence-columns`
- `014-event-tags`
- `014-event-interest`
- `014-booking-event-occurrence`

Admin event and activity pages return the record itself. A Hibernate proxy in that JSON made the editor request fail, so the form stayed empty. The destination is now plain `slug` and `name` fields. Cover position is `hero_focus_x` and `hero_focus_y` on `events` (0–100), changeset `015-event-hero-focus` in `015-event-hero-focus.xml`. Liquibase has to run once so those columns exist before the new API starts.

## Seed

Classpath file: `seaandtea-thingstodo/src/main/resources/seed/events-seed.json`

```
events.seed.enabled=true
events.seed.apply=true
```

A second apply on the same database should log `no changes`. Drafts stay drafts. Enrichment does not change dates, status, or sources.

## Tests and build

Backend (from `seaandtea-backend`, once Maven is available):

```
mvn -pl seaandtea-application -am test -Dtest=EventsExperienceApiTest,ThingsToDoAdminApiTest,ThingsToDoPublicApiTest
```

Frontend (from `seaandtea-frontend`):

```
npm test -- --watchAll=false --testPathPattern=events
npm run build
```

The production build command in `vercel.json` is `react-scripts build`, then `scripts/prerender-things-to-do.js`, then `scripts/prerender-events.js`.

## Prerender in production

On 7 Dec 2026 the live URLs `https://www.seaandtea.com/things-to-do/events/vesak` and `/sitemap-things-to-do.xml` returned the SPA shell. That means the prerender step did not emit those files in the deployment that was live, or `REACT_APP_API_BASE_URL` was missing when that build ran. This session did not open the Vercel build log, so that is still the thing to confirm: the build log should contain either `Prerendered N thing pages` or `REACT_APP_API_BASE_URL is not set`.

## Open questions

- `/events` is the new URL, with in-app and `vercel.json` redirects from `/things-to-do/events`.
- Whale seasons stay draft until someone confirms them.
- Cricket is included only as the seed records it (expected or confirmed), never as a guessed fixture.
- The map is an OpenStreetMap embed. Cover images are empty, so the page uses the CSS fallback until a licensed photo exists.
- Saved counts are public only from 5 upward.
- Sinhala and Tamil, guide submissions, Leaflet, and the saved-events page are phase 2 and are not built.
