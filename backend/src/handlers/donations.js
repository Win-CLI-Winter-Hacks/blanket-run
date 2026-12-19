const donations = require('../services/donationService');
const { body, handler } = require('./http');

exports.create = handler((event) => donations.create(body(event)), 201);
exports.list = handler((event) => donations.list(event.queryStringParameters?.itemType));
