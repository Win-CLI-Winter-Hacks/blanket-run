# Blanket Run setup

## Deploy the API

Sign in to the team AWS sandbox and to Serverless Framework. Confirm your AWS profile with `aws sts get-caller-identity`. From `backend` run:

```powershell
npm ci
npx serverless login
npm run deploy -- --stage dev --region ap-southeast-2
```

The deployment creates the API, DynamoDB tables, and an invite-only Cognito user pool. Use the stack outputs `HttpApiUrl` and `AccountsPoolId` for the next steps. Run `npm ci` again before deploying changes to the local allocation engine dependency.

## Invite team accounts

1. In the AWS console, open the stack's Cognito user pool and create each teammate's user with a temporary password. Share the invite privately.
2. Add each user to the `admins` or `volunteers` group. An account without either group cannot access application data.
3. Tell users to sign in with their Cognito username and change their temporary password on first sign-in.
4. Use an admin account to create or edit donations and shelters. Sign in as a volunteer to claim and deliver. A volunteer record is created automatically when their first claim succeeds.

The login expires after 30 minutes. Reloading the page clears the in-memory session. Deliveries created before Cognito are visible to administrators.

## Run the frontend locally

From `frontend` run:

```powershell
npm ci
$env:VITE_API_BASE_URL = 'https://YOUR_API_ID.execute-api.ap-southeast-2.amazonaws.com'
npm run dev -- --host localhost --port 5173 --strictPort
```

Open `http://localhost:5173`. Sign in with a Cognito account from the same API stack. For a hosted build, set the same Vite variable at build time. The `dev` API allows the existing Amplify origin by default. Set `FRONTEND_ORIGIN` before deploying if you use a different frontend origin.

For a manual Amplify update, run `npm run build` with that Vite variable, zip the **contents** of `frontend/dist`, and deploy the ZIP to your Amplify branch. Keep the SPA rewrite to `/index.html` so direct links like `/deliveries` load.

## Deploy automatically from GitHub

Connect Amplify Hosting to `Win-CLI-Winter-Hacks/blanket-run` and select `main`. Grant the regional AWS Amplify GitHub App access to that repository. The repository's root `amplify.yml` installs and builds the React app in `frontend` and publishes `frontend/dist`.

In Amplify, set `VITE_API_BASE_URL` to the API Gateway base URL. Enable automatic builds for `main` and keep the SPA rewrite. The organization-connected frontend is `https://main.d300oaxv0vl0gw.amplifyapp.com`. The `dev` API allows both this origin and the original manual dev frontend. Set `FRONTEND_ORIGIN` if you move the organization-connected frontend to another domain.

## Verify the flow

The smoke test accepts Cognito **access tokens** for one administrator and one volunteer through `BLANKET_RUN_ADMIN_TOKEN` and `BLANKET_RUN_VOLUNTEER_TOKEN`. Keep tokens out of source files and logs. From `backend` run `node scripts/smoke.js <api-base-url>`. It creates sample records in the target stack.
