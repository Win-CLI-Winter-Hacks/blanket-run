'use strict';

const { ITEM_TYPES, validateAllocationInput } = require('../utils/validation');
const { extractCoordinates, haversineDistanceKm } = require('../utils/distance');

const PRIORITY_RANK = Object.freeze({
  high: 0,
  medium: 1,
  low: 2,
});

// Active delivery statuses that represent an already-reserved quantity against shelter need.
// Confirmed/finalized statuses ("completed", "delivered") belong in fulfilledBlankets/fulfilledJackets;
// "cancelled" releases stock and must never be subtracted from demand.
const DEFAULT_RESERVED_STATUSES = Object.freeze(['claimed', 'reserved', 'in_transit']);

const ITEM_FIELD_MAP = Object.freeze({
  blanket: {
    required: 'requiredBlankets',
    fulfilled: 'fulfilledBlankets',
    reserved: 'reservedBlankets',
  },
  jacket: {
    required: 'requiredJackets',
    fulfilled: 'fulfilledJackets',
    reserved: 'reservedJackets',
  },
});

/**
 * Calculates raw and clamped outstanding demand for one shelter item type.
 * Formula: required - fulfilled - already reserved/allocated.
 *
 * @param {object} shelter
 * @param {'blanket'|'jacket'} itemType
 * @param {number} reservedQuantity
 * @returns {{ requiredQuantity: number, fulfilledQuantity: number, reservedQuantity: number, rawOutstanding: number, outstandingDemand: number }}
 */
function calculateOutstandingDemand(shelter, itemType, reservedQuantity = 0) {
  const fields = ITEM_FIELD_MAP[itemType];
  const requiredQuantity = shelter[fields.required];
  const fulfilledQuantity = shelter[fields.fulfilled];
  const rawOutstanding = requiredQuantity - fulfilledQuantity - reservedQuantity;

  return {
    requiredQuantity,
    fulfilledQuantity,
    reservedQuantity,
    rawOutstanding,
    outstandingDemand: Math.max(0, rawOutstanding),
  };
}

/**
 * Indexes active reserved delivery quantities by `${shelterId}::${itemType}`.
 *
 * @param {Array<object>} deliveries
 * @param {Set<string>} reservedStatusSet
 * @returns {Map<string, number>}
 */
function buildReservedByShelterItem(deliveries, reservedStatusSet) {
  const totals = new Map();

  for (const delivery of deliveries) {
    if (!reservedStatusSet.has(delivery.status)) {
      continue;
    }
    const key = `${delivery.shelterId}::${delivery.itemType}`;
    totals.set(key, (totals.get(key) || 0) + delivery.quantity);
  }

  return totals;
}

/**
 * Returns matching donations with remaining stock, ordered by distance when every
 * candidate and the shelter have usable coordinates, otherwise by donationId ascending.
 *
 * @param {object} shelter
 * @param {Array<object>} matchingDonations
 * @param {Map<string, number>} remainingStock
 * @returns {Array<{ donation: object, distanceKm: number | null }>}
 */
function orderCandidateDonations(shelter, matchingDonations, remainingStock) {
  const inStock = matchingDonations.filter(
    (donation) => (remainingStock.get(donation.donationId) || 0) > 0
  );

  const shelterCoords = extractCoordinates(shelter.location);
  const canRankByDistance =
    shelterCoords !== null &&
    inStock.length > 0 &&
    inStock.every((donation) => extractCoordinates(donation.location) !== null);

  const candidates = inStock.map((donation) => ({
    donation,
    distanceKm: canRankByDistance
      ? haversineDistanceKm(shelterCoords, extractCoordinates(donation.location))
      : null,
  }));

  candidates.sort((a, b) => {
    if (canRankByDistance && a.distanceKm !== b.distanceKm) {
      return a.distanceKm - b.distanceKm;
    }
    return a.donation.donationId.localeCompare(b.donation.donationId);
  });

  return candidates;
}

/**
 * Deterministic priority-based allocation heuristic (MVP).
 * Generates non-binding recommendations without mutating caller inputs.
 *
 * @param {{ donations: Array<object>, shelters: Array<object>, deliveries?: Array<object> }} input
 * @param {{ reservedStatuses?: Array<string> }} [options]
 * @returns {{
 *   recommendations: Array<object>,
 *   unmetDemand: Array<object>,
 *   reviewFlags: Array<object>,
 *   summary: object
 * }}
 */
function allocateDonations(input, options = {}) {
  const { donations, shelters, deliveries } = validateAllocationInput(input);

  const reservedStatuses = Array.isArray(options.reservedStatuses)
    ? options.reservedStatuses.map((s) => String(s).trim().toLowerCase())
    : DEFAULT_RESERVED_STATUSES;
  const reservedStatusSet = new Set(reservedStatuses);
  const reservedFromDeliveries = buildReservedByShelterItem(deliveries, reservedStatusSet);

  // Copy available stock into an in-memory map so caller objects are never mutated.
  const remainingStock = new Map();
  const donationsByType = {
    blanket: [],
    jacket: [],
  };

  for (const donation of donations) {
    if (donation.availableQuantity > 0) {
      remainingStock.set(donation.donationId, donation.availableQuantity);
      donationsByType[donation.itemType].push(donation);
    }
  }

  // Compute outstanding demand and detect requirement reductions below fulfilled/reserved totals.
  const reviewFlags = [];
  const enrichedShelters = shelters.map((shelter) => {
    const demands = {};
    let totalOutstanding = 0;

    for (const itemType of ITEM_TYPES) {
      const fields = ITEM_FIELD_MAP[itemType];
      const explicitReserved = shelter[fields.reserved];
      const reservedQuantity =
        explicitReserved !== undefined
          ? explicitReserved
          : reservedFromDeliveries.get(`${shelter.shelterId}::${itemType}`) || 0;

      const demand = calculateOutstandingDemand(shelter, itemType, reservedQuantity);
      demands[itemType] = demand;
      totalOutstanding += demand.outstandingDemand;

      if (demand.rawOutstanding < 0) {
        const excessQuantity = Math.abs(demand.rawOutstanding);
        const reason =
          demand.fulfilledQuantity > demand.requiredQuantity
            ? 'FULFILLED_EXCEEDS_REQUIREMENT'
            : 'RESERVATIONS_EXCEED_REQUIREMENT';

        reviewFlags.push({
          shelterId: shelter.shelterId,
          shelterName: shelter.shelterName,
          itemType,
          requiredQuantity: demand.requiredQuantity,
          fulfilledQuantity: demand.fulfilledQuantity,
          reservedQuantity: demand.reservedQuantity,
          excessQuantity,
          reason,
          message:
            reason === 'FULFILLED_EXCEEDS_REQUIREMENT'
              ? `Fulfilled ${itemType} quantity (${demand.fulfilledQuantity}) exceeds updated requirement (${demand.requiredQuantity}) by ${excessQuantity}.`
              : `Existing ${itemType} reservations and fulfilment (${demand.fulfilledQuantity + demand.reservedQuantity}) exceed updated requirement (${demand.requiredQuantity}) by ${excessQuantity}; manual review required.`,
        });
      }
    }

    return {
      shelter,
      demands,
      totalOutstanding,
    };
  });

  // Sort by priority (high -> medium -> low), then largest total outstanding demand,
  // then shelterId ascending for strict determinism.
  enrichedShelters.sort((a, b) => {
    const rankDiff = PRIORITY_RANK[a.shelter.priority] - PRIORITY_RANK[b.shelter.priority];
    if (rankDiff !== 0) {
      return rankDiff;
    }
    if (b.totalOutstanding !== a.totalOutstanding) {
      return b.totalOutstanding - a.totalOutstanding;
    }
    return a.shelter.shelterId.localeCompare(b.shelter.shelterId);
  });

  const recommendations = [];
  const unmetDemand = [];
  let totalRecommendedQuantity = 0;
  let totalUnmetQuantity = 0;

  for (const entry of enrichedShelters) {
    const { shelter, demands } = entry;

    for (const itemType of ITEM_TYPES) {
      const demand = demands[itemType];
      let needed = demand.outstandingDemand;
      let allocatedForItem = 0;

      if (needed === 0) {
        continue;
      }

      const candidates = orderCandidateDonations(
        shelter,
        donationsByType[itemType],
        remainingStock
      );

      for (const { donation, distanceKm } of candidates) {
        if (needed === 0) {
          break;
        }

        const available = remainingStock.get(donation.donationId) || 0;
        const quantity = Math.min(needed, available);

        if (quantity > 0) {
          remainingStock.set(donation.donationId, available - quantity);
          needed -= quantity;
          allocatedForItem += quantity;
          totalRecommendedQuantity += quantity;

          const recommendation = {
            shelterId: shelter.shelterId,
            shelterName: shelter.shelterName,
            donationId: donation.donationId,
            centreId: donation.centreId,
            centreName: donation.centreName,
            itemType,
            quantity,
            priority: shelter.priority,
            remainingRequirement: needed,
            isReservation: false,
          };

          if (distanceKm !== null) {
            recommendation.distanceKm = distanceKm;
          }

          recommendations.push(recommendation);
        }
      }

      if (needed > 0) {
        totalUnmetQuantity += needed;
        unmetDemand.push({
          shelterId: shelter.shelterId,
          shelterName: shelter.shelterName,
          itemType,
          priority: shelter.priority,
          requiredQuantity: demand.requiredQuantity,
          fulfilledQuantity: demand.fulfilledQuantity,
          reservedQuantity: demand.reservedQuantity,
          recommendedQuantity: allocatedForItem,
          remainingRequirement: needed,
        });
      }
    }
  }

  return {
    recommendations,
    unmetDemand,
    reviewFlags,
    summary: {
      recommendationCount: recommendations.length,
      totalRecommendedQuantity,
      unmetShelterItemCount: unmetDemand.length,
      totalUnmetQuantity,
      reviewFlagCount: reviewFlags.length,
    },
  };
}

module.exports = {
  PRIORITY_RANK,
  DEFAULT_RESERVED_STATUSES,
  calculateOutstandingDemand,
  allocateDonations,
};
