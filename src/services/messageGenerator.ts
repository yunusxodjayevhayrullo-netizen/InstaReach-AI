import { askAI } from './aiRouter';

export async function generateOutreachMessage(
  username: string,
  bio: string,
  category: string,
  score: number
): Promise<string> {
  const prompt = `You are a friendly sales professional writing a genuine Instagram DM outreach message. Write a short, natural-sounding direct message to this business owner.

Business: @${username}
Category: ${category}
Bio: "${bio || 'No bio'}"
Need Score: ${score}/100

Requirements:
- Sound like a real human, NOT a robot or template
- 3-4 short paragraphs max
- Be specific to their business type
- Mention AI automation / chatbot benefits naturally
- Include a soft call-to-action (ask if open to a demo)
- NO emojis spam, NO "I hope this message finds you well"
- NO generic phrases like "I came across your profile"
- Sound conversational and genuine

Write ONLY the message text, nothing else.`;

  const response = await askAI(prompt);
  return response.text;
}
