import { atomic, expireAt } from './registrationService.js';
import { Festival, PROFILE_ID } from '../models/Festival.js';
import { Event } from '../models/Event.js';
import { AppError } from '../utils/errors.js';
import {
  formatPktDateTime,
  getPktMidnightMs,
  getThreeFestivalDates,
  parsePktDate,
  parsePktDateTime,
} from '../utils/pktTime.js';

export function serializeFestival(festival) {
  if (!festival) {
    return {
      configured: false,
      profileId: PROFILE_ID,
      title: '',
      firstDate: '',
      dates: [],
      clock: null,
      clockInput: '',
      clockDisplay: '',
      datesLocked: false,
    };
  }
  const clockFmt = formatPktDateTime(festival.clock);
  return {
    configured: true,
    profileId: festival.profileId || PROFILE_ID,
    title: festival.title,
    firstDate: festival.firstDate,
    dates: getThreeFestivalDates(festival.firstDate),
    clock: clockFmt.pktIso,
    clockInput: clockFmt.inputValue,
    clockDisplay: clockFmt.display,
    datesLocked: Boolean(festival.datesLocked),
  };
}

export async function getFestivalDoc() {
  return Festival.findOne({ key: 'default' });
}

export async function requireFestivalDoc() {
  const festival = await getFestivalDoc();
  if (!festival) {
    throw new AppError(
      'Festival calendar and clock have not been configured by the administrator yet.',
      400,
      'FESTIVAL_NOT_CONFIGURED'
    );
  }
  return festival;
}

export async function getFestivalConfig() {
  const festival = await getFestivalDoc();
  return serializeFestival(festival);
}

export async function saveFestivalConfig({ title, firstDate, initialClock }) {
  if (typeof title !== 'string' || !title.trim()) {
    throw new AppError('Festival Title must not be blank.', 400, 'INVALID_TITLE');
  }
  const cleanTitle = title.trim();
  const cleanFirstDate = parsePktDate(firstDate);

  return atomic(async existing => {
  if (!existing) {
    if (!initialClock) {
      throw new AppError('Initial Festival Clock is required when configuring the festival.', 400, 'CLOCK_REQUIRED');
    }
    const parsedClock = parsePktDateTime(initialClock, 'Festival Clock');
    const created = await Festival.create({
      key: 'default',
      profileId: PROFILE_ID,
      title: cleanTitle,
      firstDate: cleanFirstDate,
      clock: parsedClock,
      datesLocked: false,
    });
    return serializeFestival(created);
  }

  if (cleanFirstDate !== existing.firstDate) {
    if (existing.datesLocked) {
      throw new AppError(
        'Festival dates are permanently locked after the first event publication.',
        409,
        'DATES_LOCKED'
      );
    }

    const newMidnightMs = getPktMidnightMs(cleanFirstDate);
    const events = await Event.find({}, 'code closingTime');
    for (const ev of events) {
      if (new Date(ev.closingTime).getTime() >= newMidnightMs) {
        throw new AppError(
          `Cannot set First Date to ${cleanFirstDate}: existing event ${ev.code} closes at or after 00:00 PKT on that date.`,
          409,
          'INVALIDATES_EXISTING_EVENTS'
        );
      }
    }
    existing.firstDate = cleanFirstDate;
  }

  existing.title = cleanTitle;
  await existing.save();
  return serializeFestival(existing);
  });
}

export async function advanceFestivalClock(newClockInput) {
  return atomic(async festival => {
  if (!festival) await requireFestivalDoc();
  const nextClock = parsePktDateTime(newClockInput, 'Festival Clock');

  if (nextClock.getTime() <= festival.clock.getTime()) {
    throw new AppError(
      'Festival Clock advances only when a strictly later date and time is selected.',
      400,
      'CLOCK_NOT_LATER'
    );
  }

  await expireAt(festival.clock,nextClock);
  festival.clock = nextClock;
  await festival.save();
  return serializeFestival(festival);
  });
}
