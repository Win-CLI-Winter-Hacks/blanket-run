# Allocation Algorithm Specification (Member 3)

## Purpose & Scope

The allocation engine in `allocation-engine/` implements the deterministic MVP heuristic for **Blanket Run** (FR-05, Member 3 PRD §§4–9). It evaluates live shelter demand against available donation stock and produces **non-binding recommendations** (`isReservation: false`).

The backend (Member 2) remains the sole authority for confirming reservations via atomic claims (`POST /deliveries/claim`).

## Inputs

| Entity | Required Fields | Optional Fields |
|---|---|---|
| `donations[]` | `donationId`, `centreId`, `centreName`, `itemType` (`blanket` \| `jacket`), `availableQuantity` (int ≥ 0) | `totalQuantity` (int ≥ `availableQuantity`), `reservedQuantity`, `location` (`{ lat, lng }` or `{ latitude, longitude }` or string) |
| `shelters[]` | `shelterId`, `name` (or `shelterName`), `priority` (`high` \| `medium` \| `low`, case-insensitive), `requiredBlankets`, `requiredJackets`, `fulfilledBlankets`, `fulfilledJackets` | `reservedBlankets`, `reservedJackets`, `location` |
| `deliveries[]` | *(entire array optional)* `deliveryId`, `donationId`, `shelterId`, `itemType`, `quantity` (int > 0), `status` | — |

Missing or invalid fields fail loudly with a structured `ValidationError` (`code: "VALIDATION_ERROR"`). No values are silently invented.

## Matching & Priority Rules

1. **Item-type matching:** Only `blanket` stock matches `blanket` demand; only `jacket` stock matches `jacket` demand.
2. **Stock filtering:** Only donations with `availableQuantity > 0` enter the matching pool. `availableQuantity` is read directly without re-subtracting `reservedQuantity`.
3. **Outstanding demand formula:**
   `rawOutstanding = required - fulfilled - reserved`
   `outstandingDemand = max(0, rawOutstanding)`
   - If `reservedBlankets` / `reservedJackets` is explicitly provided on a shelter, that value is used directly.
   - Otherwise, `reserved` is summed from `deliveries` matching `(shelterId, itemType)` whose lowercased `status` is in `DEFAULT_RESERVED_STATUSES` (`["claimed", "reserved", "in_transit"]`).
   - Cancelled deliveries never reduce demand.
4. **Requirement-reduction review flags:** If `rawOutstanding < 0` (e.g., a shelter reduced its requirement below already-fulfilled or reserved stock), validation still succeeds, `outstandingDemand` clamps to `0`, and a `reviewFlags` entry is emitted with:
   - `reason: "FULFILLED_EXCEEDS_REQUIREMENT"` when `fulfilled > required`, or
   - `reason: "RESERVATIONS_EXCEED_REQUIREMENT"` when `fulfilled + reserved > required`.
5. **Shelter sort order:**
   1. Priority rank: `high` (0) → `medium` (1) → `low` (2)
   2. Largest total `outstandingDemand` (`blankets + jackets`) descending
   3. `shelterId` ascending (deterministic tie-break)
6. **Donation sort order (per shelter + itemType):**
   - If the shelter **and every** matching in-stock donation have usable coordinates (`lat ∈ [-90, 90]`, `lng ∈ [-180, 180]`), sort by Haversine `distanceKm` ascending, tie-break by `donationId` ascending, and attach `distanceKm` (rounded to 2 decimals) on each recommendation.
   - Otherwise, sort strictly by `donationId` ascending and omit `distanceKm`.
7. **Allocation step:** For each matching donation, allocate `quantity = min(needed, remainingStock)`, decrement both in-memory counters, and record `remainingRequirement = needed` after the allocation. Caller input objects are never mutated.
8. **Partial fulfillment & unmet demand:** Any shelter + itemType with `needed > 0` after exhausting matching donations is emitted explicitly in `unmetDemand`.

## Worked Illustrative Example (`allocation-engine/data/sample-data.json`)

| Shelter | Item | Demand | Priority |
|---|---|---|---|
| Shelter A (`SH001`) | `blanket` | 50 | `high` |
| Shelter C (`SH003`) | `jacket` | 40 | `high` |
| Shelter B (`SH002`) | `blanket` | 30 | `medium` |

| Donation | Centre | Item | `availableQuantity` |
|---|---|---|---|
| `DON001` | Centre A | `blanket` | 60 |
| `DON002` | Centre A | `jacket` | 20 |
| `DON003` | Centre B | `blanket` | 40 |
| `DON004` | Centre B | `jacket` | 30 |

Execution sequence:
1. `SH001` (`high`, 50 blankets): `DON001` → 50 (`remainingRequirement: 0`; `DON001` left: 10)
2. `SH003` (`high`, 40 jackets): `DON002` → 20 (`remainingRequirement: 20`; `DON002` left: 0), then `DON004` → 20 (`remainingRequirement: 0`; `DON004` left: 10)
3. `SH002` (`medium`, 30 blankets): `DON001` → 10 (`remainingRequirement: 20`; `DON001` left: 0), then `DON003` → 20 (`remainingRequirement: 0`; `DON003` left: 20)

Result: `recommendations` length 5, `totalRecommendedQuantity: 120`, `unmetDemand: []`, `reviewFlags: []`.

## Complexity & Limitations

- Time complexity: `O(S log S + S · I · D log D)` where `S` = shelters, `I` = 2 item types, `D` = donations.
- Space complexity: `O(S + D)` (in-memory copy of `availableQuantity`).
- This is a deterministic greedy MVP heuristic, **not** a globally optimal multi-centre logistics solver. It does not guarantee minimum total shipping distance across all shelters simultaneously.
