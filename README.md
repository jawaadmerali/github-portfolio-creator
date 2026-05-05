# PortfolioGen 🚀 (Gemini Edition — Free)

AI-powered GitHub portfolio generator using **Google Gemini 1.5 Flash**.

**Free tier: 15 req/min · 1,500 req/day · No credit card required**

---

## Quick Start (5 minutes)

### 1. Get your free Gemini API key
1. Go to **https://aistudio.google.com/app/apikey**
2. Sign in with Google → click "Create API Key"
3. Copy the key — that's it, no billing setup needed

### 2. (Optional but recommended) Get a GitHub token
1. Go to **https://github.com/settings/tokens**
2. Generate a classic token — no special scopes needed
3. This bumps your GitHub API limit from 60 → 5,000 req/hr

### 3. Install and run

```bash
# Install backend deps
npm install

# Install frontend deps
cd client && npm install && cd ..

# Set up environment
cp .env.example .env
# Open .env and paste your GEMINI_API_KEY (and optional GITHUB_TOKEN)

# Start the backend
node server/index.js
# → http://localhost:3001

# In a second terminal, start the frontend
cd client && npm run dev
# → http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Deploying for Public Use

### Render.com (free tier available)
1. Push this repo to GitHub
2. Go to https://render.com → New Web Service
3. Connect your repo
4. Set environment variables: `GEMINI_API_KEY`, `GITHUB_TOKEN`
5. Build command: `npm install && cd client && npm install && npm run build`
6. Start command: `node server/index.js`
7. Deploy → get a public URL

### Railway.app
```bash
# Install Railway CLI
npm install -g @railway/cli
railway login
railway init
railway variables set GEMINI_API_KEY=xxx GITHUB_TOKEN=xxx
railway up
```

### Vercel (frontend) + Railway (backend)
Split deploy for best performance — backend on Railway, frontend on Vercel pointing to the Railway API URL.

---

## Free Tier Limits

| Limit | Value | What it means |
|---|---|---|
| Requests/minute | 15 | ~1 portfolio per minute at launch |
| Requests/day | 1,500 | ~150 portfolios/day (10 Gemini calls each) |
| Cost | $0 | Forever, no credit card |

When you outgrow the free tier, upgrading to Gemini Pay-as-you-go costs ~$0.001 per portfolio.

---

## Environment Variables

| Variable | Required | Where to get it |
|---|---|---|
| `GEMINI_API_KEY` | ✅ Yes | https://aistudio.google.com/app/apikey |
| `GITHUB_TOKEN` | Recommended | https://github.com/settings/tokens |
| `PORT` | No | Default: 3001 |

---

## Architecture

```
User Input (GitHub URL + optional Job Description)
        ↓
[server/github.js]   GitHub REST API → profile + repos + READMEs
        ↓
[Quality Filter]     Remove forks, empty repos, score by activity
        ↓
[server/ai.js]       Gemini 1.5 Flash — 3 prompt pipeline:
                     1. Per-repo analysis (sequential, 1.5s apart)
                     2. Bio + skills generation
                     3. Job targeting (if JD provided)
        ↓
[client/]            React + Tailwind portfolio
                     - Edit mode (click any text)
                     - 5 color themes
                     - PDF export
```
