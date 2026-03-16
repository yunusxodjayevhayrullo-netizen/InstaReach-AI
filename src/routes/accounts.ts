import { Router, Request, Response } from 'express';
import { getDb } from '../db/database';
import { analyzeProfile } from '../services/analyzer';
import { generateOutreachMessage } from '../services/messageGenerator';

const router = Router();

// Get all accounts with optional filter
router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const minScore = req.query.minScore ? parseInt(req.query.minScore as string) : 0;
  const search = req.query.search as string || '';

  let query = 'SELECT * FROM accounts WHERE 1=1';
  const params: any[] = [];

  if (minScore > 0) {
    query += ' AND score >= ?';
    params.push(minScore);
  }
  if (search) {
    query += ' AND (username LIKE ? OR category LIKE ? OR niche LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  query += ' ORDER BY score DESC, date_collected DESC';

  const accounts = db.prepare(query).all(...params);
  res.json({ success: true, data: accounts, total: (accounts as any[]).length });
});

// Add accounts manually (simulate collecting from hashtag)
router.post('/collect', async (req: Request, res: Response) => {
  try {
    const { hashtag, accounts } = req.body as {
      hashtag: string;
      accounts: Array<{ username: string; bio?: string; followers?: number; niche?: string }>;
    };

    if (!hashtag || !accounts || !Array.isArray(accounts)) {
      return res.status(400).json({ success: false, error: 'hashtag and accounts array required' });
    }

    const db = getDb();
    const inserted: string[] = [];
    const skipped: string[] = [];

    for (const account of accounts) {
      if (!account.username) continue;
      try {
        db.prepare(`
          INSERT OR IGNORE INTO accounts (username, bio, followers, niche, hashtag)
          VALUES (?, ?, ?, ?, ?)
        `).run(
          account.username.replace('@', '').toLowerCase(),
          account.bio || '',
          account.followers || 0,
          account.niche || hashtag.replace('#', ''),
          hashtag
        );
        inserted.push(account.username);
      } catch {
        skipped.push(account.username);
      }
    }

    res.json({ success: true, inserted: inserted.length, skipped: skipped.length });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Analyze a specific account
router.post('/:id/analyze', async (req: Request, res: Response) => {
  try {
    const db = getDb();
    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id) as any;

    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    const result = await analyzeProfile(account.username, account.bio, account.niche);

    db.prepare(`
      UPDATE accounts SET score = ?, score_reason = ?, category = ?, analyzed = 1
      WHERE id = ?
    `).run(result.score, result.reason, result.category, account.id);

    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Generate message for an account
router.post('/:id/message', async (req: Request, res: Response) => {
  try {
    const db = getDb();
    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id) as any;

    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    const message = await generateOutreachMessage(
      account.username,
      account.bio,
      account.category || account.niche,
      account.score || 50
    );

    db.prepare('UPDATE accounts SET message_draft = ? WHERE id = ?').run(message, account.id);

    res.json({ success: true, data: { message } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Analyze ALL unanalyzed accounts
router.post('/analyze-all', async (req: Request, res: Response) => {
  try {
    const db = getDb();
    const accounts = db.prepare('SELECT * FROM accounts WHERE analyzed = 0 LIMIT 10').all() as any[];

    if (accounts.length === 0) {
      return res.json({ success: true, message: 'No unanalyzed accounts', processed: 0 });
    }

    let processed = 0;
    for (const account of accounts) {
      try {
        const result = await analyzeProfile(account.username, account.bio, account.niche);
        db.prepare(`
          UPDATE accounts SET score = ?, score_reason = ?, category = ?, analyzed = 1 WHERE id = ?
        `).run(result.score, result.reason, result.category, account.id);
        processed++;
        // Small delay to avoid rate limiting
        await new Promise(r => setTimeout(r, 500));
      } catch {
        // Skip failed accounts
      }
    }

    res.json({ success: true, processed, remaining: accounts.length - processed });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete account
router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  db.prepare('DELETE FROM accounts WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Update account (edit message draft)
router.patch('/:id', (req: Request, res: Response) => {
  const { message_draft } = req.body;
  const db = getDb();
  db.prepare('UPDATE accounts SET message_draft = ? WHERE id = ?').run(message_draft, req.params.id);
  res.json({ success: true });
});

// Stats endpoint
router.get('/stats/summary', (req: Request, res: Response) => {
  const db = getDb();
  const stats = db.prepare(`
    SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN analyzed = 1 THEN 1 END) as analyzed,
      COUNT(CASE WHEN score >= 70 THEN 1 END) as high_potential,
      COUNT(CASE WHEN message_draft IS NOT NULL AND message_draft != '' THEN 1 END) as with_messages,
      AVG(CASE WHEN score IS NOT NULL THEN score END) as avg_score
    FROM accounts
  `).get() as any;

  const topCategories = db.prepare(`
    SELECT category, COUNT(*) as count 
    FROM accounts 
    WHERE category IS NOT NULL AND category != ''
    GROUP BY category 
    ORDER BY count DESC 
    LIMIT 5
  `).all();

  res.json({ success: true, data: { ...stats, topCategories } });
});

export default router;
