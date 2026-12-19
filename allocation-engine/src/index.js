'use strict';

const {
  PRIORITY_RANK,
  DEFAULT_RESERVED_STATUSES,
  calculateOutstandingDemand,
  allocateDonations,
} = require('./algorithms/allocateDonations');
const {
  generateRecommendations,
  formatErrorResponse,
  createRecommendationHandler,
} = require('./services/allocationService');
const {
  ITEM_TYPES,
  PRIORITIES,
  ValidationError,
  validateDonations,
  validateShelters,
  validateDeliveries,
  validateAllocationInput,
} = require('./utils/validation');
const { extractCoordinates, haversineDistanceKm } = require('./utils/distance');

module.exports = {
  // Core algorithm
  allocateDonations,
  calculateOutstandingDemand,
  PRIORITY_RANK,
  DEFAULT_RESERVED_STATUSES,

  // Service & AWS Lambda integration factory
  generateRecommendations,
  formatErrorResponse,
  createRecommendationHandler,

  // Validation
  ITEM_TYPES,
  PRIORITIES,
  ValidationError,
  validateDonations,
  validateShelters,
  validateDeliveries,
  validateAllocationInput,

  // Optional distance helper
  extractCoordinates,
  haversineDistanceKm,
};
