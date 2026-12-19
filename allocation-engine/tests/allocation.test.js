'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const sampleData = require('../data/sample-data.json');
const {
  allocateDonations,
  generateRecommendations,
  createRecommendationHandler,
  ValidationError,
} = require('../src');

function makeDonation(overrides = {}) {
  return {
    donationId: 'DON-1',
    centreId: 'CTR-1',
    centreName: 'Centre One',
    itemType: 'blanket',
    totalQuantity: 100,
    availableQuantity: 100,
    reservedQuantity: 0,
    ...overrides,
  };
}

function makeShelter(overrides = {}) {
  return {
    shelterId: 'SH-1',
    name: 'Hope Shelter',
    location: 'Downtown',
    requiredBlankets: 50,
    requiredJackets: 0,
    fulfilledBlankets: 0,
    fulfilledJackets: 0,
    priority: 'high',
    ...overrides,
  };
}

// --- Core PRD Section 11 test cases ---

test('1. Stock 100, demand 50 -> recommends 50 and no unmet demand', () => {
  const result = generateRecommendations({
    donations: [makeDonation({ availableQuantity: 100, totalQuantity: 100 })],
    shelters: [makeShelter({ requiredBlankets: 50 })],
  });

  assert.equal(result.success, true);
  assert.equal(result.isReservation, false);
  assert.equal(result.recommendations.length, 1);
  assert.deepEqual(result.recommendations[0], {
    shelterId: 'SH-1',
    shelterName: 'Hope Shelter',
    donationId: 'DON-1',
    centreId: 'CTR-1',
    centreName: 'Centre One',
    itemType: 'blanket',
    quantity: 50,
    priority: 'high',
    remainingRequirement: 0,
    isReservation: false,
  });
  assert.equal(result.unmetDemand.length, 0);
  assert.equal(result.summary.totalRecommendedQuantity, 50);
  assert.equal(result.summary.totalUnmetQuantity, 0);
});

test('2. Stock 30, demand 50 -> recommends 30 and shows 20 outstanding', () => {
  const result = allocateDonations({
    donations: [makeDonation({ availableQuantity: 30, totalQuantity: 30 })],
    shelters: [makeShelter({ requiredBlankets: 50 })],
  });

  assert.equal(result.recommendations.length, 1);
  assert.equal(result.recommendations[0].quantity, 30);
  assert.equal(result.recommendations[0].remainingRequirement, 20);
  assert.equal(result.unmetDemand.length, 1);
  assert.equal(result.unmetDemand[0].remainingRequirement, 20);
  assert.equal(result.unmetDemand[0].recommendedQuantity, 30);
});

test('2b. Demand 100, stock 60 -> recommends 60 and shows 40 still needed', () => {
  const result = allocateDonations({
    donations: [makeDonation({ availableQuantity: 60, totalQuantity: 60 })],
    shelters: [makeShelter({ requiredBlankets: 100 })],
  });

  assert.equal(result.recommendations[0].quantity, 60);
  assert.equal(result.recommendations[0].remainingRequirement, 40);
  assert.equal(result.unmetDemand[0].remainingRequirement, 40);
});

test('3. High and low priority -> high priority is processed first (case-insensitive input)', () => {
  const result = allocateDonations({
    donations: [makeDonation({ availableQuantity: 40, totalQuantity: 40 })],
    shelters: [
      makeShelter({ shelterId: 'SH-LOW', name: 'Low Shelter', requiredBlankets: 40, priority: 'Low' }),
      makeShelter({ shelterId: 'SH-MED', name: 'Med Shelter', requiredBlankets: 40, priority: 'Medium' }),
      makeShelter({ shelterId: 'SH-HIGH', name: 'High Shelter', requiredBlankets: 40, priority: 'HIGH' }),
    ],
  });

  assert.equal(result.recommendations.length, 1);
  assert.equal(result.recommendations[0].shelterId, 'SH-HIGH');
  assert.equal(result.recommendations[0].priority, 'high');
  assert.equal(result.recommendations[0].quantity, 40);
  assert.deepEqual(
    result.unmetDemand.map((u) => [u.shelterId, u.priority, u.remainingRequirement]),
    [
      ['SH-MED', 'medium', 40],
      ['SH-LOW', 'low', 40],
    ]
  );
});

test('3b. Equal priority tie-break -> largest outstanding demand first, then partial fulfillment', () => {
  const result = allocateDonations({
    donations: [makeDonation({ availableQuantity: 80, totalQuantity: 80 })],
    shelters: [
      makeShelter({ shelterId: 'SH-A', name: 'Alpha', requiredBlankets: 40, priority: 'high' }),
      makeShelter({ shelterId: 'SH-B', name: 'Beta', requiredBlankets: 60, priority: 'high' }),
    ],
  });

  assert.deepEqual(
    result.recommendations.map((r) => ({ shelterId: r.shelterId, quantity: r.quantity, remaining: r.remainingRequirement })),
    [
      { shelterId: 'SH-B', quantity: 60, remaining: 0 },
      { shelterId: 'SH-A', quantity: 20, remaining: 20 },
    ]
  );
  assert.equal(result.unmetDemand.length, 1);
  assert.equal(result.unmetDemand[0].shelterId, 'SH-A');
  assert.equal(result.unmetDemand[0].remainingRequirement, 20);
});

test('4. Mismatched item types -> blanket demand does not match jacket stock', () => {
  const result = allocateDonations({
    donations: [makeDonation({ itemType: 'jacket', availableQuantity: 50, totalQuantity: 50 })],
    shelters: [makeShelter({ requiredBlankets: 30, requiredJackets: 0 })],
  });

  assert.equal(result.recommendations.length, 0);
  assert.equal(result.unmetDemand.length, 1);
  assert.equal(result.unmetDemand[0].itemType, 'blanket');
  assert.equal(result.unmetDemand[0].remainingRequirement, 30);
});

test('5. No stock -> returns empty recommendations and reports unmet demand', () => {
  const result = allocateDonations({
    donations: [makeDonation({ availableQuantity: 0, totalQuantity: 50 })],
    shelters: [makeShelter({ requiredBlankets: 25, requiredJackets: 10 })],
  });

  assert.deepEqual(result.recommendations, []);
  assert.equal(result.unmetDemand.length, 2);
  assert.equal(result.summary.totalUnmetQuantity, 35);
});

test('6. Multiple shelters -> total recommendations never exceed available stock', () => {
  const donations = [
    makeDonation({ donationId: 'DON-1', availableQuantity: 40, totalQuantity: 40 }),
    makeDonation({ donationId: 'DON-2', availableQuantity: 35, totalQuantity: 35 }),
  ];
  const shelters = [
    makeShelter({ shelterId: 'SH-1', requiredBlankets: 50, priority: 'high' }),
    makeShelter({ shelterId: 'SH-2', requiredBlankets: 50, priority: 'high' }),
    makeShelter({ shelterId: 'SH-3', requiredBlankets: 50, priority: 'medium' }),
  ];

  const result = allocateDonations({ donations, shelters });

  const totalByDonation = new Map();
  for (const rec of result.recommendations) {
    totalByDonation.set(rec.donationId, (totalByDonation.get(rec.donationId) || 0) + rec.quantity);
  }

  assert.equal(totalByDonation.get('DON-1'), 40);
  assert.equal(totalByDonation.get('DON-2'), 35);
  assert.equal(result.summary.totalRecommendedQuantity, 75);
  assert.equal(result.summary.totalUnmetQuantity, 75);
});

test('7. Requirement reduced -> recalculates demand and flags reservations exceeding new need', () => {
  const result = allocateDonations({
    donations: [makeDonation({ availableQuantity: 50, totalQuantity: 100, reservedQuantity: 30 })],
    shelters: [
      makeShelter({
        shelterId: 'SH-1',
        requiredBlankets: 20, // reduced below 10 fulfilled + 30 reserved
        fulfilledBlankets: 10,
      }),
    ],
    deliveries: [
      {
        deliveryId: 'DEL-1',
        donationId: 'DON-1',
        shelterId: 'SH-1',
        itemType: 'blanket',
        quantity: 30,
        status: 'claimed',
      },
    ],
  });

  assert.equal(result.recommendations.length, 0);
  assert.equal(result.unmetDemand.length, 0);
  assert.equal(result.reviewFlags.length, 1);
  assert.equal(result.reviewFlags[0].reason, 'RESERVATIONS_EXCEED_REQUIREMENT');
  assert.equal(result.reviewFlags[0].excessQuantity, 20);
  assert.equal(result.reviewFlags[0].reservedQuantity, 30);
});

test('7b. Explicit reservedBlankets on shelter overrides delivery aggregation (no double-counting)', () => {
  const result = allocateDonations({
    donations: [makeDonation({ availableQuantity: 50, totalQuantity: 100 })],
    shelters: [
      makeShelter({
        shelterId: 'SH-1',
        requiredBlankets: 50,
        fulfilledBlankets: 10,
        reservedBlankets: 15,
      }),
    ],
    deliveries: [
      {
        deliveryId: 'DEL-1',
        donationId: 'DON-1',
        shelterId: 'SH-1',
        itemType: 'blanket',
        quantity: 15,
        status: 'claimed',
      },
    ],
  });

  // 50 required - 10 fulfilled - 15 reserved = 25 (NOT 10)
  assert.equal(result.recommendations[0].quantity, 25);
});

test('8. Volunteer cancellation -> released stock is available after refresh and cancelled delivery does not reduce demand', () => {
  const beforeCancel = allocateDonations({
    donations: [makeDonation({ availableQuantity: 10, totalQuantity: 50, reservedQuantity: 40 })],
    shelters: [makeShelter({ requiredBlankets: 50, fulfilledBlankets: 0 })],
    deliveries: [
      {
        deliveryId: 'DEL-1',
        donationId: 'DON-1',
        shelterId: 'SH-1',
        itemType: 'blanket',
        quantity: 40,
        status: 'claimed',
      },
    ],
  });

  assert.equal(beforeCancel.recommendations.length, 1);
  assert.equal(beforeCancel.recommendations[0].quantity, 10);

  // After backend atomically releases reservation and marks delivery cancelled:
  const afterCancel = allocateDonations({
    donations: [makeDonation({ availableQuantity: 50, totalQuantity: 50, reservedQuantity: 0 })],
    shelters: [makeShelter({ requiredBlankets: 50, fulfilledBlankets: 0 })],
    deliveries: [
      {
        deliveryId: 'DEL-1',
        donationId: 'DON-1',
        shelterId: 'SH-1',
        itemType: 'blanket',
        quantity: 40,
        status: 'cancelled',
      },
    ],
  });

  assert.equal(afterCancel.recommendations.length, 1);
  assert.equal(afterCancel.recommendations[0].quantity, 50);
  assert.equal(afterCancel.unmetDemand.length, 0);
});

// --- Illustrative Example (Role PRD Section 5) ---

test('Illustrative sample-data.json produces exact expected totals and does not mutate inputs', () => {
  const snapshot = JSON.stringify(sampleData);
  const result = generateRecommendations(sampleData);

  assert.equal(JSON.stringify(sampleData), snapshot);
  assert.equal(result.success, true);
  assert.equal(result.unmetDemand.length, 0);
  assert.equal(result.reviewFlags.length, 0);

  const totals = {};
  for (const rec of result.recommendations) {
    const key = `${rec.shelterName}:${rec.itemType}`;
    totals[key] = (totals[key] || 0) + rec.quantity;
  }

  assert.deepEqual(totals, {
    'Shelter A:blanket': 50,
    'Shelter C:jacket': 40,
    'Shelter B:blanket': 30,
  });

  // High priority shelters must appear before Medium priority shelter.
  const firstMediumIndex = result.recommendations.findIndex((r) => r.priority === 'medium');
  const lastHighIndex = result.recommendations.map((r) => r.priority).lastIndexOf('high');
  assert.ok(lastHighIndex < firstMediumIndex);
});

// --- Optional coordinates / distance preference ---

test('Prefers nearby collection centre when all coordinates are usable', () => {
  const result = allocateDonations({
    donations: [
      makeDonation({
        donationId: 'DON-FAR',
        centreId: 'CTR-FAR',
        centreName: 'Far Centre',
        availableQuantity: 50,
        totalQuantity: 50,
        location: { lat: 28.9, lng: 77.5 },
      }),
      makeDonation({
        donationId: 'DON-NEAR',
        centreId: 'CTR-NEAR',
        centreName: 'Near Centre',
        availableQuantity: 50,
        totalQuantity: 50,
        location: { lat: 28.6139, lng: 77.209 },
      }),
    ],
    shelters: [
      makeShelter({
        shelterId: 'SH-1',
        requiredBlankets: 30,
        location: { lat: 28.615, lng: 77.21 },
      }),
    ],
  });

  assert.equal(result.recommendations.length, 1);
  assert.equal(result.recommendations[0].donationId, 'DON-NEAR');
  assert.equal(typeof result.recommendations[0].distanceKm, 'number');
  assert.ok(result.recommendations[0].distanceKm < 1);
});

test('Falls back deterministically to donationId order when coordinates are absent', () => {
  const result = allocateDonations({
    donations: [
      makeDonation({ donationId: 'DON-B', availableQuantity: 50, totalQuantity: 50, location: 'East' }),
      makeDonation({ donationId: 'DON-A', availableQuantity: 50, totalQuantity: 50, location: 'West' }),
    ],
    shelters: [makeShelter({ requiredBlankets: 20, location: 'Central' })],
  });

  assert.equal(result.recommendations[0].donationId, 'DON-A');
  assert.equal('distanceKm' in result.recommendations[0], false);
});

// --- Validation tests ---

test('Rejects invalid or missing data with structured ValidationError', () => {
  assert.throws(
    () =>
      allocateDonations({
        donations: [{ donationId: '', itemType: 'scarf', availableQuantity: -5 }],
        shelters: [{ shelterId: 'SH-1', priority: 'urgent', requiredBlankets: 'ten' }],
      }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.equal(error.code, 'VALIDATION_ERROR');
      assert.ok(error.details.length >= 6);
      return true;
    }
  );
});

test('Rejects duplicate IDs and availableQuantity > totalQuantity', () => {
  assert.throws(
    () =>
      allocateDonations({
        donations: [
          makeDonation({ donationId: 'DON-1', availableQuantity: 120, totalQuantity: 100 }),
          makeDonation({ donationId: 'DON-1', availableQuantity: 10, totalQuantity: 10 }),
        ],
        shelters: [makeShelter()],
      }),
    (error) => error instanceof ValidationError && error.details.length >= 2
  );
});

// --- AWS Lambda handler integration wrapper tests ---

test('Lambda handler returns 200 on GET with canonical JSON body', async () => {
  const handler = createRecommendationHandler({
    loadData: async () => sampleData,
  });

  const response = await handler({ httpMethod: 'GET' });
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers['Content-Type'], 'application/json');

  const body = JSON.parse(response.body);
  assert.equal(body.success, true);
  assert.equal(body.isReservation, false);
  assert.ok(Array.isArray(body.recommendations));
  assert.ok(Array.isArray(body.unmetDemand));
  assert.ok(Array.isArray(body.reviewFlags));
});

test('Lambda handler returns 400 on validation errors, 405 on non-GET, and 500 on loader failure', async () => {
  const badDataHandler = createRecommendationHandler({
    loadData: async () => ({ donations: 'not-an-array', shelters: [] }),
  });
  const badRes = await badDataHandler({ httpMethod: 'GET' });
  assert.equal(badRes.statusCode, 400);
  assert.equal(JSON.parse(badRes.body).error.code, 'VALIDATION_ERROR');

  const methodRes = await badDataHandler({ httpMethod: 'POST' });
  assert.equal(methodRes.statusCode, 405);
  assert.equal(JSON.parse(methodRes.body).error.code, 'METHOD_NOT_ALLOWED');

  const failingHandler = createRecommendationHandler({
    loadData: async () => {
      throw new Error('DynamoDB unreachable');
    },
  });
  const failRes = await failingHandler({ requestContext: { http: { method: 'GET' } } });
  assert.equal(failRes.statusCode, 500);
  assert.equal(JSON.parse(failRes.body).error.code, 'INTERNAL_ERROR');
});
