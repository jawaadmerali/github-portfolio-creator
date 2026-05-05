// server/index.js
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const { fetchGitHubData } = require("./github");
const { processPortfolio } = require("./ai");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
const upload = multer({ limits: { fileSize: 5 * 1024 * 1024 } });

async function extractResumeText(file) {
  if (!file) return "";
  const mime = file.mimetype || "";
  const name = (file.originalname || "").toLowerCase();
  const looksLikePdf = mime === "application/pdf" || name.endsWith(".pdf");
  const looksLikeDocx =
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    name.endsWith(".docx");
  const looksLikeText = mime.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".md") || mime.includes("json") || mime.includes("xml");

  if (looksLikePdf) {
    try {
      const parsed = await pdfParse(file.buffer);
      return (parsed.text || "").trim();
    } catch {
      return "";
    }
  }

  // txt/markdown/csv/json and other text-like uploads
  if (looksLikeText) {
    return file.buffer.toString("utf8").trim();
  }

  if (looksLikeDocx) {
    try {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      return (result.value || "").trim();
    } catch {
      return "";
    }
  }

  // Best-effort fallback for unknown mime types:
  // 1) try PDF parsing, 2) try UTF-8 decode.
  try {
    const parsed = await pdfParse(file.buffer);
    if ((parsed.text || "").trim()) return parsed.text.trim();
  } catch {}

  try {
    return file.buffer.toString("utf8").trim();
  } catch {}

  return "";
}

// Serve the built React app in production
app.use(express.static(path.join(__dirname, "../client/dist")));

// ─── Health check ───────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Main portfolio generation endpoint ─────────
app.post("/api/generate", upload.single("resume"), async (req, res) => {
  const githubUrl = (req.body.githubUrl || "").trim();
  const jobDescription = req.body.jobDescription || "";
  const inlineResumeText = req.body.resumeText || "";
  const resumeTextFromFile = await extractResumeText(req.file);
  const resumeText = (inlineResumeText || resumeTextFromFile || "").slice(0, 12000);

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
    if (req.file) {
      send("progress", { step: "resume", message: `Resume uploaded: ${req.file.originalname}` });
      if (!resumeText) {
        send("progress", {
          step: "resume",
          message: "Resume text could not be extracted (possible scanned PDF). Portfolio will use GitHub + job description only.",
        });
      } else {
        send("progress", { step: "resume", message: `Resume text extracted (${resumeText.length} chars)` });
      }
    }

    send("progress", { step: "fetch", message: "Fetching GitHub profile..." });

    const githubData = await fetchGitHubData(githubUrl);
    send("progress", {
      step: "github",
      message: `Found ${githubData.repos.length} repositories for @${githubData.profile.login}`,
    });

    if (resumeText) {
      send("progress", { step: "resume", message: "Incorporating resume details into portfolio..." });
    }

    send("progress", { step: "ai", message: "Analyzing repositories with AI..." });

    const portfolio = await processPortfolio(githubData, jobDescription || "", resumeText);
    portfolio.meta = {
      resumeUploaded: !!req.file,
      resumeParsed: !!resumeText,
      resumeChars: resumeText.length,
    };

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
  console.log(`   Web app: http://localhost:${PORT} (serves built client)\n`);
});
