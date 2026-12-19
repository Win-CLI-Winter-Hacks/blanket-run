const donations = require('../services/donationService');
const { body, text } = require('./http');
const { protectedHandler } = require('./auth');

exports.create = protectedHandler((event) => donations.create(body(event)), { role: 'admin', status: 201 });
exports.list = protectedHandler((event) => donations.list(event.queryStringParameters?.itemType));
exports.update = protectedHandler((event) => donations.update(
  text(event.pathParameters?.donationId, 'donationId', 128), body(event),
), { role: 'admin' });
