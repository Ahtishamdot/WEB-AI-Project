import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  createStaffUser,
  getUserTotalsByRole,
  listUsers,
  updateParticipantProfile,
} from '../services/authService.js';

const router = Router();

router.patch('/me', requireAuth, requireRole('participant'), async (req, res, next) => {
  try {
    const user = await updateParticipantProfile(req.user.id, req.body || {});
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const [result, totals] = await Promise.all([
      listUsers({ search: req.query.search, role: req.query.role }),
      getUserTotalsByRole(),
    ]);
    res.json({ ...result, totals });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const user = await createStaffUser(req.body || {});
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
