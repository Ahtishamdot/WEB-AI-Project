import { AppError } from './errors.js';

export const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Validates a calendar date string YYYY-MM-DD strictly (rejects e.g. 2027-02-30).
 */
export function parsePktDate(input) {
  if (typeof input !== 'string') {
    throw new AppError('Date must be a YYYY-MM-DD string.', 400, 'INVALID_DATE');
  }
  const trimmed = input.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    throw new AppError('Date must use YYYY-MM-DD format.', 400, 'INVALID_DATE');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    throw new AppError(`Invalid calendar date: ${trimmed}.`, 400, 'INVALID_DATE');
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

/**
 * Parses a Pakistan Time (UTC+05:00) datetime at strictly 1-minute precision.
 * Accepts:
 *  - "YYYY-MM-DDTHH:mm" or "YYYY-MM-DD HH:mm" (interpreted as PKT)
 *  - "YYYY-MM-DDTHH:mm:00+05:00" or ISO string with 00 seconds/ms
 *  - Date instance with 00 seconds/ms
 */
export function parsePktDateTime(input, fieldLabel = 'Date and time') {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new AppError(`${fieldLabel} is invalid.`, 400, 'INVALID_DATETIME');
    }
    if (input.getUTCSeconds() !== 0 || input.getUTCMilliseconds() !== 0) {
      throw new AppError(`${fieldLabel} must use one-minute precision (seconds must be 00).`, 400, 'INVALID_PRECISION');
    }
    return new Date(input.getTime());
  }

  if (typeof input !== 'string' || !input.trim()) {
    throw new AppError(`${fieldLabel} is required.`, 400, 'INVALID_DATETIME');
  }

  const trimmed = input.trim();

  // Local PKT format without explicit offset: YYYY-MM-DDTHH:mm or YYYY-MM-DD HH:mm (optional :00)
  const localMatch = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (localMatch) {
    const year = Number(localMatch[1]);
    const month = Number(localMatch[2]);
    const day = Number(localMatch[3]);
    const hour = Number(localMatch[4]);
    const minute = Number(localMatch[5]);
    const second = localMatch[6] !== undefined ? Number(localMatch[6]) : 0;

    if (second !== 0) {
      throw new AppError(`${fieldLabel} must use one-minute precision in Pakistan time.`, 400, 'INVALID_PRECISION');
    }
    if (hour > 23 || minute > 59) {
      throw new AppError(`${fieldLabel} has an invalid time.`, 400, 'INVALID_DATETIME');
    }

    const utcCheck = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
    if (
      utcCheck.getUTCFullYear() !== year ||
      utcCheck.getUTCMonth() + 1 !== month ||
      utcCheck.getUTCDate() !== day ||
      utcCheck.getUTCHours() !== hour ||
      utcCheck.getUTCMinutes() !== minute
    ) {
      throw new AppError(`${fieldLabel} has an invalid calendar date or time.`, 400, 'INVALID_DATETIME');
    }

    return new Date(utcCheck.getTime() - PKT_OFFSET_MS);
  }

  // ISO string with explicit timezone (e.g., +05:00 or Z)
  const tzMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/.exec(trimmed);
  if (tzMatch) {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError(`${fieldLabel} is invalid.`, 400, 'INVALID_DATETIME');
    }
    if (parsed.getUTCSeconds() !== 0 || parsed.getUTCMilliseconds() !== 0) {
      throw new AppError(`${fieldLabel} must use one-minute precision.`, 400, 'INVALID_PRECISION');
    }
    return parsed;
  }

  throw new AppError(`${fieldLabel} must be in YYYY-MM-DD HH:mm format (Pakistan time).`, 400, 'INVALID_DATETIME');
}

/**
 * Returns the UTC epoch ms for 00:00 PKT on the given YYYY-MM-DD date.
 */
export function getPktMidnightMs(ymd) {
  const valid = parsePktDate(ymd);
  const [y, m, d] = valid.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 0, 0, 0, 0) - PKT_OFFSET_MS;
}

/**
 * Returns the 3 consecutive calendar dates [day1, day2, day3] in YYYY-MM-DD.
 */
export function getThreeFestivalDates(firstDate) {
  const valid = parsePktDate(firstDate);
  const [y, m, d] = valid.split('-').map(Number);
  return [0, 1, 2].map((offset) => {
    const dt = new Date(Date.UTC(y, m - 1, d + offset));
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
  });
}

/**
 * Formats a UTC Date into Pakistan Time strings at 1-minute precision.
 */
export function formatPktDateTime(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const shifted = new Date(date.getTime() + PKT_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = pad2(shifted.getUTCMonth() + 1);
  const d = pad2(shifted.getUTCDate());
  const hh = pad2(shifted.getUTCHours());
  const mm = pad2(shifted.getUTCMinutes());
  return {
    date: `${y}-${m}-${d}`,
    time: `${hh}:${mm}`,
    inputValue: `${y}-${m}-${d}T${hh}:${mm}`,
    pktIso: `${y}-${m}-${d}T${hh}:${mm}:00+05:00`,
    display: `${y}-${m}-${d} ${hh}:${mm} PKT`,
  };
}
