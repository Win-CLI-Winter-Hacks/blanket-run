const { randomUUID } = require('node:crypto');
const shelters = require('../repositories/shelterRepository');
const { handler, body, choice, quantity, text } = require('./http');

exports.list = handler(() => shelters.list());

exports.create = handler(async (event) => {
  const data = body(event);
  const shelter = {
    shelterId: randomUUID(),
    name: text(data.name, 'name'),
    location: text(data.location, 'location'),
    requiredBlankets: quantity(data.requiredBlankets, 'requiredBlankets'),
    requiredJackets: quantity(data.requiredJackets, 'requiredJackets'),
    fulfilledBlankets: 0,
    fulfilledJackets: 0,
    reservedBlankets: 0,
    reservedJackets: 0,
    priority: choice(data.priority, 'priority', ['High', 'Medium', 'Low']),
  };
  await shelters.create(shelter);
  return shelter;
}, 201);
