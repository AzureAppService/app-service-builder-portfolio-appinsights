# Astro portfolio — Application Insights edition

A portfolio starter with a project grid, separate Markdown case studies, an About section, and a direct email link. Astro prebuilds the pages; a small Node server serves them and can report page requests to Application Insights. The site works without that connection.

[View the hosted demo](https://starter-portfolio-insights-66155405.app.westus2.builderapps.dev).

## Run locally

With Node.js 24 and npm:

```sh
npm ci
npm run dev
```

`npm run dev` is for editing the Astro site. To exercise the production server, run `npm run build` and `npm start`, then open `http://localhost:8080`. To check the project, run `npm run lint`, `npm run build`, then `npm test`.

## Make it yours

1. Edit `src/profile.json` to set your name, bio, availability, and email. Replace `public/mark.svg` with your own favicon.
2. Replace the illustrative case studies in `src/content/projects/` with your own Markdown. The file name becomes the project URL. Set `order` to control the grid and pick an `artwork` key defined in `src/components/Artwork.astro` (or replace the supplied illustrations there).
3. Set your colors and fonts in `src/styles/site.css`. Check the homepage and case studies at phone and desktop widths before publishing.

## Deploy, then connect Application Insights

1. In [App Service Builder](https://builder.appservice.azure.com/docs/), deploy from your own repository or [a ZIP of the source](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/). Keep `builder.yaml` and the lockfile at the source root, and exclude `.env*`, `node_modules/`, `.astro/`, and `dist/`. Confirm the site opens before adding a connection.
2. Create or select a workspace-based Application Insights resource. Enable a system-assigned managed identity for the Builder app and grant that identity **Monitoring Metrics Publisher** on the Application Insights resource, not on the subscription. For Entra-only ingestion, disable local authentication on the Application Insights resource after checking that no other clients depend on it.
3. Add an **Application Insights** connection to the deployed Builder app. Select the resource and the app's managed identity, and retain the runtime mapping `APPLICATIONINSIGHTS_CONNECTION_STRING`. The app uses that value for routing and its managed identity for authentication. Don't save the connection string in the repository or add a duplicate runtime variable. If using a user-assigned identity instead, also set `APPLICATIONINSIGHTS_CLIENT_ID` to its client ID.
4. Redeploy to apply the saved connection. Open the homepage and a case study. Application Insights may take a few minutes to show request spans; check for `GET /` and `GET /projects/:id` in **Transaction search**. To turn telemetry off, remove the connection (and any manual routing variable) and redeploy.

Telemetry records request duration, status, and a fixed route label for homepage and project GETs. It does not collect raw project URLs, query strings, visitor identifiers, asset requests, or health probes. There is no browser tracking script. Telemetry may incur Azure Monitor charges.

See the [Builder connections guide](https://builder.appservice.azure.com/docs/guides/connect-to-services/) for configuration details.
