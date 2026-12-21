import { Router } from 'express';
import { Rate } from '../models/Rate.js';

const router = Router();

// GET /api/vessels — accessible to all roles
router.get('/', async (_req, res, next) => {
  try {
    const vessels = await Rate.distinct('vessel');
    vessels.sort((a, b) => a.localeCompare(b));
    return res.json({ vessels });
  } catch (err) {
    return next(err);
  }
});

export default router;
