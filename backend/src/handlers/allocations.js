const { createRecommendationHandler } = require('@blanket-run/allocation-engine');
const donations = require('../repositories/donationRepository');
const shelters = require('../repositories/shelterRepository');
const { protectedHandler } = require('./auth');

const recommend = createRecommendationHandler({
  loadData: async () => {
    const [stock, demand] = await Promise.all([donations.list(), shelters.list()]);
    return { donations: stock, shelters: demand };
  },
});

exports.list = protectedHandler(recommend);
