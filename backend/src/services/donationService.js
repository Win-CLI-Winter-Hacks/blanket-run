const { randomUUID } = require('node:crypto');
const donations = require('../repositories/donationRepository');
const { ApiError, text, quantity, choice } = require('../handlers/http');
const { tables, update: save } = require('../config/aws');

const itemTypes = ['blanket', 'jacket'];

async function create(data) {
  const total = quantity(data.quantity, 'quantity', 1);
  const donation = {
    donationId: randomUUID(),
    centreId: text(data.centreId, 'centreId', 128),
    centreName: text(data.centreName, 'centreName'),
    location: text(data.location, 'location'),
    itemType: choice(data.itemType, 'itemType', itemTypes),
    totalQuantity: total,
    availableQuantity: total,
    reservedQuantity: 0,
    deliveredQuantity: 0,
    createdAt: new Date().toISOString(),
  };
  await donations.create(donation);
  return donation;
}

async function list(itemType) {
  if (itemType !== undefined) choice(itemType, 'itemType', itemTypes);
  const items = await donations.list();
  return itemType === undefined ? items : items.filter((item) => item.itemType === itemType);
}

async function update(donationId, data) {
  const total = quantity(data.quantity, 'quantity', 1);
  const centreId = text(data.centreId, 'centreId', 128);
  const centreName = text(data.centreName, 'centreName');
  const location = text(data.location, 'location');
  const current = await donations.get(donationId);
  if (!current) throw new ApiError(404, 'NOT_FOUND', 'Donation was not found.');
  const delta = total - current.totalQuantity;
  const updated = await save({
    TableName: tables.donations,
    Key: { donationId },
    UpdateExpression: 'SET centreId = :centre, centreName = :name, #location = :location, totalQuantity = :total, availableQuantity = availableQuantity + :delta',
    ConditionExpression: 'totalQuantity = :old AND availableQuantity >= :needed',
    ExpressionAttributeNames: { '#location': 'location' },
    ExpressionAttributeValues: {
      ':centre': centreId, ':name': centreName, ':location': location,
      ':total': total, ':old': current.totalQuantity, ':delta': delta, ':needed': Math.max(0, -delta),
    },
  });
  if (!updated) throw new ApiError(409, 'STOCK_CONFLICT', 'Stock changed or the total is below reserved and delivered items.');
  return updated;
}

module.exports = { create, list, update };
