const { TransactWriteCommand } = require('@aws-sdk/lib-dynamodb');
const { db, tables, get, list } = require('../config/aws');

async function write(items) {
  try {
    await db.send(new TransactWriteCommand({ TransactItems: items }));
    return true;
  } catch (err) {
    const conflictCodes = ['None', 'ConditionalCheckFailed', 'TransactionConflict'];
    const reasons = err.CancellationReasons ?? [];
    if (err.name === 'TransactionCanceledException' && reasons.length &&
        reasons.every(({ Code }) => conflictCodes.includes(Code))) {
      return false;
    }
    if (err.name === 'TransactionConflictException') return false;
    throw err;
  }
}

module.exports = {
  get: (deliveryId) => get(tables.deliveries, { deliveryId }),
  list: () => list(tables.deliveries),
  write,
};
