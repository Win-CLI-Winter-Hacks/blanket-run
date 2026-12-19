const { createRecommendationHandler } = require('../../../allocation-engine/src');
const donations = require('../repositories/donationRepository');
const shelters = require('../repositories/shelterRepository');

exports.list = createRecommendationHandler({
  loadData: async () => {
    const [stock, demand] = await Promise.all([donations.list(), shelters.list()]);
    return { donations: stock, shelters: demand };
  },
});
