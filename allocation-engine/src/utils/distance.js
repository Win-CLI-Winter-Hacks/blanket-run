'use strict';

const EARTH_RADIUS_KM = 6371;

/**
 * Extracts validated geographic coordinates from a location value when usable.
 * Accepts `{ lat, lng }` or `{ latitude, longitude }`.
 * Returns `null` when coordinates are absent or invalid (e.g., plain address strings).
 *
 * @param {unknown} location
 * @returns {{ lat: number, lng: number } | null}
 */
function extractCoordinates(location) {
  if (!location || typeof location !== 'object') {
    return null;
  }

  const lat =
    location.lat !== undefined ? location.lat : location.latitude;
  const lng =
    location.lng !== undefined ? location.lng : location.longitude;

  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return null;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  return { lat, lng };
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Computes great-circle distance in kilometres between two coordinate pairs.
 *
 * @param {{ lat: number, lng: number }} from
 * @param {{ lat: number, lng: number }} to
 * @returns {number} Distance in km, rounded to 2 decimal places.
 */
function haversineDistanceKm(from, to) {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

module.exports = {
  extractCoordinates,
  haversineDistanceKm,
};
