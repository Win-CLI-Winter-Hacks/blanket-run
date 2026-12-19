# Member 2 backend

The frontend calls API Gateway, which routes requests to Node.js Lambda handlers. The handlers validate requests and use the AWS SDK for JavaScript v3 to read and write DynamoDB. CloudWatch captures function and HTTP API logs.

The HTTP API validates Cognito access tokens and handles CORS for the configured frontend origin. Lambda enforces admin and volunteer permissions and restricts volunteers to their own deliveries. Each function has a role scoped to its DynamoDB tables and operations. The recommendations function loads inventory and shelters from DynamoDB and passes them to Member 3's allocation engine. The claim function validates stock and shelter capacity in the transaction.

Start with the [manual deployment checklist](setup-guide.md), [API contract](api-documentation.md) and [table schema](database-schema.md).
