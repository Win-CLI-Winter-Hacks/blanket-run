const { tables, get, list, put } = require('../config/aws');

module.exports = {
  get: (donationId) => get(tables.donations, { donationId }),
  list: () => list(tables.donations),
  create: (donation) => put(tables.donations, 'donationId', donation),
};
