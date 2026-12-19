# Member 2 API contract

Use the API Gateway URL as the base URL. Send JSON with `Content-Type: application/json` on write requests. List responses are arrays. Create and update responses are individual records.

| Method and path | Request | Success |
| --- | --- | --- |
| `GET /donations` | Optional `?itemType=blanket` or `?itemType=jacket` | 200 donation array |
| `POST /donations` | `{"centreId":"centre-1","centreName":"Main Centre","location":"North Campus","itemType":"blanket","quantity":100}` | 201 donation |
| `GET /shelters` | None | 200 shelter array |
| `POST /shelters` | `{"name":"Warm House","location":"West Campus","requiredBlankets":50,"requiredJackets":10,"priority":"High"}` | 201 shelter |
| `GET /deliveries` | None | 200 delivery array |
| `POST /deliveries/claim` | `{"deliveryId":"<uuid>","donationId":"<id>","shelterId":"<id>","volunteerId":"demo-volunteer","quantity":20}` | 201 new claim, 200 replay |
| `PATCH /deliveries/status` | `{"deliveryId":"<id>","status":"delivered"}` or send `"cancelled"` | 200 updated delivery |
| `GET /allocations/recommendations` | None | 200 recommendation result with `isReservation: false` |

- **Donations** return the generated `donationId`, centre fields, location, item type, total, available, reserved and delivered quantities, and `createdAt`.
- **Shelters** return the generated `shelterId`, name, location, priority, and required, reserved and fulfilled counts for blankets and jackets. Priority is `High`, `Medium` or `Low`.
- **Deliveries** return the three referenced IDs, `deliveryId`, item type, quantity, status, `createdAt` and `updatedAt`.
- Use whole numbers up to 1,000,000. Shelter requirements can be zero. Donation and claim quantities start at one.

Generate a UUID once per claim attempt. Reuse it on network retries, either as `deliveryId` or as the `Idempotency-Key` header. When supplying both, use the same value. A replay returns the current delivery record, even after completion or cancellation. Reusing the ID with different claim details returns 409.

Claims require an existing volunteer ID. Delivery transitions are `claimed → cancelled` and `claimed → delivered`. A repeat transition returns 409. Refresh the record to confirm a previous transition after a network timeout.

Errors use `{"error":{"code":"CLAIM_CONFLICT","message":"..."}}`. Expect 400 for invalid input, 404 for a missing record, 409 for a conflict and 500 for an unexpected failure.

## Integration

Member 1 can sum `totalQuantity`, `availableQuantity`, `reservedQuantity` and `deliveredQuantity` from donations for inventory totals. Display pickup and drop-off locations by joining deliveries with donations and shelters on their IDs.

The recommendations route runs Member 3's allocation engine on the current donations and shelters. The engine uses required minus fulfilled minus reserved to determine shelter capacity. Refresh recommendations after claims, cancellations and completions. See the [allocation response contract](allocation-integration-contract.md).
