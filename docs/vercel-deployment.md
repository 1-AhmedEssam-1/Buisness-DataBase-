# Vercel deployment

This repository is prepared for Vercel's native Express support. Local `npm start` and Windows Authentication still work. The web host is Vercel; the database remains Azure SQL. No Render or Azure App Service deployment files are required.

## Before pushing

Review `git status` and the diff, then commit/push the intended changes. A copied repository with the same origin and branch updates that existing GitHub project when pushed; it does not create a separate repository automatically. Use the existing submission repository only if this copy is the intended updated version of that same project.

Keep `.env`, `.vercel/`, node_modules, temporary files, downloaded publish profiles and private keys out of commits. `.env.example` contains placeholders and should be committed. SQL scripts and project documentation stay in the repository for marking, but `.vercelignore` excludes them from deployment uploads. A `.gitignore` rule does not remove files that were already committed previously.

## Azure SQL prerequisites

The milestone schema and seed must already be installed. Run `database/helpers/web-sessions.sql` once on the Azure database. It adds the shared session table without replacing milestone tables/procedures. Do not rerun the schema/seed against existing populated tables.

Azure SQL must permit the Vercel function's outbound connection. Vercel's fixed outbound IP feature is on Pro/Enterprise; Hobby does not provide a stable outbound address to use as a permanent firewall rule. The Azure "Allow Azure services" option does not automatically allow Vercel. Decide on supported networking before expecting a working cloud login; do not assume importing the repository resolves a SQL firewall block. No firewall rules are changed by this code, and these instructions do not silently open the database to all public IPs.

## Publish

1. Commit and push this repository after reviewing the changes.
2. Open https://vercel.com/new and import the GitHub repository.
3. Root Directory: the directory containing package.json. If it is at the repository root, keep the root unchanged.
4. Framework Preset: Express. Runtime: Node.js 24.x. Keep the default build/output settings; `vercel.json` supplies `npm ci --omit=dev --omit=optional` and includes the EJS templates.
5. Add the following Production environment variables before deploying:

| Name | Value |
| --- | --- |
| DB_AUTH | sql |
| DB_SERVER | your-server.database.windows.net |
| DB_NAME | LocalDeliveryMarketplace_Team_00, or your actual database name |
| DB_USER | Your Azure SQL login |
| DB_PASSWORD | Its password |
| SESSION_SECRET | A stable long random secret |
| SESSION_STORE | sql |
| NODE_ENV | production (normally set by Vercel) |

Do not set DB_INSTANCE, PORT or App Service's SCM_DO_BUILD_DURING_DEPLOYMENT. Do not upload .env. Generate a secret locally with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

6. Click Deploy. Open the generated HTTPS URL and then `/login`.
7. Check login, reads, adding to cart and logout. Use Vercel Runtime Logs for failures; SQL connection timeouts/IP errors require fixing network access, not rerunning the database setup.
8. Future pushes to the configured production branch trigger deployments. Redeploy after editing environment variables. Use a separate database/secret if enabling preview deployments for experiments.

Cloud mode uses the portable SQL driver, verified encryption, secure cookies and the SQL session store. Vercel imports `src/app.js` without starting a local listener; public assets are in `public/`. No Vercel account, repository connection or published deployment is created by these source files.

Official references:
- https://vercel.com/docs/frameworks/backend/express
- https://vercel.com/docs/git
- https://vercel.com/docs/environment-variables
- https://vercel.com/changelog/static-ips-are-now-available-for-more-secure-connectivity
