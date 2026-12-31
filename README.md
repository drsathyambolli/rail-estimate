# Rail Estimate

Makes construction estimates from **DSR 2023** and **SCR USSOR 2021** rates, with measurements, an abstract of cost, and an Excel file in the office layout.

**Source of Templates:** Vignesh Vaddepalli, Trackman-IV, KRMR
**Web application developer:** Bolli Sathyam, Trackman-IV, KRMR

## What it does

- Type a work, such as `gate lodge 4.2 x 4.2` or `compound wall 250 m`, and the item numbers and quantities are filled in.
- Edit every measurement row: Nos x Nos x L x B x D.
- Search 3,493 DSR items and 1,098 USSOR items.
- Download the Excel, edit it, and upload it again.
- Sign in with Google to keep estimates in your own Google Drive.

## Where things are kept

| Kept in this repository | Kept in each user's Google Drive |
|---|---|
| Website code | Estimates (`.xlsx`), in the folder "Rail Estimates" |
| `data/dsr-2023.json`, `data/ussor-2021.json` | `rail-estimate-templates.json` (past estimates and works list) |

## Switch on Google sign-in (once)

1. Open https://console.cloud.google.com and make a project named Rail Estimate.
2. In APIs and services, open Library and enable **Google Drive API**.
3. Open the OAuth consent screen (Google Auth Platform). Choose External and fill in the app name and your email.
4. In Data access, add the scope `https://www.googleapis.com/auth/drive.file`.
5. In Audience, add the Gmail address of each user as a test user, or press Publish app.
6. In Clients, create an OAuth client of type **Web application**. Under Authorised JavaScript origins add `https://drsathyambolli.github.io`.
7. Copy the client ID, which ends in `.apps.googleusercontent.com`, into `config.js`. The client secret is not needed. Never put it here.

The site asks only for `drive.file`, so it can see only files it made itself.

## Files

`core.js` rates and totals, `build.js` quantities from sizes, `excel.js` Excel writing and reading, `drive.js` Google sign-in, `app.js` pages.

Test: `node test/check.js`

Rates are from the published CPWD DSR 2023 and SCR USSOR 2021. The size-based quantities use thumb rules. Check every estimate before sanction.
