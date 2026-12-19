class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function invalid(message) {
  return new ApiError(400, 'INVALID_INPUT', message);
}

function body(event) {
  let data;
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    data = JSON.parse(raw);
  } catch {
    throw invalid('Send a valid JSON object.');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw invalid('Send a JSON object.');
  }
  return data;
}

function text(value, field, max = 200) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw invalid(`${field} must be a string of 1 to ${max} characters.`);
  }
  return value.trim();
}

function quantity(value, field, min = 0) {
  if (!Number.isSafeInteger(value) || value < min || value > 1000000) {
    throw invalid(`${field} must be an integer between ${min} and 1000000.`);
  }
  return value;
}

function choice(value, field, options) {
  if (!options.includes(value)) {
    throw invalid(`${field} must be one of: ${options.join(', ')}.`);
  }
  return value;
}

function json(statusCode, data) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
  };
}

function handler(run, status = 200) {
  return async (event, context) => {
    try {
      const result = await run(event);
      return result?.statusCode ? result : json(status, result);
    } catch (err) {
      if (err instanceof ApiError) {
        return json(err.status, { error: { code: err.code, message: err.message } });
      }
      console.error('Request failed', { requestId: context?.awsRequestId, name: err.name });
      return json(500, { error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed.' } });
    }
  };
}

module.exports = { ApiError, invalid, body, text, quantity, choice, handler, json };
