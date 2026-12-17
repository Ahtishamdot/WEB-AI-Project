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

router.get('/home', async (_req, res, next) => {
  try {
    const summary = await getHomeSummary();
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

router.get('/mine', requireAuth, requireRole('organizer'), async (req, res, next) => {
  try {
    const data = await listOrganizerEvents(req.user.id, { search: req.query.search });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const data = await listPublicEvents({
      search: req.query.search,
      format: req.query.format,
      state: req.query.state,
      sort: req.query.sort,
      page: req.query.page,
      limit: req.query.limit,
    });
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
    res.json({ event });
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
