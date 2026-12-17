import { Event } from '../models/Event.js';
import { AppError } from '../utils/errors.js';
import { getPktMidnightMs, parsePktDateTime } from '../utils/pktTime.js';
import {
  assertCompetitionWindowConstraint,
  compareCatalogEvents,
  compareCodesDesc,
  computeEventState,
  serializeEvent,
  VALID_FORMATS,
  VALID_STATES,
  validateEventCode,
  validateEventPayload,
  validateNonBlankText,
} from './eventPolicy.js';
import { getFestivalDoc, requireFestivalDoc, serializeFestival } from './festivalService.js';

// Serialize publication and published-event edits so concurrent requests cannot race past P08 window checks
let mutationQueue = Promise.resolve();
function withMutationLock(fn) {
  const next = mutationQueue.then(fn, fn);
  mutationQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export async function getHomeSummary() {
  const festival = await getFestivalDoc();
  if (!festival) {
    return {
      festival: serializeFestival(null),
      totalPublished: 0,
      upcomingDeadlines: [],
    };
  }

  const publishedEvents = await Event.find({ status: 'published' }).populate('organizer', 'name');
  const clockMs = festival.clock.getTime();

  const closingAfterClock = publishedEvents
    .filter((ev) => new Date(ev.closingTime).getTime() > clockMs)
    .sort((a, b) => {
      const aClose = new Date(a.closingTime).getTime();
      const bClose = new Date(b.closingTime).getTime();
      if (aClose !== bClose) return aClose - bClose;
      return compareCodesDesc(a, b);
    })
    .slice(0, 3)
    .map((ev) => serializeEvent(ev, festival.clock));

  return {
    festival: serializeFestival(festival),
    totalPublished: publishedEvents.length,
    upcomingDeadlines: closingAfterClock,
  };
}

export async function listPublicEvents({
  search = '',
  format = 'all',
  state = 'all',
  sort = 'default',
  page = 1,
  limit = 6,
} = {}) {
  const festival = await getFestivalDoc();
  if (!festival) {
    return {
      festival: serializeFestival(null),
      totalMatching: 0,
      page: 1,
      limit: 6,
      totalPages: 1,
      events: [],
    };
  }

  const published = await Event.find({ status: 'published' }).populate('organizer', 'name');
  const cleanSearch = typeof search === 'string' ? search.trim().toLowerCase() : '';
  const validFormat = VALID_FORMATS.includes(format) ? format : 'all';
  const validState = VALID_STATES.includes(state) ? state : 'all';

  const filtered = published.filter((ev) => {
    if (cleanSearch && !ev.title.toLowerCase().includes(cleanSearch)) {
      return false;
    }
    if (validFormat !== 'all' && ev.format !== validFormat) {
      return false;
    }
    if (validState !== 'all' && computeEventState(ev, festival.clock) !== validState) {
      return false;
    }
    return true;
  });

  filtered.sort((a, b) => compareCatalogEvents(a, b, sort, festival.clock));

  const pageSize = Math.max(1, Math.min(50, Number(limit) || 6));
  const totalMatching = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalMatching / pageSize));
  const currentPage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const offset = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(offset, offset + pageSize);

  return {
    festival: serializeFestival(festival),
    totalMatching,
    page: currentPage,
    limit: pageSize,
    totalPages,
    events: pageItems.map((ev) => serializeEvent(ev, festival.clock)),
  };
}

export async function getEventByCode(rawCode, requester) {
  const code = typeof rawCode === 'string' ? rawCode.trim() : '';
  if (!code) {
    throw new AppError('Event code is required.', 400, 'INVALID_CODE');
  }

  const festival = await getFestivalDoc();
  const event = await Event.findOne({ code }).populate('organizer', 'name');
  if (!event) {
    throw new AppError(`Event ${code} was not found.`, 404, 'EVENT_NOT_FOUND');
  }

  if (event.status === 'draft') {
    const isAdmin = requester?.role === 'admin';
    const isOwner = requester && String(event.organizer?._id || event.organizer) === String(requester.id);
    if (!isAdmin && !isOwner) {
      throw new AppError(
        'Access denied: draft events are visible only to their owner and the administrator.',
        403,
        'FORBIDDEN_DRAFT'
      );
    }
  }

  const clock = festival ? festival.clock : new Date();
  return serializeEvent(event, clock);
}

export async function listOrganizerEvents(organizerId, { search = '' } = {}) {
  const festival = await getFestivalDoc();
  const clock = festival ? festival.clock : new Date();
  const owned = await Event.find({ organizer: organizerId }).populate('organizer', 'name');

  const counts = {
    draft: 0,
    upcoming: 0,
    open: 0,
    closed: 0,
    total: owned.length,
  };

  for (const ev of owned) {
    const state = computeEventState(ev, clock).toLowerCase();
    if (state in counts) {
      counts[state] += 1;
    }
  }

  const cleanSearch = typeof search === 'string' ? search.trim().toLowerCase() : '';
  const filtered = cleanSearch
    ? owned.filter(
        (ev) =>
          ev.title.toLowerCase().includes(cleanSearch) ||
          ev.code.toLowerCase().includes(cleanSearch)
      )
    : owned;

  filtered.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'draft' ? -1 : 1;
    }
    return compareCatalogEvents(a, b, 'default', clock);
  });

  return {
    festival: serializeFestival(festival),
    counts,
    events: filtered.map((ev) => serializeEvent(ev, clock)),
  };
}

export async function createEvent(organizerId, payload) {
  return withMutationLock(async () => {
    const festival = await requireFestivalDoc();
    const validated = validateEventPayload(payload, festival.firstDate, { requireCode: true });

    const existing = await Event.findOne({ code: validated.code });
    if (existing) {
      throw new AppError(`An event with code ${validated.code} already exists.`, 409, 'DUPLICATE_CODE');
    }

    const created = await Event.create({
      ...validated,
      status: 'draft',
      organizer: organizerId,
    });
    await created.populate('organizer', 'name');
    return serializeEvent(created, festival.clock);
  });
}

export async function updateEvent(rawCode, organizerId, payload) {
  return withMutationLock(async () => {
    const festival = await requireFestivalDoc();
    const code = validateEventCode(rawCode);

    const event = await Event.findOne({ code }).populate('organizer', 'name');
    if (!event) {
      throw new AppError(`Event ${code} was not found.`, 404, 'EVENT_NOT_FOUND');
    }
    if (String(event.organizer?._id || event.organizer) !== String(organizerId)) {
      throw new AppError('Only the owning organizer may edit this event.', 403, 'NOT_EVENT_OWNER');
    }

    if (payload.code !== undefined && String(payload.code).trim() !== event.code) {
      throw new AppError('Event code is immutable and cannot be changed.', 400, 'IMMUTABLE_CODE');
    }

    if (event.status === 'draft') {
      const validated = validateEventPayload(payload, festival.firstDate, { requireCode: false });
      event.title = validated.title;
      event.description = validated.description;
      event.format = validated.format;
      event.capacity = validated.capacity;
      event.entryFee = validated.entryFee;
      event.openingTime = validated.openingTime;
      event.closingTime = validated.closingTime;
      await event.save();
      return serializeEvent(event, festival.clock);
    }

    // Published event
    const hasOpened = festival.clock.getTime() >= event.openingTime.getTime();
    if (hasOpened) {
      // After a published event opens, ONLY title and description remain editable
      if (payload.format !== undefined && payload.format !== event.format) {
        throw new AppError(
          'After a published event opens, only title and description remain editable.',
          400,
          'EVENT_ALREADY_OPENED'
        );
      }
      if (payload.capacity !== undefined && Number(payload.capacity) !== event.capacity) {
        throw new AppError(
          'After a published event opens, only title and description remain editable.',
          400,
          'EVENT_ALREADY_OPENED'
        );
      }
      if (payload.entryFee !== undefined && Number(payload.entryFee) !== event.entryFee) {
        throw new AppError(
          'After a published event opens, only title and description remain editable.',
          400,
          'EVENT_ALREADY_OPENED'
        );
      }
      if (payload.openingTime !== undefined) {
        const parsedOpen = parsePktDateTime(payload.openingTime, 'Opening Time');
        if (parsedOpen.getTime() !== event.openingTime.getTime()) {
          throw new AppError(
            'After a published event opens, only title and description remain editable.',
            400,
            'EVENT_ALREADY_OPENED'
          );
        }
      }
      if (payload.closingTime !== undefined) {
        const parsedClose = parsePktDateTime(payload.closingTime, 'Closing Time');
        if (parsedClose.getTime() !== event.closingTime.getTime()) {
          throw new AppError(
            'After a published event opens, only title and description remain editable.',
            400,
            'EVENT_ALREADY_OPENED'
          );
        }
      }

      event.title = validateNonBlankText(payload.title, 'Title');
      event.description = validateNonBlankText(payload.description, 'Description');
      await event.save();
      return serializeEvent(event, festival.clock);
    }

    // Published and still before opening (Upcoming)
    const validated = validateEventPayload(payload, festival.firstDate, { requireCode: false });
    if (validated.openingTime.getTime() <= festival.clock.getTime()) {
      throw new AppError(
        'Published event Opening Time must remain strictly after the current Festival Clock.',
        400,
        'OPENING_IN_PAST'
      );
    }

    const publishedEvents = await Event.find({ status: 'published' });
    assertCompetitionWindowConstraint(
      {
        _id: event._id,
        status: 'published',
        format: validated.format,
        entryFee: validated.entryFee,
        openingTime: validated.openingTime,
        closingTime: validated.closingTime,
      },
      publishedEvents
    );

    event.title = validated.title;
    event.description = validated.description;
    event.format = validated.format;
    event.capacity = validated.capacity;
    event.entryFee = validated.entryFee;
    event.openingTime = validated.openingTime;
    event.closingTime = validated.closingTime;
    await event.save();
    return serializeEvent(event, festival.clock);
  });
}

export async function publishEvent(rawCode, organizerId) {
  return withMutationLock(async () => {
    const festival = await requireFestivalDoc();
    const code = validateEventCode(rawCode);

    const event = await Event.findOne({ code }).populate('organizer', 'name');
    if (!event) {
      throw new AppError(`Event ${code} was not found.`, 404, 'EVENT_NOT_FOUND');
    }
    if (String(event.organizer?._id || event.organizer) !== String(organizerId)) {
      throw new AppError('Only the owning organizer may publish this event.', 403, 'NOT_EVENT_OWNER');
    }
    if (event.status !== 'draft') {
      throw new AppError(`Event ${code} is already published.`, 400, 'ALREADY_PUBLISHED');
    }

    if (festival.clock.getTime() >= event.openingTime.getTime()) {
      throw new AppError(
        'Publication is permitted only before the event opening time. Reschedule the draft first.',
        400,
        'OPENING_PASSED'
      );
    }

    const festivalStartMs = getPktMidnightMs(festival.firstDate);
    if (event.openingTime.getTime() >= event.closingTime.getTime() || event.closingTime.getTime() >= festivalStartMs) {
      throw new AppError('Event registration window is invalid for the festival dates.', 400, 'INVALID_WINDOW');
    }

    const publishedEvents = await Event.find({ status: 'published' });
    assertCompetitionWindowConstraint(
      {
        _id: event._id,
        status: 'published',
        format: event.format,
        entryFee: event.entryFee,
        openingTime: event.openingTime,
        closingTime: event.closingTime,
      },
      publishedEvents
    );

    event.status = 'published';
    await event.save();

    if (!festival.datesLocked) {
      festival.datesLocked = true;
      await festival.save();
    }

    return serializeEvent(event, festival.clock);
  });
}

export async function unpublishEvent(rawCode, organizerId) {
  return withMutationLock(async () => {
    const festival = await requireFestivalDoc();
    const code = validateEventCode(rawCode);

    const event = await Event.findOne({ code }).populate('organizer', 'name');
    if (!event) {
      throw new AppError(`Event ${code} was not found.`, 404, 'EVENT_NOT_FOUND');
    }
    if (String(event.organizer?._id || event.organizer) !== String(organizerId)) {
      throw new AppError('Only the owning organizer may unpublish this event.', 403, 'NOT_EVENT_OWNER');
    }
    if (event.status !== 'published') {
      throw new AppError(`Event ${code} is not currently published.`, 400, 'NOT_PUBLISHED');
    }
    if (festival.clock.getTime() >= event.openingTime.getTime()) {
      throw new AppError(
        'Unpublication is permitted only before the event opening time.',
        400,
        'ALREADY_OPENED'
      );
    }

    event.status = 'draft';
    await event.save();
    return serializeEvent(event, festival.clock);
  });
}

export async function getFestivalEventTotals() {
  const festival = await getFestivalDoc();
  const clock = festival ? festival.clock : new Date();
  const allEvents = await Event.find({}, 'status openingTime closingTime');

  const totals = {
    draft: 0,
    upcoming: 0,
    open: 0,
    closed: 0,
    total: allEvents.length,
  };

  for (const ev of allEvents) {
    const state = computeEventState(ev, clock).toLowerCase();
    if (state in totals) {
      totals[state] += 1;
    }
  }
  return totals;
}
