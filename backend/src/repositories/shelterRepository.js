const { tables, get, list, put } = require('../config/aws');

module.exports = {
  get: (shelterId) => get(tables.shelters, { shelterId }),
  list: () => list(tables.shelters),
  create: (shelter) => put(tables.shelters, 'shelterId', shelter),
};
