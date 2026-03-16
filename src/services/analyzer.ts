import { askAI } from './aiRouter';

export interface AnalysisResult {
  score: number;
  reason: string;
  category: string;
  provider: string;
}

export async function analyzeProfile(
  username: string,
  bio: string,
  niche: string
): Promise<AnalysisResult> {
  const prompt = `You are an expert B2B sales analyst. Analyze this Instagram business profile and determine how likely they need AI automation services (chatbots, auto-replies, appointment scheduling, lead handling).

Username: @${username}
Bio: "${bio || 'No bio available'}"
Niche: ${niche || 'Unknown'}

Respond ONLY with valid JSON in this exact format:
{
  "score": <number 0-100>,
  "reason": "<one sentence explanation>",
  "category": "<business type, e.g. Local Service, E-commerce, Restaurant, Healthcare, etc.>"
}

Score guidelines:
- 80-100: Clear local service business, manual customer comms, high volume inquiries
- 60-79: Small business that likely handles DMs manually
- 40-59: Mixed - might benefit but unclear
- 0-39: Large brand, already automated, or not a business

Return only the JSON object, no other text.`;

  const response = await askAI(prompt);

  try {
    // Extract JSON from response
    const jsonMatch = response.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    const parsed = JSON.parse(jsonMatch[0]);

    return {
      score: Math.min(100, Math.max(0, parseInt(parsed.score) || 0)),
      reason: parsed.reason || 'Unable to determine',
      category: parsed.category || 'Unknown',
      provider: response.provider,
    };
  } catch {
    // Fallback parsing
    const scoreMatch = response.text.match(/score["\s:]+(\d+)/i);
    const score = scoreMatch ? parseInt(scoreMatch[1]) : 50;
    return {
      score,
      reason: 'Analysis completed',
      category: niche || 'Business',
      provider: response.provider,
    };
  }
}
