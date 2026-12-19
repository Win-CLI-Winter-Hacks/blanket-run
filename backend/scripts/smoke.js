const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

async function smoke(request, volunteerId) {
  const tag = randomUUID();
  const donation = await request('POST', '/donations', 201, {
    centreId: 'smoke-centre',
    centreName: 'Demo Centre',
    location: 'North Campus',
    itemType: 'blanket',
    quantity: 10,
  });
  const shelter = await request('POST', '/shelters', 201, {
    name: 'Demo shelter ' + tag,
    location: 'West Campus',
    requiredBlankets: 20,
    requiredJackets: 0,
    priority: 'High',
  });
  const claim = {
    donationId: donation.donationId, shelterId: shelter.shelterId, volunteerId, quantity: 8,
  };
  const plan = await request('GET', '/allocations/recommendations', 200);
  assert.equal(plan.success, true);
  assert.equal(plan.isReservation, false);
  assert.ok(plan.recommendations.every((item) => item.isReservation === false));

  async function counts(available, reserved, delivered, held, fulfilled) {
    const stock = (await request('GET', '/donations?itemType=blanket', 200))
      .find((item) => item.donationId === donation.donationId);
    const need = (await request('GET', '/shelters', 200))
      .find((item) => item.shelterId === shelter.shelterId);
    assert.deepEqual(
      [stock.availableQuantity, stock.reservedQuantity, stock.deliveredQuantity,
        need.reservedBlankets, need.fulfilledBlankets],
      [available, reserved, delivered, held, fulfilled],
    );
  }

  const results = await Promise.all(
    [randomUUID(), randomUUID()].map((deliveryId) =>
      request('POST', '/deliveries/claim', [201, 409], { ...claim, deliveryId })),
  );
  const winner = results.find((result) => result.status === 'claimed');
  assert.equal(results.filter((result) => result.error?.code === 'CLAIM_CONFLICT').length, 1);
  assert.ok(winner);
  assert.deepEqual(await request('POST', '/deliveries/claim', 200, {
    ...claim, deliveryId: winner.deliveryId,
  }), winner);
  await request('POST', '/deliveries/claim', 409, {
    ...claim, deliveryId: winner.deliveryId, quantity: 1,
  });
  await counts(2, 8, 0, 8, 0);

  const cancel = { deliveryId: winner.deliveryId, status: 'cancelled' };
  await request('PATCH', '/deliveries/status', 200, cancel);
  await request('PATCH', '/deliveries/status', 409, cancel);
  await counts(10, 0, 0, 0, 0);

  const deliveryId = randomUUID();
  await request('POST', '/deliveries/claim', 201, { ...claim, deliveryId });
  const complete = { deliveryId, status: 'delivered' };
  await request('PATCH', '/deliveries/status', 200, complete);
  await request('PATCH', '/deliveries/status', 409, complete);
  await counts(2, 0, 8, 0, 8);

  const rows = (await request('GET', '/deliveries', 200))
    .filter((row) => row.donationId === donation.donationId);
  assert.deepEqual(rows.map((row) => row.status).sort(), ['cancelled', 'delivered']);

  const excess = { ...claim, deliveryId: randomUUID(), quantity: 11 };
  await request('POST', '/deliveries/claim', 409, excess);
  await counts(2, 0, 8, 0, 8);

  await request('POST', '/deliveries/claim', 404, {
    ...claim, deliveryId: randomUUID(), volunteerId: randomUUID(), quantity: 1,
  });
  await counts(2, 0, 8, 0, 8);

  const smallShelter = await request('POST', '/shelters', 201, {
    name: 'Small demo shelter ' + tag,
    location: 'West Campus',
    requiredBlankets: 1,
    requiredJackets: 0,
    priority: 'Medium',
  });
  const smallClaim = { ...claim, shelterId: smallShelter.shelterId, quantity: 1 };
  const attempts = await Promise.all(
    [randomUUID(), randomUUID()].map((deliveryId) =>
      request('POST', '/deliveries/claim', [201, 409], { ...smallClaim, deliveryId })),
  );
  assert.equal(attempts.filter((result) => result.status === 'claimed').length, 1);
  assert.equal(attempts.filter((result) => result.error?.code === 'CLAIM_CONFLICT').length, 1);
  await counts(1, 1, 8, 0, 8);
  console.log('Passed concurrent stock and demand claims, retries, cancellation and completion.');
}

async function main() {
  const [url, volunteerId] = process.argv.slice(2);
  if (!url || !volunteerId) throw new Error('Usage: node scripts/smoke.js <api-url> <volunteer-id>');
  const base = url.replace(/\/$/, '');
  await smoke(async (method, path, expected, body) => {
    const response = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.ok([expected].flat().includes(response.status), `${method} ${path}: ${response.status} ${JSON.stringify(data)}`);
    return data;
  }, volunteerId);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}

module.exports = smoke;
