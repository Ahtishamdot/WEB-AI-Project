import { AppError } from '../utils/errors.js';
import { formatPktDateTime, getPktMidnightMs, parsePktDateTime } from '../utils/pktTime.js';

export const CAPACITY_MIN = 1;
export const CAPACITY_MAX = 22;
export const FEE_MIN = 0;
export const FEE_MAX = 4500;
export const MAX_CONCURRENT_COMPETITIONS_PER_FEE = 2;

export const VALID_FORMATS = ['Workshop', 'Competition'];
export const VALID_STATES = ['Open', 'Closed', 'Upcoming'];
export const DEFAULT_STATE_ORDER = {
  Open: 0,
  Closed: 1,
  Upcoming: 2,
};

/**
 * Computes live registration state from status, openingTime, closingTime, and stored clock.
 * Upcoming: clock < opening
 * Open:     opening <= clock < closing
 * Closed:   clock >= closing
 */
export function computeEventState(event, clockDate) {
  if (event.status === 'draft') {
    return 'Draft';
  }
  const clockMs = new Date(clockDate).getTime();
  const openMs = new Date(event.openingTime).getTime();
  const closeMs = new Date(event.closingTime).getTime();

  if (clockMs < openMs) {
    return 'Upcoming';
  }
  if (clockMs < closeMs) {
    return 'Open';
  }
  return 'Closed';
}

export function validateEventCode(rawCode) {
  if (typeof rawCode !== 'string' || !rawCode.trim()) {
    throw new AppError('Code is required.', 400, 'INVALID_CODE');
  }
  const trimmed = rawCode.trim();
  if (!/^[A-Z0-9]+$/.test(trimmed)) {
    throw new AppError('Code must contain only uppercase English letters and digits.', 400, 'INVALID_CODE');
  }
  return trimmed;
}

export function validateIntegerRange(value, fieldLabel, min, max) {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value.trim()) : value;
  if (typeof num !== 'number' || !Number.isInteger(num) || num < min || num > max) {
    throw new AppError(`${fieldLabel} must be a whole number from ${min} to ${max}.`, 400, 'INVALID_NUMBER');
  }
  return num;
}

export function validateNonBlankText(value, fieldLabel) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${fieldLabel} must not be blank.`, 400, 'INVALID_TEXT');
  }
  return value.trim();
}

/**
 * Validates all event fields and calendar window rules against the festival's firstDate.
 */
export function validateEventPayload(payload, festivalFirstDate, { requireCode = true } = {}) {
  const validated = {};

  if (requireCode) {
    validated.code = validateEventCode(payload.code);
  }

  validated.title = validateNonBlankText(payload.title, 'Title');
  validated.description = validateNonBlankText(payload.description, 'Description');

  if (!VALID_FORMATS.includes(payload.format)) {
    throw new AppError('Format must be Workshop or Competition.', 400, 'INVALID_FORMAT');
  }
  validated.format = payload.format;

  validated.capacity = validateIntegerRange(payload.capacity, 'Capacity', CAPACITY_MIN, CAPACITY_MAX);
  validated.entryFee = validateIntegerRange(payload.entryFee, 'Entry Fee', FEE_MIN, FEE_MAX);

  const openingTime = parsePktDateTime(payload.openingTime, 'Opening Time');
  const closingTime = parsePktDateTime(payload.closingTime, 'Closing Time');

  if (openingTime.getTime() >= closingTime.getTime()) {
    throw new AppError('Opening Time must precede Closing Time.', 400, 'INVALID_WINDOW');
  }

  const festivalStartMs = getPktMidnightMs(festivalFirstDate);
  if (closingTime.getTime() >= festivalStartMs) {
    throw new AppError(
      `Closing Time must be strictly before 00:00 PKT on the first festival date (${festivalFirstDate}).`,
      400,
      'CLOSING_AFTER_FESTIVAL_START'
    );
  }

  validated.openingTime = openingTime;
  validated.closingTime = closingTime;
  return validated;
}

/**
 * Assigned P08 Publication Constraint:
 * Among published competitions with the same entry fee, at most 2 registration windows
 * may be open at any one instant across the full calendar.
 * Windows that meet exactly at a closing time [a, t) and [t, b) do NOT overlap.
 */
export function assertCompetitionWindowConstraint(candidate, existingPublishedEvents) {
  if (candidate.format !== 'Competition') {
    return;
  }

  const candidateId = candidate._id ? String(candidate._id) : null;
  const peers = existingPublishedEvents.filter(
    (ev) =>
      ev.status === 'published' &&
      ev.format === 'Competition' &&
      ev.entryFee === candidate.entryFee &&
      (!candidateId || String(ev._id) !== candidateId)
  );

  const allWindows = [...peers, candidate];
  const points = [];

  for (const win of allWindows) {
    const startMs = new Date(win.openingTime).getTime();
    const endMs = new Date(win.closingTime).getTime();
    points.push({ time: startMs, delta: 1 });
    points.push({ time: endMs, delta: -1 });
  }

  // Sort by timestamp ascending; process -1 (closing) before +1 (opening) at identical timestamps
  points.sort((a, b) => a.time - b.time || a.delta - b.delta);

  let active = 0;
  for (const pt of points) {
    active += pt.delta;
    if (active > MAX_CONCURRENT_COMPETITIONS_PER_FEE) {
      throw new AppError(
        `Publication rule violated: among published competitions with entry fee PKR ${candidate.entryFee}, at most ${MAX_CONCURRENT_COMPETITIONS_PER_FEE} registration windows may be open at any one instant.`,
        409,
        'COMPETITION_CONCURRENCY_LIMIT'
      );
    }
  }
}

export function compareCodesDesc(a, b) {
  if (a.code > b.code) return -1;
  if (a.code < b.code) return 1;
  return 0;
}

/**
 * Sorts public catalog events according to P08 rules:
 * - Default: Open -> Closed -> Upcoming, within state by earliest closingTime, tie-break code desc text
 * - Explicit fee or closingTime sort replaces state grouping, tie-break code desc text
 */
export function compareCatalogEvents(a, b, sortKey = 'default', clockDate) {
  const aClose = new Date(a.closingTime).getTime();
  const bClose = new Date(b.closingTime).getTime();

  switch (sortKey) {
    case 'fee_asc':
      return a.entryFee - b.entryFee || compareCodesDesc(a, b);
    case 'fee_desc':
      return b.entryFee - a.entryFee || compareCodesDesc(a, b);
    case 'closing_asc':
      return aClose - bClose || compareCodesDesc(a, b);
    case 'closing_desc':
      return bClose - aClose || compareCodesDesc(a, b);
    case 'default':
    default: {
      const aState = computeEventState(a, clockDate);
      const bState = computeEventState(b, clockDate);
      const rankDiff = DEFAULT_STATE_ORDER[aState] - DEFAULT_STATE_ORDER[bState];
      if (rankDiff !== 0) return rankDiff;
      if (aClose !== bClose) return aClose - bClose;
      return compareCodesDesc(a, b);
    }
  }
}

export function serializeEvent(event, clockDate, { includeOrganizerEmail = false } = {}) {
  const openFmt = formatPktDateTime(event.openingTime);
  const closeFmt = formatPktDateTime(event.closingTime);
  const state = computeEventState(event, clockDate);

  const organizerObj =
    event.organizer && typeof event.organizer === 'object' && event.organizer.name
      ? {
          id: String(event.organizer._id),
          name: event.organizer.name,
          ...(includeOrganizerEmail ? { email: event.organizer.email } : {}),
        }
      : { id: String(event.organizer) };

  return {
    id: String(event._id),
    code: event.code,
    title: event.title,
    description: event.description,
    format: event.format,
    capacity: event.capacity,
    entryFee: event.entryFee,
    openingTime: openFmt.pktIso,
    openingInput: openFmt.inputValue,
    openingDisplay: openFmt.display,
    closingTime: closeFmt.pktIso,
    closingInput: closeFmt.inputValue,
    closingDisplay: closeFmt.display,
    status: event.status,
    state,
    organizer: organizerObj,
    organizerName: organizerObj.name || '',
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}
