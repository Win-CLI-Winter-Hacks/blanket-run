# Member 2 backend

The frontend calls API Gateway, which routes requests to Node.js Lambda handlers. The handlers validate requests and use the AWS SDK for JavaScript v3 to read and write DynamoDB. CloudWatch captures function and HTTP API logs.

The HTTP API provides eight MVP routes and handles CORS for the configured frontend origin. Each function has a role scoped to its DynamoDB tables and operations. The recommendations function loads inventory and shelters from DynamoDB and passes them to Member 3's allocation engine. The claim function validates the actual stock and shelter capacity when it writes.

Start with the [manual deployment checklist](setup-guide.md), [API contract](api-documentation.md) and [table schema](database-schema.md).
