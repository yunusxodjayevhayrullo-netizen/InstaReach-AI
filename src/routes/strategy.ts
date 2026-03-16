import { Router, Request, Response } from 'express';
import { getDailyStrategy } from '../services/strategy';
import { getDb } from '../db/database';

const router = Router();

router.get('/daily', async (req: Request, res: Response) => {
  try {
    const tip = await getDailyStrategy();
    res.json({ success: true, data: { tip } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/daily/refresh', async (req: Request, res: Response) => {
  try {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    db.prepare('DELETE FROM daily_tips WHERE date = ?').run(today);
    const tip = await getDailyStrategy();
    res.json({ success: true, data: { tip } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
