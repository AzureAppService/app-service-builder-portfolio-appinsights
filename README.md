# Astro portfolio — Application Insights edition

A portfolio starter with a project grid, separate Markdown case studies, an About section, and a direct email link. Astro prebuilds the pages; a small Node server serves them and can report page requests to Application Insights. The site works without that connection.

[View the hosted demo](https://starter-portfolio-insights-66155405.app.westus2.builderapps.dev).

## Run locally

Clone your fork (or this repository) and run these commands from the repository root with Node.js 24 and npm:

```sh
npm ci
npm run dev
```

Open the URL printed by Astro. To exercise the production server without telemetry, leave `APPLICATIONINSIGHTS_CONNECTION_STRING` unset, run `npm run build` and `npm start`, then open `http://localhost:8080`. To check the project, run `npm run lint`, `npm run build`, then `npm test`. The tests use the built `dist/` files.

## Make it yours

1. Edit `src/profile.json` to set your name, bio, availability, and email. Replace `public/mark.svg` with your own favicon.
2. Replace the illustrative case studies in `src/content/projects/` with your own Markdown. The file name becomes the project URL. Set `order` to control the grid and pick an `artwork` key defined in `src/components/Artwork.astro` (or replace the supplied illustrations there).
3. Set your colors and fonts in `src/styles/site.css`. Check the homepage and case studies at phone and desktop widths before publishing.

## 1. Deploy the portfolio

Use an Azure development/test subscription with permission to create Builder apps in [West US 2](https://builder.appservice.azure.com/docs/resources/regions/). Commit and push your changes to your fork, keeping `builder.yaml` and `package-lock.json` at its root. Follow the [Builder Portal quickstart](https://builder.appservice.azure.com/docs/quickstarts/portal/) to deploy your fork and branch; grant the Builder GitHub App access when prompted.

After the deployment succeeds, use **Browse** in the app's Overview and open a case study. The site works without the optional steps below, and `/health` should return `OK` to an authorized visitor.

For local source, follow the [Builder CLI ZIP walkthrough](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/). Put `builder.yaml` at the ZIP root and exclude `.env*`, `node_modules/`, `.astro/`, and `dist/`. In `builder app deploy`, pass both `--source-archive` for the ZIP and `--manifest` for the separate `builder.yaml`, which must match the archived file byte for byte. ZIP-only requests aren't ready in the shared preview.

## 2. Create monitoring resources and grant access

For these optional steps, you need Azure CLI, Bash, permission to create monitoring resources and assign roles, and query access to the Log Analytics workspace (for example **Log Analytics Reader**). Use a dedicated test resource group, workspace and Application Insights resource so you can set ingestion limits and clean up without affecting other apps. Builders need outbound access to Azure Monitor; private endpoints are not covered here.

In the Builder app's [**Identity** page](https://builder.appservice.azure.com/docs/guides/managed-identity/#assign-an-identity), enable its **System assigned** identity and save. Copy its **Object (principal) ID**. This workload identity is separate from the Builder app's **Authentication** page, which controls visitor sign-in. You don't need to change visitor sign-in for telemetry.

Sign in with `az login`. Replace the placeholders below with your test subscription ID, an existing dedicated resource group (which can be the Builder app's group), names that aren't already in use, and the Builder app's principal ID. These commands create billable resources.

```bash
set -e
SUBSCRIPTION='<test-subscription-id>'
RG='<dedicated-test-resource-group>'
WORKSPACE='<new-workspace-name>'
INSIGHTS='<new-application-insights-name>'
APP_PRINCIPAL_ID='<builder-app-principal-id>'

WORKSPACE_ID=$(az monitor log-analytics workspace create \
  --subscription "$SUBSCRIPTION" --resource-group "$RG" --location westus2 \
  --workspace-name "$WORKSPACE" --retention-time 30 --quota 0.1 \
  --query id --output tsv)

INSIGHTS_ID="/subscriptions/$SUBSCRIPTION/resourceGroups/$RG/providers/Microsoft.Insights/components/$INSIGHTS"
az rest --subscription "$SUBSCRIPTION" --method put \
  --url "https://management.azure.com$INSIGHTS_ID?api-version=2020-02-02" \
  --body "{\"location\":\"westus2\",\"kind\":\"web\",\"properties\":{\"Application_Type\":\"web\",\"WorkspaceResourceId\":\"$WORKSPACE_ID\",\"DisableLocalAuth\":true}}" \
  --output none

az role assignment create --subscription "$SUBSCRIPTION" \
  --assignee-object-id "$APP_PRINCIPAL_ID" --assignee-principal-type ServicePrincipal \
  --role 'Monitoring Metrics Publisher' --scope "$INSIGHTS_ID" --output none
```

The new Application Insights resource accepts Microsoft Entra-authenticated ingestion only. If you reuse an existing resource instead, grant the same resource-scoped role, but [disable local authentication](https://learn.microsoft.com/azure/azure-monitor/app/azure-ad-authentication#disable-local-authentication) only after confirming all other senders and clients support Entra authentication. Allow a few minutes for the role assignment to propagate.

## 3. Connect and redeploy

1. In Builder, open **Architecture** → **Add connection** → **Application Insights**. Select the resource you just created, choose the app's **System assigned** managed identity and keep the `APPLICATIONINSIGHTS_CONNECTION_STRING` mapping. For this system-assigned setup, leave `APPLICATIONINSIGHTS_CLIENT_ID` unset.
2. Save the named connection. The connection string routes the server exporter; the managed identity authenticates it. Don't duplicate the mapping as a manual app variable or commit it to source. Saving the connection doesn't grant the ingestion role or verify delivery.
3. Redeploy with the new configuration and wait for the version to become active. Use **Add and deploy** if offered, or deploy the source again from **Versions**. For ZIP source, the [ZIP deployment guide](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/#deploy-configuration-changes) explains how to rebuild from the active ZIP with the current configuration.

## 4. Verify telemetry and clean up

Use the hosted URL to visit the homepage and one case study, signing in if required. Use only synthetic traffic for this test. Then open the dedicated **Log Analytics workspace** in the Azure portal, select **Logs**, set the time range to the last 30 minutes, and run:

```kusto
AppRequests
| project TimeGenerated, Name, ResultCode, Success, DurationMs, OperationId
| order by TimeGenerated desc
| take 50
```

Look for `GET /` and `GET /projects/:id`, each with `ResultCode` 200 and `Success` true, at the time you made the visits. Ingestion can take a few minutes. If neither appears, check that the active version includes the named connection, that the selected principal has **Monitoring Metrics Publisher** on the Application Insights resource, and that you're querying its linked workspace. Don't enable key-based ingestion to troubleshoot identity errors.

Telemetry records request duration, status, and fixed route labels for homepage and project GETs, not raw project URLs, query strings, visitor identifiers, assets, or health probes. The workspace above has 30-day retention and a 0.1 GB/day cap, which can overshoot; review [Azure Monitor pricing](https://azure.microsoft.com/pricing/details/monitor/). To stop exporting, remove the named connection and redeploy. When finished, review the resource group and delete only your dedicated test app and monitoring resources; do not delete a shared workspace or a resource group containing unrelated resources.
