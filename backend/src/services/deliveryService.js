const { tables } = require('../config/aws');
const donations = require('../repositories/donationRepository');
const shelters = require('../repositories/shelterRepository');
const deliveries = require('../repositories/deliveryRepository');
const { ApiError, text, quantity, choice, invalid } = require('../handlers/http');

function conflict(code, message) {
  return new ApiError(409, code, message);
}

function missing(record) {
  return new ApiError(404, 'NOT_FOUND', `${record} was not found.`);
}

function shelterFields(itemType) {
  const item = itemType === 'blanket' ? 'Blankets' : 'Jackets';
  return { '#need': 'required' + item, '#done': 'fulfilled' + item, '#held': 'reserved' + item };
}

function replay(existing, claim) {
  const fields = ['donationId', 'shelterId', 'volunteerId', 'quantity'];
  if (fields.some((field) => existing[field] !== claim[field])) {
    throw conflict('DUPLICATE_DELIVERY', 'This delivery ID belongs to a different claim.');
  }
  return { delivery: existing, replay: true };
}

async function claim(data, key, volunteerName) {
  const deliveryId = text(data.deliveryId ?? key, 'deliveryId or Idempotency-Key', 128);
  if (key !== undefined && text(key, 'Idempotency-Key', 128) !== deliveryId) {
    throw invalid('deliveryId and Idempotency-Key must match when both are supplied.');
  }
  const donationId = text(data.donationId, 'donationId', 128);
  const shelterId = text(data.shelterId, 'shelterId', 128);
  const volunteerId = text(data.volunteerId, 'volunteerId', 128);
  const q = quantity(data.quantity, 'quantity', 1);
  const input = { deliveryId, donationId, shelterId, volunteerId, quantity: q };
  const existing = await deliveries.get(deliveryId);
  if (existing) return replay(existing, input);

  const [donation, shelter] = await Promise.all([donations.get(donationId), shelters.get(shelterId)]);
  if (!donation) throw missing('Donation');
  if (!shelter) throw missing('Shelter');

  const fields = shelterFields(donation.itemType);
  const done = shelter[fields['#done']];
  const need = shelter[fields['#need']];
  const now = new Date().toISOString();
  const delivery = { ...input, itemType: donation.itemType, status: 'claimed', createdAt: now, updatedAt: now };

  // Keep stock, shelter capacity, and the pickup in one write.
  const saved = await deliveries.write([
    { Update: {
      TableName: tables.donations,
      Key: { donationId },
      UpdateExpression: 'SET availableQuantity = availableQuantity - :q, reservedQuantity = reservedQuantity + :q',
      ConditionExpression: 'availableQuantity >= :q AND itemType = :item',
      ExpressionAttributeValues: { ':q': q, ':item': donation.itemType },
    } },
    { Update: {
      TableName: tables.shelters,
      Key: { shelterId },
      UpdateExpression: 'SET #held = if_not_exists(#held, :zero) + :q',
      ConditionExpression: '#need = :need AND #need >= :minNeed AND #done = :done AND (attribute_not_exists(#held) OR #held <= :limit)',
      ExpressionAttributeNames: fields,
      ExpressionAttributeValues: {
        ':q': q, ':zero': 0, ':need': need, ':done': done, ':minNeed': done + q, ':limit': need - done - q,
      },
    } },
    { Update: {
      TableName: tables.volunteers,
      Key: { volunteerId },
      UpdateExpression: 'SET #name = if_not_exists(#name, :name)',
      ExpressionAttributeNames: { '#name': 'name' },
      ExpressionAttributeValues: { ':name': volunteerName },
    } },
    { Put: {
      TableName: tables.deliveries,
      Item: delivery,
      ConditionExpression: 'attribute_not_exists(deliveryId)',
    } },
  ]);
  if (saved) return { delivery, replay: false };

  const [duplicate, currentDonation, currentShelter] = await Promise.all([
    deliveries.get(deliveryId),
    donations.get(donationId),
    shelters.get(shelterId),
  ]);
  if (duplicate) return replay(duplicate, input);
  if (!currentDonation) throw missing('Donation');
  if (!currentShelter) throw missing('Shelter');
  throw conflict('CLAIM_CONFLICT', 'Stock or shelter demand changed, or the requested quantity is unavailable.');
}

async function update(data, user) {
  const deliveryId = text(data.deliveryId, 'deliveryId', 128);
  const status = choice(data.status, 'status', ['cancelled', 'delivered']);
  const delivery = await deliveries.get(deliveryId);
  if (!delivery) throw missing('Delivery');
  if (user.role !== 'admin' && delivery.volunteerId !== user.userId) throw missing('Delivery');
  if (delivery.status !== 'claimed') {
    throw conflict('INVALID_TRANSITION', 'Only claimed deliveries can change status.');
  }

  const { donationId, shelterId, quantity: q, itemType } = delivery;
  const cancelled = status === 'cancelled';
  const updatedAt = new Date().toISOString();
  const fields = shelterFields(itemType);
  const shelter = await shelters.get(shelterId);
  if (!shelter) throw missing('Shelter');

  const shelterUpdate = {
    TableName: tables.shelters,
    Key: { shelterId },
    UpdateExpression: 'SET #held = #held - :q',
    ConditionExpression: '#held >= :q',
    ExpressionAttributeNames: { '#held': fields['#held'] },
    ExpressionAttributeValues: { ':q': q },
  };
  if (!cancelled) {
    const done = shelter[fields['#done']];
    shelterUpdate.UpdateExpression += ', #done = #done + :q';
    shelterUpdate.ConditionExpression += ' AND #done = :done AND #need >= :next';
    shelterUpdate.ExpressionAttributeNames = fields;
    Object.assign(shelterUpdate.ExpressionAttributeValues, { ':done': done, ':next': done + q });
  }

  // Only the first terminal transition can move quantities.
  const saved = await deliveries.write([
    { Update: {
      TableName: tables.deliveries,
      Key: { deliveryId },
      UpdateExpression: 'SET #status = :status, updatedAt = :now',
      ConditionExpression: '#status = :claimed',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': status, ':now': updatedAt, ':claimed': 'claimed' },
    } },
    { Update: {
      TableName: tables.donations,
      Key: { donationId },
      UpdateExpression: cancelled
        ? 'SET reservedQuantity = reservedQuantity - :q, availableQuantity = availableQuantity + :q'
        : 'SET reservedQuantity = reservedQuantity - :q, deliveredQuantity = if_not_exists(deliveredQuantity, :zero) + :q',
      ConditionExpression: 'reservedQuantity >= :q',
      ExpressionAttributeValues: cancelled ? { ':q': q } : { ':q': q, ':zero': 0 },
    } },
    { Update: shelterUpdate },
  ]);
  if (!saved) {
    const current = await deliveries.get(deliveryId);
    if (current?.status !== 'claimed') {
      throw conflict('INVALID_TRANSITION', 'Only claimed deliveries can change status.');
    }
    throw conflict('STATUS_CONFLICT', 'The reservation changed. Refresh the delivery and try again.');
  }
  return { ...delivery, status, updatedAt };
}

module.exports = { claim, update, list: deliveries.list };
