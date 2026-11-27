# Connected Dashly application

## What now works

Use `/login` for real customer, partner, rider and admin sessions. Customer, partner and rider registration is available at `/register`. Administrator creation is available to a signed-in super admin.

- Customer: database browsing/search, business details/menus, favorites, recommendations, account addresses/cards, cart creation/add/remove, voucher-total preview, checkout, order history/details/tracking, cancellation/refund, reorder, feedback and rider ratings.
- Partner: register/resubmit a business, update hours/contact details, add/edit products, availability, promotions, sales and feedback reports.
- Rider: profile and availability, assigned deliveries, pickup/delivered transitions, history, earnings and ratings.
- Admin: scoped business directory/approval/rejection/suspension, super-admin reinstatement, admin creation/zone assignment, zones/fees, vouchers, blacklist/lift, scoped zone reports and super-admin platform reports.
- Every role: change password, logout, protected navigation, validation and helpful rejection messages.

The official SQL procedures remain responsible for business rules. The application supplies session identity, checks record ownership, binds parameters, and wraps mutations in a transaction so partial updates roll back. The live pages keep Dashly's shared sidebar, colors, typography and illustrations. Menus use real product/business cards; management screens use live tables and forms. The old decorative sample charts remain only in the design previews.

## File-by-file changes

| File | Why it changed / what it does |
| --- | --- |
| `src/app.js` | Mounts real routes before design previews, removes duplicate mounts, and renders useful error pages. Server logs now include details for unexpected errors. |
| `src/routes/live.js` | Checks login/role/account state; renders live pages; accepts validated actions; injects account identity; calls SQL; supports password changes and form tokens. |
| `src/routes/role-home.js` (removed) | Previously redirected real role landing pages back to sample previews; live routes replace it. |
| `src/modules/portal-data.js` | Calls official views/functions to fetch real records for each role, applies ownership/admin-zone scoping, prepares dropdowns, computes cart fee/voucher previews and loads report date ranges. |
| `src/modules/portal-actions.js` | Lists allowed SQL procedures, their input fields, destinations and form titles for all roles. The browser cannot choose arbitrary SQL procedure names. |
| `src/modules/portal-security.js` | Validates typed inputs and checks that carts/orders/suborders/addresses/businesses/products/deliveries belong to the signed-in account before mutations. |
| `src/utils/sql-access.js` | Shared parameterized query helper and atomic stored-procedure execution with commit/rollback. |
| `src/utils/input.js` | Reusable integer, date, text, money and choice validation. |
| `src/ui/render-live.js` | Supplies the existing workspace with real role navigation, user name, headings, forms and records. |
| `src/ui/render-customer.js` | Adds full live customer navigation/password link and a form token to the existing address/card renderer. |
| `src/modules/auth/auth.repository.js` | Supports official customer, partner and rider registration procedures and role-specific SQL login validation. |
| `src/modules/auth/auth.routes.js` | Removes duplicate GET handlers, respects selected roles, loads real registration zones, validates rider details and sends login to the real role home page. |
| `src/modules/customer/customer.routes.js` | Checks form tokens before existing address/card mutations. |
| `src/views/auth/access.ejs` | Retains the colorful login design; adds partner/rider registration tabs and correctly named rider fields with real zone options. |
| `src/views/workspace.ejs` | Keeps the original shared layout while removing fake cart/approval counts on connected pages. |
| `src/views/shared/content.ejs` | Selects connected content for real pages, dedicated address/card content, or original preview content. |
| `src/views/shared/live-portal.ejs` | Displays real data, reports, date/search filters, generated action forms, password form, confirmations, notices and responsive inline CSS. |
| `src/views/shared/live-cards.ejs` | Real business/product cards using original illustrations and styles, with working favorite/add buttons. |
| `src/views/customer/live-account.ejs` | Adds the session form token to address/card forms. |
| `src/views/errors/request.ejs` | Friendly Dashly error screen that avoids exposing database error details. |
| `public/js/ui.js` | Exports actual report table data as CSV, including spreadsheet-formula escaping. |
| `tests/integration/live.test.js` | Real SQL/HTTP page and permission checks plus isolated temporary lifecycle tests. |
| `tests/integration/pages.test.js` | Loads configuration and connects SQL so registration page/asset checks remain valid. |
| `package.json` | Runs both integration suites with `npm test`. No new dependencies. |
| `README.md`, `docs/requirements.md`, this file | Updated startup instructions, status, architecture and verification scope. |

## Running

```powershell
npm run dev
```

Open `http://localhost:3000/login`. SQL Server must be running. Existing `.env` settings are used.

## Verification and limits

The automated suite exercises all live page routes, preview routes/assets, logins for all four roles, anonymous/wrong-role access rejection, ownership checks, invalid quantities, and missing form tokens. It also creates temporary test accounts and a zone to verify registration, address/card updates, favorites/cart changes, business registration/approval, product/promotion, card checkout, cancellation/refund, reorder/wallet checkout, rider pickup/delivery, feedback/rating, suspension/reinstatement and blacklist/lift. Temporary records are deleted afterward; identity counters can advance.

This does not establish exhaustive coverage of every stored-procedure rejection/concurrency case or instructor acceptance. Browser automation's access host was unavailable, so final visual inspection at desktop/mobile sizes remains a manual check. The app still uses the local development session store; this work does not deploy it.

The earlier empty role controller/repository/validation scaffolding remains unused. Current connected behavior is in the explicit shared portal modules above; splitting those modules by role is an optional later refactor.
