import { eventMetrics } from '../services/registrationService.js';
import { Router } from 'express';
import { authenticateOptional, requireAuth, requireRole } from '../middleware/auth.js';
import {
  createEvent,
  getEventByCode,
  getHomeSummary,
  listOrganizerEvents,
  listPublicEvents,
  publishEvent,
  unpublishEvent,
  updateEvent,
} from '../services/eventService.js';

const router = Router();

router.get('/home', authenticateOptional, async (req, res, next) => {
  try {
    const summary = await getHomeSummary();
    summary.upcomingDeadlines = await eventMetrics(summary.upcomingDeadlines,req.user);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

router.get('/mine', requireAuth, requireRole('organizer'), async (req, res, next) => {
  try {
    const data = await listOrganizerEvents(req.user.id, { search: req.query.search });
    data.events = await eventMetrics(data.events, req.user);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticateOptional, async (req, res, next) => {
  try {
    const data = await listPublicEvents({
      search: req.query.search,
      format: req.query.format,
      state: req.query.state,
      sort: req.query.sort,
      page: req.query.page,
      limit: req.query.limit,
    });
    data.events = await eventMetrics(data.events, req.user);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('organizer'), async (req, res, next) => {
  try {
    const event = await createEvent(req.user.id, req.body || {});
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
});

router.get('/:code', authenticateOptional, async (req, res, next) => {
  try {
    const event = await getEventByCode(req.params.code, req.user);
    res.json({ event: (await eventMetrics([event],req.user))[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/:code', requireAuth, requireRole('organizer'), async (req, res, next) => {
  try {
    const event = await updateEvent(req.params.code, req.user.id, req.body || {});
    res.json({ event });
  } catch (err) {
    next(err);
  }
});

router.post('/:code/publish', requireAuth, requireRole('organizer'), async (req, res, next) => {
  try {
    const event = await publishEvent(req.params.code, req.user.id);
    res.json({ event });
  } catch (err) {
    next(err);
  }
});

router.post('/:code/unpublish', requireAuth, requireRole('organizer'), async (req, res, next) => {
  try {
    const event = await unpublishEvent(req.params.code, req.user.id);
    res.json({ event });
  } catch (err) {
    next(err);
  }
});

export default router;
