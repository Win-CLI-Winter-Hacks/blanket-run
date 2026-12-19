const { randomUUID } = require('node:crypto');
const donations = require('../repositories/donationRepository');
const { text, quantity, choice } = require('../handlers/http');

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

module.exports = { create, list };
