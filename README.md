# PortfolioGen

Turn a GitHub profile (plus optional job description + resume) into a polished portfolio site.

This project is for people who want a good-looking personal portfolio without hand-building every section from scratch.

## What it does

- Pulls profile + repo data from GitHub
- Uses AI to write project summaries, bio, and skills
- Can tailor output using:
  - a target job description
  - an uploaded resume (PDF, DOCX, TXT)
- Generates a clean portfolio UI with editable content and PDF export

## Quick Start

### 1) Install dependencies

```bash
npm install
cd client && npm install && cd ..
```

### 2) Set environment variables

```bash
cp .env.example .env
```

Then open `.env` and add at least:

- `GEMINI_API_KEY` (required)
- `GITHUB_TOKEN` (optional but recommended for higher GitHub API limits)

### 3) Run locally

In terminal 1:

```bash
node server/index.js
```

In terminal 2:

```bash
cd client && npm run dev
```

Open:

- frontend: `http://localhost:5173`
- backend health: `http://localhost:3001/api/health`

## Deploy

### Railway (simple)

```bash
npm install -g @railway/cli
railway login
railway init
railway variables set GEMINI_API_KEY=xxx GITHUB_TOKEN=xxx
railway up
```

### Render

Use:

- Build command: `npm install && cd client && npm install && npm run build`
- Start command: `node server/index.js`

Add env vars:

- `GEMINI_API_KEY`
- `GITHUB_TOKEN` (optional)

## Environment Variables

| Variable | Required | Notes |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Needed for AI generation |
| `GITHUB_TOKEN` | No | Raises GitHub API limits |
| `PORT` | No | Defaults to `3001` |
| `GEMINI_MODEL` | No | Optional model override |

## Notes

- If AI quota is hit, the app falls back to deterministic content so portfolio generation still works.
- Resume extraction works best with text-based PDFs or DOCX files (scanned-image PDFs may return little/no text).

## Tech Stack

- Backend: Node.js + Express
- Frontend: React + Vite + Tailwind
- AI: Google Gemini
- Integrations: GitHub API, resume parsers (PDF/DOCX/TXT)
