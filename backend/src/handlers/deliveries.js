const deliveries = require('../services/deliveryService');
const { handler, body, json } = require('./http');

exports.list = handler(() => deliveries.list());
exports.claim = handler(async (event) => {
  const { delivery, replay } = await deliveries.claim(body(event), event.headers?.['idempotency-key']);
  return json(replay ? 200 : 201, delivery);
});
exports.update = handler((event) => deliveries.update(body(event)));
