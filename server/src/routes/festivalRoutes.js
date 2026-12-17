import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getUserTotalsByRole } from '../services/authService.js';
import { getFestivalEventTotals } from '../services/eventService.js';
import { advanceFestivalClock, getFestivalConfig, saveFestivalConfig } from '../services/festivalService.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const festival = await getFestivalConfig();
    res.json({ festival });
  } catch (err) {
    next(err);
  }
});

router.put('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const festival = await saveFestivalConfig(req.body || {});
    res.json({ festival });
  } catch (err) {
    next(err);
  }
});

router.post('/advance-clock', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const festival = await advanceFestivalClock(req.body?.clock);
    res.json({ festival });
  } catch (err) {
    next(err);
  }
});

router.get('/admin-summary', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const [festival, userTotals, eventTotals] = await Promise.all([
      getFestivalConfig(),
      getUserTotalsByRole(),
      getFestivalEventTotals(),
    ]);
    res.json({ festival, userTotals, eventTotals });
  } catch (err) {
    next(err);
  }
});

export default router;
