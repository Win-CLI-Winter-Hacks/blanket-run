'use strict';

const { allocateDonations } = require('../algorithms/allocateDonations');
const { ValidationError } = require('../utils/validation');

const DEFAULT_HEADERS = Object.freeze({
  'Content-Type': 'application/json',
});

/**
 * Runs the allocation engine and wraps the result in the canonical API response payload.
 * Recommendations are non-binding; volunteers must confirm via the backend atomic claim API.
 *
 * @param {{ donations: Array<object>, shelters: Array<object>, deliveries?: Array<object> }} input
 * @param {{ reservedStatuses?: Array<string> }} [options]
 * @returns {{
 *   success: true,
 *   isReservation: false,
 *   recommendations: Array<object>,
 *   unmetDemand: Array<object>,
 *   reviewFlags: Array<object>,
 *   summary: object
 * }}
 */
function generateRecommendations(input, options = {}) {
  const result = allocateDonations(input, options);

  return {
    success: true,
    isReservation: false,
    recommendations: result.recommendations,
    unmetDemand: result.unmetDemand,
    reviewFlags: result.reviewFlags,
    summary: result.summary,
  };
}

function buildHttpResponse(statusCode, body, headers = {}) {
  return {
    statusCode,
    headers: {
      ...DEFAULT_HEADERS,
      ...headers,
    },
    body: JSON.stringify(body),
  };
}

/**
 * Formats a structured API error payload from a thrown error.
 *
 * @param {unknown} error
 * @returns {{ statusCode: number, payload: object }}
 */
function formatErrorResponse(error) {
  if (error instanceof ValidationError) {
    return {
      statusCode: 400,
      payload: {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
    };
  }

  return {
    statusCode: 500,
    payload: {
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to generate allocation recommendations.',
      },
    },
  };
}

/**
 * Creates an AWS Lambda-compatible handler for `GET /allocations/recommendations`.
 * Member 2 injects `loadData`, which reads live donations, shelters, and optional
 * deliveries from DynamoDB/repositories without coupling this module to AWS SDKs.
 *
 * @param {{
 *   loadData: () => Promise<{ donations: Array<object>, shelters: Array<object>, deliveries?: Array<object> }>,
 *   reservedStatuses?: Array<string>,
 *   headers?: Record<string, string>
 * }} config
 * @returns {(event?: object) => Promise<{ statusCode: number, headers: Record<string, string>, body: string }>}
 */
function createRecommendationHandler(config) {
  if (!config || typeof config.loadData !== 'function') {
    throw new TypeError('createRecommendationHandler requires a loadData function.');
  }

  const { loadData, reservedStatuses, headers = {} } = config;

  return async function getRecommendationsHandler(event = {}) {
    const httpMethod =
      event.httpMethod || event.requestContext?.http?.method || 'GET';

    if (String(httpMethod).toUpperCase() !== 'GET') {
      return buildHttpResponse(
        405,
        {
          success: false,
          error: {
            code: 'METHOD_NOT_ALLOWED',
            message: `Method ${httpMethod} is not allowed. Use GET.`,
          },
        },
        headers
      );
    }

    try {
      const data = await loadData();
      const response = generateRecommendations(data, { reservedStatuses });
      return buildHttpResponse(200, response, headers);
    } catch (error) {
      const { statusCode, payload } = formatErrorResponse(error);
      return buildHttpResponse(statusCode, payload, headers);
    }
  };
}

module.exports = {
  generateRecommendations,
  formatErrorResponse,
  createRecommendationHandler,
};
