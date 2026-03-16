import fetch from 'node-fetch';
import { getDb } from '../db/database';
import crypto from 'crypto';

interface AIResponse {
  text: string;
  provider: string;
}

const PROVIDERS = [
  'gemini',
  'groq',
  'openrouter',
  'openai',
  'huggingface',
] as const;

type Provider = (typeof PROVIDERS)[number];

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('No Gemini key');

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 1024 },
      }),
    }
  );
  if (!res.ok) throw new Error(`Gemini error: ${res.status}`);
  const data = (await res.json()) as any;
  return data.candidates[0].content.parts[0].text;
}

async function callGroq(prompt: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('No Groq key');

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama3-8b-8192',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1024,
    }),
  });
  if (!res.ok) throw new Error(`Groq error: ${res.status}`);
  const data = (await res.json()) as any;
  return data.choices[0].message.content;
}

async function callOpenRouter(prompt: string): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('No OpenRouter key');

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': 'http://localhost:3000',
    },
    body: JSON.stringify({
      model: 'mistralai/mistral-7b-instruct:free',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1024,
    }),
  });
  if (!res.ok) throw new Error(`OpenRouter error: ${res.status}`);
  const data = (await res.json()) as any;
  return data.choices[0].message.content;
}

async function callOpenAI(prompt: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('No OpenAI key');

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1024,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI error: ${res.status}`);
  const data = (await res.json()) as any;
  return data.choices[0].message.content;
}

async function callHuggingFace(prompt: string): Promise<string> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) throw new Error('No HuggingFace key');

  const res = await fetch(
    'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { max_new_tokens: 512, return_full_text: false },
      }),
    }
  );
  if (!res.ok) throw new Error(`HuggingFace error: ${res.status}`);
  const data = (await res.json()) as any;
  if (Array.isArray(data)) return data[0].generated_text;
  throw new Error('Unexpected HuggingFace response');
}

const providerFns: Record<Provider, (p: string) => Promise<string>> = {
  gemini: callGemini,
  groq: callGroq,
  openrouter: callOpenRouter,
  openai: callOpenAI,
  huggingface: callHuggingFace,
};

function getCacheKey(prompt: string): string {
  return crypto.createHash('md5').update(prompt).digest('hex');
}

export async function askAI(prompt: string): Promise<AIResponse> {
  const db = getDb();
  const cacheKey = getCacheKey(prompt);

  // Check cache
  const cached = db
    .prepare('SELECT response FROM ai_cache WHERE cache_key = ?')
    .get(cacheKey) as { response: string } | undefined;
  if (cached) {
    return { text: cached.response, provider: 'cache' };
  }

  // Try each provider
  const errors: string[] = [];
  for (const provider of PROVIDERS) {
    try {
      const text = await providerFns[provider](prompt);
      if (text && text.trim()) {
        // Cache the result
        db.prepare(
          'INSERT OR REPLACE INTO ai_cache (cache_key, response) VALUES (?, ?)'
        ).run(cacheKey, text.trim());
        return { text: text.trim(), provider };
      }
    } catch (err: any) {
      errors.push(`${provider}: ${err.message}`);
    }
  }

  throw new Error(
    `All AI providers failed. Errors: ${errors.join(' | ')}. Please add at least one API key to your .env file.`
  );
}
