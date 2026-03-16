# ⚡ InstaReach AI — Personal Instagram Sales Assistant

A fullstack TypeScript application to find, analyze, and message potential Instagram business clients who need AI automation services.

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure API Keys

Copy the example env file and fill in your keys:

```bash
cp .env.example .env
```

Edit `.env` and add **at least one** AI provider key:

```env
GEMINI_API_KEY=your_key_here       # https://aistudio.google.com
GROQ_API_KEY=your_key_here         # https://console.groq.com  (FREE)
OPENROUTER_API_KEY=your_key_here   # https://openrouter.ai     (FREE tier)
HUGGINGFACE_API_KEY=your_key_here  # https://huggingface.co
OPENAI_API_KEY=your_key_here       # https://platform.openai.com
```

> 💡 **Recommended free options:** Groq (fast, free) or OpenRouter (free models available)

### 3. Build & Run

**Development mode (with ts-node):**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

### 4. Open the Dashboard

Visit: **http://localhost:3000**

---

## 📁 Project Structure

```
instagram-ai-assistant/
├── src/
│   ├── index.ts                  # Express server entry point
│   ├── db/
│   │   └── database.ts           # SQLite setup & schema
│   ├── routes/
│   │   ├── accounts.ts           # Account CRUD, analyze, message APIs
│   │   └── strategy.ts           # Daily strategy API
│   └── services/
│       ├── aiRouter.ts           # Multi-provider AI router with caching
│       ├── analyzer.ts           # Profile scorer (0-100)
│       ├── messageGenerator.ts   # Outreach message generator
│       └── strategy.ts           # Daily strategy generator
├── public/
│   └── index.html                # Full dashboard UI
├── .env.example                  # API key template
├── package.json
└── tsconfig.json
```

---

## 🎯 Features

### 1. Account Collector
- Input Instagram accounts with hashtag/niche
- Fields: username, bio, followers, niche, date collected
- Stored in local SQLite database (`data.db`)
- Load sample data to test instantly

### 2. AI Router
- Tries providers in order: **Gemini → Groq → OpenRouter → OpenAI → HuggingFace**
- Automatically falls back if one fails or hits rate limits
- All responses are **cached** in SQLite to minimize API usage

### 3. Profile Analyzer
- Sends bio to AI → returns score (0–100), reason, category
- Bulk analyze up to 10 accounts at once
- Single-account analyze button on each row

### 4. Message Generator
- Generates personalized human-sounding outreach DMs
- Edit drafts before copying
- Copy to clipboard with one click

### 5. Dashboard
- Stats: total accounts, analyzed, high potential, messages ready
- Top prospects preview (score 70+)
- Filter by score threshold

### 6. Daily Strategy Assistant
- AI-generated daily outreach plan based on your stats
- Cached per day (refresh manually if needed)

### 7. Security
- API keys stored in `.env` — never committed to git
- `.gitignore` excludes `.env` and `data.db`

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/accounts` | List accounts (filter: `?minScore=70&search=dentist`) |
| POST | `/api/accounts/collect` | Add accounts in bulk |
| POST | `/api/accounts/analyze-all` | Batch analyze unanalyzed accounts |
| POST | `/api/accounts/:id/analyze` | Analyze single account |
| POST | `/api/accounts/:id/message` | Generate outreach message |
| PATCH | `/api/accounts/:id` | Update message draft |
| DELETE | `/api/accounts/:id` | Delete account |
| GET | `/api/accounts/stats/summary` | Dashboard stats |
| GET | `/api/strategy/daily` | Get today's strategy (cached) |
| POST | `/api/strategy/daily/refresh` | Force regenerate strategy |

---

## 💡 How to Use

1. **Add accounts** in the Collector tab (manually paste usernames + bios from Instagram)
2. **Analyze** with AI to get scores — focus on accounts scoring **70+**
3. **Generate messages** for high-potential prospects
4. **Copy the message** and send it manually from your own Instagram account
5. **Check Daily Strategy** each morning for your action plan

---

## 🔒 Privacy & Safety

- All data is stored **locally** in `data.db` (SQLite)
- No data is sent anywhere except to the AI providers you configure
- Messages are drafts only — you send them manually from Instagram
- Respects Instagram's ToS: no automated scraping or auto-DMs

---

## 📦 Tech Stack

- **Runtime:** Node.js + TypeScript
- **Server:** Express.js
- **Database:** SQLite (via better-sqlite3)
- **Frontend:** Vanilla HTML/CSS/JS (no build step)
- **AI:** Multi-provider router (Gemini, Groq, OpenRouter, OpenAI, HuggingFace)
# InstaReach-AI
# InstaReach-AI
# InstaReach-AI
