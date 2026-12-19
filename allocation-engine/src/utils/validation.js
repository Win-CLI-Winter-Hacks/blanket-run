'use strict';

const ITEM_TYPES = Object.freeze(['blanket', 'jacket']);
const PRIORITIES = Object.freeze(['high', 'medium', 'low']);

class ValidationError extends Error {
  /**
   * @param {string} message
   * @param {Array<{ field: string, message: string }>} details
   */
  constructor(message, details = []) {
    super(message);
    this.name = 'ValidationError';
    this.code = 'VALIDATION_ERROR';
    this.details = details;
  }
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeInteger(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value) {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

/**
 * Validates and normalizes donation records without inventing missing values.
 *
 * @param {unknown} donations
 * @returns {{ normalized: Array<object>, errors: Array<{ field: string, message: string }> }}
 */
function validateDonations(donations) {
  const errors = [];
  const normalized = [];

  if (!Array.isArray(donations)) {
    return {
      normalized,
      errors: [{ field: 'donations', message: 'donations must be an array.' }],
    };
  }

  const seenIds = new Set();

  donations.forEach((donation, index) => {
    const prefix = `donations[${index}]`;
    if (!donation || typeof donation !== 'object' || Array.isArray(donation)) {
      errors.push({ field: prefix, message: 'Donation record must be an object.' });
      return;
    }

    const rowErrors = [];

    if (!isNonEmptyString(donation.donationId)) {
      rowErrors.push({
        field: `${prefix}.donationId`,
        message: 'donationId is required and must be a non-empty string.',
      });
    } else if (seenIds.has(donation.donationId.trim())) {
      rowErrors.push({
        field: `${prefix}.donationId`,
        message: `Duplicate donationId "${donation.donationId.trim()}".`,
      });
    } else {
      seenIds.add(donation.donationId.trim());
    }

    if (!isNonEmptyString(donation.centreId)) {
      rowErrors.push({
        field: `${prefix}.centreId`,
        message: 'centreId is required and must be a non-empty string.',
      });
    }

    if (!isNonEmptyString(donation.centreName)) {
      rowErrors.push({
        field: `${prefix}.centreName`,
        message: 'centreName is required and must be a non-empty string.',
      });
    }

    if (!ITEM_TYPES.includes(donation.itemType)) {
      rowErrors.push({
        field: `${prefix}.itemType`,
        message: `itemType must be one of: ${ITEM_TYPES.join(', ')}.`,
      });
    }

    if (!isNonNegativeInteger(donation.availableQuantity)) {
      rowErrors.push({
        field: `${prefix}.availableQuantity`,
        message: 'availableQuantity must be a non-negative integer.',
      });
    }

    if (donation.totalQuantity !== undefined) {
      if (!isNonNegativeInteger(donation.totalQuantity)) {
        rowErrors.push({
          field: `${prefix}.totalQuantity`,
          message: 'totalQuantity must be a non-negative integer when provided.',
        });
      } else if (
        isNonNegativeInteger(donation.availableQuantity) &&
        donation.availableQuantity > donation.totalQuantity
      ) {
        rowErrors.push({
          field: `${prefix}.availableQuantity`,
          message: 'availableQuantity cannot exceed totalQuantity.',
        });
      }
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    normalized.push({
      donationId: donation.donationId.trim(),
      centreId: donation.centreId.trim(),
      centreName: donation.centreName.trim(),
      itemType: donation.itemType,
      availableQuantity: donation.availableQuantity,
      totalQuantity: donation.totalQuantity,
      reservedQuantity: donation.reservedQuantity,
      location: donation.location ?? null,
    });
  });

  return { normalized, errors };
}

/**
 * Validates and normalizes shelter records without inventing missing values.
 * Accepts shelter name via `name` (Main PRD) or `shelterName` (Role PRD response field).
 *
 * @param {unknown} shelters
 * @returns {{ normalized: Array<object>, errors: Array<{ field: string, message: string }> }}
 */
function validateShelters(shelters) {
  const errors = [];
  const normalized = [];

  if (!Array.isArray(shelters)) {
    return {
      normalized,
      errors: [{ field: 'shelters', message: 'shelters must be an array.' }],
    };
  }

  const seenIds = new Set();

  shelters.forEach((shelter, index) => {
    const prefix = `shelters[${index}]`;
    if (!shelter || typeof shelter !== 'object' || Array.isArray(shelter)) {
      errors.push({ field: prefix, message: 'Shelter record must be an object.' });
      return;
    }

    const rowErrors = [];

    if (!isNonEmptyString(shelter.shelterId)) {
      rowErrors.push({
        field: `${prefix}.shelterId`,
        message: 'shelterId is required and must be a non-empty string.',
      });
    } else if (seenIds.has(shelter.shelterId.trim())) {
      rowErrors.push({
        field: `${prefix}.shelterId`,
        message: `Duplicate shelterId "${shelter.shelterId.trim()}".`,
      });
    } else {
      seenIds.add(shelter.shelterId.trim());
    }

    const resolvedName =
      shelter.name !== undefined ? shelter.name : shelter.shelterName;
    if (!isNonEmptyString(resolvedName)) {
      rowErrors.push({
        field: `${prefix}.name`,
        message: 'Shelter name (name or shelterName) is required and must be a non-empty string.',
      });
    }

    const normalizedPriority =
      typeof shelter.priority === 'string' ? shelter.priority.trim().toLowerCase() : '';
    if (!PRIORITIES.includes(normalizedPriority)) {
      rowErrors.push({
        field: `${prefix}.priority`,
        message: `priority must be one of: ${PRIORITIES.join(', ')} (case-insensitive).`,
      });
    }

    const requiredFields = [
      'requiredBlankets',
      'requiredJackets',
      'fulfilledBlankets',
      'fulfilledJackets',
    ];
    for (const field of requiredFields) {
      if (!isNonNegativeInteger(shelter[field])) {
        rowErrors.push({
          field: `${prefix}.${field}`,
          message: `${field} must be a non-negative integer.`,
        });
      }
    }

    const optionalReservedFields = ['reservedBlankets', 'reservedJackets'];
    for (const field of optionalReservedFields) {
      if (shelter[field] !== undefined && !isNonNegativeInteger(shelter[field])) {
        rowErrors.push({
          field: `${prefix}.${field}`,
          message: `${field} must be a non-negative integer when provided.`,
        });
      }
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    normalized.push({
      shelterId: shelter.shelterId.trim(),
      shelterName: resolvedName.trim(),
      location: shelter.location ?? null,
      priority: normalizedPriority,
      requiredBlankets: shelter.requiredBlankets,
      requiredJackets: shelter.requiredJackets,
      fulfilledBlankets: shelter.fulfilledBlankets,
      fulfilledJackets: shelter.fulfilledJackets,
      reservedBlankets: shelter.reservedBlankets,
      reservedJackets: shelter.reservedJackets,
    });
  });

  return { normalized, errors };
}

/**
 * Validates optional delivery records used to derive active reservations per shelter.
 *
 * @param {unknown} deliveries
 * @returns {{ normalized: Array<object>, errors: Array<{ field: string, message: string }> }}
 */
function validateDeliveries(deliveries) {
  if (deliveries === undefined) {
    return { normalized: [], errors: [] };
  }

  const errors = [];
  const normalized = [];

  if (!Array.isArray(deliveries)) {
    return {
      normalized,
      errors: [{ field: 'deliveries', message: 'deliveries must be an array when provided.' }],
    };
  }

  deliveries.forEach((delivery, index) => {
    const prefix = `deliveries[${index}]`;
    if (!delivery || typeof delivery !== 'object' || Array.isArray(delivery)) {
      errors.push({ field: prefix, message: 'Delivery record must be an object.' });
      return;
    }

    const rowErrors = [];

    if (!isNonEmptyString(delivery.deliveryId)) {
      rowErrors.push({
        field: `${prefix}.deliveryId`,
        message: 'deliveryId is required and must be a non-empty string.',
      });
    }

    if (!isNonEmptyString(delivery.donationId)) {
      rowErrors.push({
        field: `${prefix}.donationId`,
        message: 'donationId is required and must be a non-empty string.',
      });
    }

    if (!isNonEmptyString(delivery.shelterId)) {
      rowErrors.push({
        field: `${prefix}.shelterId`,
        message: 'shelterId is required and must be a non-empty string.',
      });
    }

    if (!ITEM_TYPES.includes(delivery.itemType)) {
      rowErrors.push({
        field: `${prefix}.itemType`,
        message: `itemType must be one of: ${ITEM_TYPES.join(', ')}.`,
      });
    }

    if (!isPositiveInteger(delivery.quantity)) {
      rowErrors.push({
        field: `${prefix}.quantity`,
        message: 'quantity must be a positive integer.',
      });
    }

    if (!isNonEmptyString(delivery.status)) {
      rowErrors.push({
        field: `${prefix}.status`,
        message: 'status is required and must be a non-empty string.',
      });
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    normalized.push({
      deliveryId: delivery.deliveryId.trim(),
      donationId: delivery.donationId.trim(),
      shelterId: delivery.shelterId.trim(),
      itemType: delivery.itemType,
      quantity: delivery.quantity,
      status: delivery.status.trim().toLowerCase(),
    });
  });

  return { normalized, errors };
}

/**
 * Validates the complete allocation input payload and throws ValidationError on any failure.
 *
 * @param {{ donations: unknown, shelters: unknown, deliveries?: unknown }} input
 * @returns {{ donations: Array<object>, shelters: Array<object>, deliveries: Array<object> }}
 */
function validateAllocationInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('Allocation input must be an object.', [
      { field: 'input', message: 'Expected an object with donations and shelters arrays.' },
    ]);
  }

  const donationResult = validateDonations(input.donations);
  const shelterResult = validateShelters(input.shelters);
  const deliveryResult = validateDeliveries(input.deliveries);

  const errors = [
    ...donationResult.errors,
    ...shelterResult.errors,
    ...deliveryResult.errors,
  ];

  if (errors.length > 0) {
    throw new ValidationError('Invalid allocation input data.', errors);
  }

  return {
    donations: donationResult.normalized,
    shelters: shelterResult.normalized,
    deliveries: deliveryResult.normalized,
  };
}

module.exports = {
  ITEM_TYPES,
  PRIORITIES,
  ValidationError,
  validateDonations,
  validateShelters,
  validateDeliveries,
  validateAllocationInput,
};
