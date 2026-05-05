// server/index.js
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const { fetchGitHubData } = require("./github");
const { processPortfolio } = require("./ai");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Serve the built React app in production
app.use(express.static(path.join(__dirname, "../client/dist")));

// ─── Health check ───────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Main portfolio generation endpoint ─────────
app.post("/api/generate", async (req, res) => {
  const { githubUrl, jobDescription } = req.body;

  if (!githubUrl) {
    return res.status(400).json({ error: "githubUrl is required" });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: "GEMINI_API_KEY not configured. Get a free key at https://aistudio.google.com/app/apikey",
    });
  }

  // Stream progress via SSE-style chunked response
  res.writeHead(200, {
    "Content-Type": "application/x-ndjson",
    "Transfer-Encoding": "chunked",
    "Cache-Control": "no-cache",
  });

  const send = (event, data) => {
    res.write(JSON.stringify({ event, data }) + "\n");
  };

  try {
    send("progress", { step: "fetch", message: "Fetching GitHub profile..." });

    const githubData = await fetchGitHubData(githubUrl);
    send("progress", {
      step: "github",
      message: `Found ${githubData.repos.length} repositories for @${githubData.profile.login}`,
    });

    send("progress", { step: "ai", message: "Analyzing repositories with AI..." });

    const portfolio = await processPortfolio(githubData, jobDescription || "");

    send("progress", { step: "done", message: "Portfolio generated!" });
    send("result", portfolio);
  } catch (err) {
    console.error("Generation error:", err);
    send("error", {
      message: err.message || "An unexpected error occurred",
      type: err.constructor.name,
    });
  } finally {
    res.end();
  }
});

// ─── Fetch raw GitHub data (for preview/debug) ──
app.get("/api/github/:username", async (req, res) => {
  try {
    const data = await fetchGitHubData(req.params.username);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── SPA fallback ───────────────────────────────
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../client/dist/index.html"));
});

app.listen(PORT, () => {
  console.log(`\n🚀 Portfolio Generator running at http://localhost:${PORT}`);
  console.log(`   API: http://localhost:${PORT}/api/health`);
  console.log(`   Frontend dev server: http://localhost:5173 (run 'npm run dev' in /client)\n`);
});
