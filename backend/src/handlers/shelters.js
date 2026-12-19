const { randomUUID } = require('node:crypto');
const shelters = require('../repositories/shelterRepository');
const { ApiError, body, choice, quantity, text } = require('./http');
const { protectedHandler } = require('./auth');
const { tables, update } = require('../config/aws');

function fields(data) {
  return {
    name: text(data.name, 'name'),
    location: text(data.location, 'location'),
    requiredBlankets: quantity(data.requiredBlankets, 'requiredBlankets'),
    requiredJackets: quantity(data.requiredJackets, 'requiredJackets'),
    priority: choice(data.priority, 'priority', ['High', 'Medium', 'Low']),
  };
}

exports.list = protectedHandler(() => shelters.list());

exports.create = protectedHandler(async (event) => {
  const data = body(event);
  const shelter = {
    shelterId: randomUUID(),
    ...fields(data),
    fulfilledBlankets: 0,
    fulfilledJackets: 0,
    reservedBlankets: 0,
    reservedJackets: 0,
  };
  await shelters.create(shelter);
  return shelter;
}, { role: 'admin', status: 201 });

exports.update = protectedHandler(async (event) => {
  const shelterId = text(event.pathParameters?.shelterId, 'shelterId', 128);
  const next = fields(body(event));
  const current = await shelters.get(shelterId);
  if (!current) throw new ApiError(404, 'NOT_FOUND', 'Shelter was not found.');

  const blankets = current.fulfilledBlankets + (current.reservedBlankets ?? 0);
  const jackets = current.fulfilledJackets + (current.reservedJackets ?? 0);
  if (next.requiredBlankets < blankets || next.requiredJackets < jackets) {
    throw new ApiError(409, 'SHELTER_CONFLICT', 'Requirements must cover fulfilled and reserved items.');
  }

  // A claim or delivery may change these counts while the form is saving.
  const heldBlankets = current.reservedBlankets === undefined
    ? 'attribute_not_exists(reservedBlankets)' : 'reservedBlankets = :heldB';
  const heldJackets = current.reservedJackets === undefined
    ? 'attribute_not_exists(reservedJackets)' : 'reservedJackets = :heldJ';
  const saved = await update({
    TableName: tables.shelters,
    Key: { shelterId },
    UpdateExpression: 'SET #name = :name, #location = :location, requiredBlankets = :blankets, requiredJackets = :jackets, priority = :priority',
    ConditionExpression: `requiredBlankets = :oldB AND requiredJackets = :oldJ AND fulfilledBlankets = :doneB AND fulfilledJackets = :doneJ AND ${heldBlankets} AND ${heldJackets}`,
    ExpressionAttributeNames: { '#name': 'name', '#location': 'location' },
    ExpressionAttributeValues: {
      ':name': next.name, ':location': next.location, ':priority': next.priority,
      ':blankets': next.requiredBlankets, ':jackets': next.requiredJackets,
      ':oldB': current.requiredBlankets, ':oldJ': current.requiredJackets,
      ':doneB': current.fulfilledBlankets, ':doneJ': current.fulfilledJackets,
      ...(current.reservedBlankets !== undefined && { ':heldB': current.reservedBlankets }),
      ...(current.reservedJackets !== undefined && { ':heldJ': current.reservedJackets }),
    },
  });
  if (!saved) throw new ApiError(409, 'SHELTER_CONFLICT', 'Shelter demand changed. Refresh and retry.');
  return saved;
}, { role: 'admin' });
