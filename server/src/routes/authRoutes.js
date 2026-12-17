import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { registerParticipant, signIn } from '../services/authService.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const result = await registerParticipant(req.body || {});
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/sign-in', async (req, res, next) => {
  try {
    const result = await signIn(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/sign-out', (_req, res) => {
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.doc.toPublicProfile() });
});

export default router;
