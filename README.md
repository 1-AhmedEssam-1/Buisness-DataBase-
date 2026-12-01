# Dashly — Local Delivery Marketplace

Team 135’s Milestone 3 app uses Express, EJS and SQL Server. Customer, admin, partner and rider workspaces now read and update the real database, using the original Dashly layout and styles.

## Run the application

Start the application with the existing SQL connection:

```powershell
node src/server.js
```

Open http://localhost:3000. Dependencies must already be installed; on a new machine use `npm install` and configure `.env` from `.env.example`.

For Vercel, follow [Vercel deployment](docs/vercel-deployment.md). The website runs on Vercel and uses Azure SQL for business data and persistent sessions. Local Windows Authentication remains available for marking. Credentials are configured in Vercel, not committed to Git.

## What is ready

- Customer: overview, businesses, menus, favorites, addresses, saved cards, cart, checkout, orders and order tracking.
- Admin: overview, business management, approvals, team, vouchers, governance, zones and reports.
- Partner: overview, business profile, products and performance.
- Rider: overview, active deliveries, history and performance.
- Shared navigation, search/filter controls, confirmations, responsive styles and original SVG illustrations.
- Role sessions, record ownership checks, input validation, transaction handling and form tokens for live account actions.
- Customer/partner/rider registration and password changes. Admin accounts are created by a super admin.

Open `/login` to use real features. Successful login opens `/customer`, `/partner`, `/rider` or `/admin`. Their forms call the official SQL procedures. Live reports display actual rows, not sample chart values. The original public `/preview/...` routes are retained as clearly labelled design demos; they do not change database records.

Detailed file explanations and test scope are in [docs/implementation.md](docs/implementation.md).

## Where to edit

| Location | Responsibility |
| --- | --- |
| `src/routes/preview.js` | Preview URLs and rendering |
| `src/routes/live.js` | Protected real pages and action handling |
| `src/modules/portal-data.js` | Account-scoped SQL reads for each page |
| `src/modules/portal-actions.js` | Official procedure names, parameters and form definitions |
| `src/modules/portal-security.js` | Input parsing and record ownership checks |
| `src/ui/pages.js` | Page titles and page types |
| `src/ui/data.js` | Sample records and sidebar navigation |
| `src/ui/icons.js` | Shared SVG icons |
| `src/views/home.ejs` | Landing page |
| `src/views/auth/access.ejs` | Login and registration design |
| `src/views/workspace.ejs` | Shared sidebar and page shell |
| `src/views/customer/content.ejs` | Customer screens |
| `src/views/admin/content.ejs` | Admin screens |
| `src/views/partner/content.ejs` | Partner screens |
| `src/views/rider/content.ejs` | Rider screens |
| `src/views/shared/` | Cards, reports, charts and reusable pieces |
| `src/views/shared/styles.ejs` | Shared CSS inside the `<style>` section rendered on every page |
| `public/js/ui.js` | Local preview interactions |
| `public/images/` | Local vector illustrations |
| `src/modules/` | Backend placeholders for the next integration stage |
| `src/config/` | SQL configuration and connection pool |

Run route and asset checks with:

```powershell
node --test tests/integration/pages.test.js tests/integration/live.test.js
```

## Database integration next

The official script is in `database/provided/MS3_Database_Solution.sql`. The configuration uses Windows Authentication and `LocalDeliveryMarketplace_Team_00`; the supplied seed has been loaded. Do not rerun either database setup or seed against existing data.

The tests require this seeded local SQL Server. They render the pages, check access rejection, and create isolated temporary accounts/zone to exercise checkout, refund, reorder and delivery; test-owned records are removed afterward. Keep SQL Server running while testing.
