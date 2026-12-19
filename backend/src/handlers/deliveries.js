const deliveries = require('../services/deliveryService');
const { body, json, ApiError } = require('./http');
const { protectedHandler } = require('./auth');

exports.list = protectedHandler(async (_event, user) => {
  const rows = await deliveries.list();
  return user.role === 'admin' ? rows : rows.filter(row => row.volunteerId === user.userId);
});
exports.claim = protectedHandler(async (event, user) => {
  const data = body(event);
  if (data.volunteerId !== undefined && data.volunteerId !== user.userId) {
    throw new ApiError(403, 'FORBIDDEN', 'A claim must use your own account.');
  }
  const { delivery, replay } = await deliveries.claim(
    { ...data, volunteerId: user.userId }, event.headers?.['idempotency-key'], user.name,
  );
  return json(replay ? 200 : 201, delivery);
}, { role: 'volunteer' });
exports.update = protectedHandler((event, user) => deliveries.update(body(event), user));
