# Member 2 manual checklist

1. Sign in to the team's AWS sandbox using your approved AWS CLI profile. In PowerShell, set `$env:AWS_PROFILE` to that profile and run `aws sts get-caller-identity` to confirm the account. Your deployment identity needs permission to provision the stack. Use the same AWS region throughout.
2. From `backend`, run `npm ci` and `npx serverless login`. Set the frontend origin and deploy. Use the exact Amplify origin if it's ready, or use the local frontend origin for your first run.

   ```powershell
   $env:FRONTEND_ORIGIN = 'http://localhost:5173'
   npm run deploy -- --stage dev --region ap-southeast-2
   ```

   The stack creates the API, eight Lambda functions, their execution roles and four DynamoDB tables. Copy the API base URL from the deployment output. This is a demo API with public routes, so use sample data in the sandbox.

   Run `npm ci` again before deploying updates to the allocation engine. The backend installs a copy of that local package for Lambda.

3. In DynamoDB, open **Explore items** for `blanket-run-backend-dev-volunteers` in the deployment region. Create the following sample record in JSON view with DynamoDB JSON enabled.

   ```json
   {
     "volunteerId": {"S": "demo-volunteer"},
     "name": {"S": "Demo Volunteer"},
     "contact": {"S": "demo@example.com"},
     "availability": {"BOOL": true}
   }
   ```

4. Run the smoke test from `backend` using the API Gateway URL. It creates fresh demo records, submits simultaneous claims, checks the losing response, verifies cancellation and completion, and checks duplicate requests.

   ```powershell
   node scripts/smoke.js 'https://YOUR_API_ID.execute-api.ap-southeast-2.amazonaws.com' demo-volunteer
   ```

5. Open CloudWatch Logs and DynamoDB during the demo. Show one successful claim and one rejected claim, then show the inventory and shelter counts after cancellation or completion.
6. Give Members 1 and 3 the base URL, volunteer ID and [API contract](api-documentation.md). Ask Member 1 for the deployed Amplify origin, set it in `FRONTEND_ORIGIN`, and redeploy. Verify the workflow together from the deployed frontend.
7. Open a pull request from your fork's `aws-backend` branch into the team repository's `main`.
