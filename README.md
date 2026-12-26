# DEPANEH — Parts Pitstop

Automotive spare-parts marketplace for The Gambia, continued from the supplied `depaneh-parts-pitstop-main.zip`. Existing React, TypeScript, TanStack file routes, blue visual identity and shared marketplace provider are preserved. This is a **frontend demonstration**, not a production marketplace.

## Explore the demonstration

Open Account or the header account switcher to explore Vehicle Owner, Mechanic, Dealer, Delivery and Administrator. Register a prototype account at `/auth` with a Gambian +220 phone number and a **demo-only password**. No email is required. Accounts use salted PBKDF2 verifiers rather than plaintext passwords, but browser-controlled accounts and roles are not production security.

Delivery personnel have nine workspace pages: Overview, Available Deliveries, My Deliveries, Active Deliveries, Delivery History, Earnings, Notifications, My Profile and Settings. The delivery account selector allows testing different demo personnel in the same shared state.

## Completed and fixed

- New delivery checkout and selected-offer orders enter an **unassigned pool**, not `delivery-1`.
- Eligible available personnel accept or decline using their actual account ID. Assigned jobs disappear from others' available pool; repeated acceptance is rejected by shared operations.
- Delivery details show the linked order, pickup/destination, customer and seller contacts, items, recorded fee, instructions, personnel and timestamped history.
- Progress: Awaiting Acceptance → Accepted → Heading to Pickup → Arrived at Pickup → Picked Up → On the Way to Customer → Arrived at Destination → Delivered. Failed Delivery requires a reason. Eligible pre-pickup jobs can be cancelled. Terminal jobs cannot advance.
- Customers, sellers and administrators see the same records and simulated notifications. Cancelling an order closes its delivery and restores stock. Administrators can return awaiting/accepted assignments to the eligible pool; travelling jobs cannot be reassigned this way.
- Earnings use completed jobs' recorded fees, with today/week/month/total summaries. Failed and cancelled jobs earn nothing. Completed dealer sales use owned order subtotals, excluding delivery fees.
- Delivery registration, location/region/service areas, photo, vehicle details and Available/Busy/Offline profile settings persist locally.
- Existing search/filtering, product details, saved parts, cart, seller-specific checkout, orders, requests/offers and vehicles are preserved and exercised.
- Existing six-step individual listings retain photographs, drafts, editing, moderation, rejection reasons, correction/resubmission, sold/unpublished management and public approval rules. Individual sellers are not labelled verified businesses.
- Dealer listing rejection now requires a reason and shows it to the dealer. Mechanics can manage fulfilment for their own sold parts, not their purchases from another seller.
- Existing four-step onboarding and six-step mechanic bookings remain connected; phone duplicate checks, booking ownership, acceptance, progress and notifications are preserved.
- Existing state IDs and relationships migrate without resetting saved data. Legacy delivery statuses are mapped to the new stages and legacy unaccepted assignments return to the pool.

## Verification actually executed

- `npm run test -- --maxWorkers=2`: **55 tests passed across 6 files**.
- `npm run lint`: passed with **0 errors and 12 existing-style Fast Refresh warnings**.
- `npm run build`: production build passed.
- Browser journeys: purchase → second delivery account acceptance → completion → earnings → customer/seller/admin tracking; registration/login/incorrect password/duplicate phone; profile persistence and offline eligibility; all nine delivery pages; onboarding back/next/completion; personal listing photo upload/rejection/correction/approval/sold visibility/drafts; mechanic booking photo/acceptance/completion; vehicle-fit filtering; request → dealer offer → selected order; dealer rejection reasons; failed delivery reasons/history/earnings and admin reassignment; role workspace guard.
- Desktop 1280px, tablet 768px and mobile 390px layouts checked. Five-item mobile navigation is preserved. Latest platform type checks reported build OK.

## Remaining limitations

- Original product/onboarding image bytes were absent from the archive. At the owner’s request, eight AI-generated replacement illustrations now cover the engine, turbo, brake disc/pads, alternator, shocks, air filter, radiator and fictional mechanic welcome scene. They are not photographs of actual seller inventory or staff. Product details and onboarding disclose generated imagery; old saved product/order image references resolve to the replacements without resetting records.
- Browser storage is per browser/origin. Clearing it removes demo records. Separate devices are not connected; this is not safe for concurrent real buyers/drivers. Acceptance checks are simulation rules, not a server transaction.
- No real sign-in verification, SMS, payment/payout, GPS, maps, automatic dispatch, email or permanent photo service. Sample contacts and businesses are demonstration data. The existing GMD 250 checkout delivery charge is a sample value, not a real business tariff; earnings always use the stored delivery record fee.
- Photo uploads are compressed and stored locally. Storage exhaustion shows a warning; recent changes may remain unsaved until photographs or drafts are removed. Part-request photo/voice attachments explicitly remain preview-only.
- Client role and ownership guards are useful for demonstrating workflows, not security against browser manipulation. Do not enter real passwords, sensitive photos or private customer details.

## Future production requirements (not implemented)

Secure phone-based identity and verification; server-enforced roles and record ownership; persistent relational records; transactional stock, orders and exclusive delivery acceptance across devices; durable photo storage; audit trails and notifications; real payments/payouts only when approved; explicit consent and privacy controls for customer contacts. Any dispatch or location service requires a separately approved product scope.

## Development

```sh
bun install
npm run dev
npm run test -- --maxWorkers=2
npm run lint
npm run build
```

Shared models and operations live in `src/features/marketplace`; TanStack pages in `src/routes`; regression tests in `src/test`. Never hand-edit the generated route tree.
