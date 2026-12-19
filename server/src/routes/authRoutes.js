import { Router } from 'express';
import { requireAuth, revokeSession } from '../middleware/auth.js';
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

router.post('/sign-out', async (req, res, next) => {
  try { await revokeSession(req); res.json({ok:true}); } catch(err) { next(err); }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.doc.toPublicProfile() });
});

export default router;
