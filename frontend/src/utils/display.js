const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

/**
 * Checks whether a value looks like a raw UUID backend identifier.
 */
export function isRawId(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)
}

/**
 * Strips embedded backend UUIDs from display labels without modifying API data.
 */
export function cleanDisplayName(value, fallback = '—') {
  if (typeof value !== 'string') return fallback
  const cleaned = value.replace(UUID_PATTERN, '').replace(/\s+/g, ' ').replace(/[-–—:]\s*$/, '').trim()
  return cleaned || fallback
}

/**
 * Returns a human-readable material label for blanket/jacket items.
 */
export function formatItemLabel(itemType) {
  if (!itemType || typeof itemType !== 'string') return 'Donation Item'
  const lower = itemType.trim().toLowerCase()
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

/**
 * Returns a privacy-safe volunteer display name without exposing raw backend/Cognito IDs.
 */
export function formatVolunteerName(delivery, currentUser) {
  if (delivery?.volunteerName && !isRawId(delivery.volunteerName)) {
    return cleanDisplayName(delivery.volunteerName, 'Assigned Volunteer')
  }
  if (
    currentUser?.userId &&
    delivery?.volunteerId === currentUser.userId &&
    (currentUser.name || currentUser.username)
  ) {
    return cleanDisplayName(currentUser.name || currentUser.username, 'Assigned Volunteer')
  }
  if (delivery?.volunteerId && !isRawId(delivery.volunteerId)) {
    return cleanDisplayName(delivery.volunteerId, 'Assigned Volunteer')
  }
  return 'Assigned Volunteer'
}
