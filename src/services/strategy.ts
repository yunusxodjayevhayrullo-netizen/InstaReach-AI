import { askAI } from './aiRouter';
import { getDb } from '../db/database';

export async function getDailyStrategy(): Promise<string> {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];

  // Check if we already have today's tip
  const existing = db
    .prepare('SELECT tip FROM daily_tips WHERE date = ?')
    .get(today) as { tip: string } | undefined;
  if (existing) return existing.tip;

  // Get stats for context
  const stats = db
    .prepare(`
    SELECT 
      COUNT(*) as total,
      AVG(score) as avg_score,
      COUNT(CASE WHEN score >= 70 THEN 1 END) as high_score,
      date_collected
    FROM accounts
    WHERE date_collected >= date('now', '-7 days')
  `)
    .get() as any;

  const prompt = `You are a digital marketing strategist specializing in Instagram B2B outreach for AI automation services.

Current stats (last 7 days):
- Accounts collected: ${stats?.total || 0}
- High-potential accounts (score 70+): ${stats?.high_score || 0}
- Average score: ${Math.round(stats?.avg_score || 0)}

Generate a practical daily strategy plan for today. Include:
1. How many accounts to reach out to today
2. Best niches to focus on this week
3. One Instagram content idea to post
4. One tip to improve response rates
5. Motivational closing note

Format as a friendly, actionable briefing. Be specific and practical. Around 200-250 words.`;

  const response = await askAI(prompt);
  const tip = response.text;

  db.prepare('INSERT INTO daily_tips (tip, date) VALUES (?, ?)').run(
    tip,
    today
  );

  return tip;
}
