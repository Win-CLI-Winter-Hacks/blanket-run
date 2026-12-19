# Allocation Integration Contract (Member 3)

## Endpoint

- **Method & Path:** `GET /allocations/recommendations` (API Gateway → AWS Lambda)
- **Implementation Entry Point:** `allocation-engine/src/index.js`
  - Pure function: `generateRecommendations({ donations, shelters, deliveries }, options)`
  - AWS Lambda handler factory: `createRecommendationHandler({ loadData, reservedStatuses, headers })`

Member 2 wires `loadData` to DynamoDB repositories (returning `{ donations, shelters, deliveries? }`). No AWS SDK calls, table names, or credentials live in `allocation-engine/`.

## Success Response (`200 OK`)

```json
{
  "success": true,
  "isReservation": false,
  "recommendations": [
    {
      "shelterId": "SH001",
      "shelterName": "Hope Shelter",
      "donationId": "DON001",
      "centreId": "CTR-A",
      "centreName": "Centre A",
      "itemType": "blanket",
      "quantity": 50,
      "priority": "high",
      "remainingRequirement": 0,
      "isReservation": false
    }
  ],
  "unmetDemand": [],
  "reviewFlags": [],
  "summary": {
    "recommendationCount": 1,
    "totalRecommendedQuantity": 50,
    "unmetShelterItemCount": 0,
    "totalUnmetQuantity": 0,
    "reviewFlagCount": 0
  }
}
```

### Field Notes

- `isReservation: false` is set both at top level and per recommendation so the UI (Member 1) never displays recommendations as confirmed reservations.
- `distanceKm` (number, rounded to 2 decimals) is included on a recommendation **only** when the shelter and every matching in-stock donation provide valid `{ lat, lng }` or `{ latitude, longitude }` coordinates.
- `unmetDemand[]` entries contain: `shelterId`, `shelterName`, `itemType`, `priority`, `requiredQuantity`, `fulfilledQuantity`, `reservedQuantity`, `recommendedQuantity`, `remainingRequirement`.
- `reviewFlags[]` entries contain: `shelterId`, `shelterName`, `itemType`, `requiredQuantity`, `fulfilledQuantity`, `reservedQuantity`, `excessQuantity`, `reason`, `message`.

## Error Responses

| Status | `error.code` | Cause |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Invalid/missing input fields (`error.details[]` lists exact field paths and messages). |
| `405` | `METHOD_NOT_ALLOWED` | Non-`GET` HTTP method sent to the handler wrapper. |
| `500` | `INTERNAL_ERROR` | Unexpected failure thrown by `loadData`. |

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid allocation input data.",
    "details": [
      {
        "field": "donations[0].availableQuantity",
        "message": "availableQuantity must be a non-negative integer."
      }
    ]
  }
}
```

## Critical Integration Rule (Atomic Claims)

A recommendation returned by `GET /allocations/recommendations` is **not** a reservation. When a volunteer clicks Claim in the frontend:

1. Member 1 must call `POST /deliveries/claim` (Member 2), **not** assume the recommendation is locked.
2. Member 2 must re-validate current `availableQuantity` atomically in DynamoDB and return a conflict response if another volunteer claimed the stock first.
3. On cancellation (`PATCH /deliveries/status`), Member 2 releases the reservation back to `availableQuantity` once; refreshing `GET /allocations/recommendations` then includes the released stock.

## Contract Requests (Cross-Boundary Handoffs)

| ID | Target Owner | Request | Fallback Currently Implemented |
|---|---|---|---|
| `CR-01` | Member 2 + `shared/constants/status.js` | Define canonical delivery status enum values (active reservation vs. `completed` vs. `cancelled`). | Defaults to `['claimed', 'reserved', 'in_transit']`; overridable via `options.reservedStatuses`. |
| `CR-02` | Member 2 + `shared/schemas/shelter.schema.json` | Confirm shelter display field (`name` vs. `shelterName`), priority casing (`high`/`medium`/`low` vs. `High`/`Medium`/`Low`), and whether `reservedBlankets`/`reservedJackets` are persisted or derived from `deliveries`. | Accepts `name` or `shelterName`; normalizes priority case-insensitively to lowercase; prefers explicit `reservedBlankets`/`reservedJackets` and falls back to active `deliveries` without double-counting. |
| `CR-03` | Member 2 + `shared/schemas/donation.schema.json` | Confirm optional coordinate representation inside `location` (if distance preference is desired for demo). | Accepts `{ lat, lng }` or `{ latitude, longitude }` when present; deterministically falls back to `donationId` order for plain strings/missing coords. |
| `CR-04` | Member 2 (`backend/`) | Mount `createRecommendationHandler({ loadData })` on `GET /allocations/recommendations` and configure CORS headers matching Member 1's frontend origin. | Handler factory exported from `allocation-engine/src/index.js` with optional `headers` override. |
| `CR-05` | Member 1 (`frontend/`) | Render loading, empty (`recommendations.length === 0`), error (`success === false`), `unmetDemand`, and `reviewFlags` states, clearly labelling recommendations as *suggested* (non-reserved) until `POST /deliveries/claim` succeeds. | Response includes `isReservation: false`, `unmetDemand[]`, `reviewFlags[]`, and `summary`. |

## Edge-Case Verification Results

Executed via `npm --prefix allocation-engine run test:verbose` (Node.js built-in `node:test`, zero external dependencies):

| Scenario (Role PRD §11 & §9) | Test Result |
|---|---|
| Stock 100, demand 50 → recommend 50 | PASS |
| Stock 30, demand 50 → recommend 30, 20 outstanding | PASS |
| Demand 100, stock 60 → recommend 60, 40 still needed | PASS |
| High / Medium / Low priority order (case-insensitive) | PASS |
| Equal priority tie-break (largest demand first) + partial fulfillment | PASS |
| Mismatched item types (`blanket` vs `jacket`) | PASS |
| No stock (`availableQuantity: 0`) → empty recommendations + unmet demand | PASS |
| Multiple shelters → total recommended never exceeds stock | PASS |
| Requirement reduced below fulfilled + reserved → `reviewFlags` emitted | PASS |
| Explicit `reservedBlankets` avoids double-counting with `deliveries` | PASS |
| Volunteer cancellation → released stock recommended on refresh | PASS |
| Illustrative `sample-data.json` exact totals + no input mutation | PASS |
| Distance ranking when all coordinates valid + fallback when absent | PASS |
| Validation errors, duplicate IDs, `availableQuantity > totalQuantity` | PASS |
| Lambda handler responses (`200`, `400`, `405`, `500`) | PASS |
