# Dashly — Local Delivery Marketplace

Team 135’s Milestone 3 app uses Express, EJS and SQL Server. The first design version includes a colorful landing page, access screens, and customer, admin, business partner and rider workspaces.

## Run the application

Start the application with the existing SQL connection:

```powershell
node src/server.js
```

Open http://localhost:3000. Dependencies must already be installed; on a new machine use `npm install` and configure `.env` from `.env.example`.

## What is ready

- Customer: overview, businesses, menus, favorites, addresses, saved cards, cart, checkout, orders and order tracking.
- Admin: overview, business management, approvals, team, vouchers, governance, zones and reports.
- Partner: overview, business profile, products and performance.
- Rider: overview, active deliveries, history and performance.
- Shared navigation, role switching, search/filter controls, dialogs, notifications, responsive styles and original SVG illustrations.

The screens use clearly marked sample data. Form submissions, payment confirmation, approval and delivery actions are browser previews. They do not create accounts, place orders, save records or run SQL procedures. Preview routes are public and do not provide authentication. Client changes may reset on refresh.

## Where to edit

| Location | Responsibility |
| --- | --- |
| `src/routes/preview.js` | Preview URLs and rendering |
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
node --test tests/integration/pages.test.js
```

## Database integration next

The official script remains unchanged in `database/provided/MS3_Database_Solution.sql`. The current configuration uses Windows Authentication and `LocalDeliveryMarketplace_Team_00`. The official seed file is still needed; sample UI records are separate from SQL data.

Next implement server sessions, role authorization and parameterized calls to the official SQL objects, starting with login and one complete role flow. Keep business rules in SQL and display helpful return-code messages. Never expose `.env`, server code or full card details through public files.
