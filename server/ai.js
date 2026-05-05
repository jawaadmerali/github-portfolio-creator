// server/ai.js
// AI processing pipeline using Google Gemini 1.5 Flash (free tier)
// Free tier: 15 requests/min, 1,500 requests/day
// Get your free key at: https://aistudio.google.com/app/apikey

const { GoogleGenerativeAI } = require("@google/generative-ai");

let _client = null;
function getModel() {
  if (!_client) {
    _client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return _client.getGenerativeModel({ model: "gemini-1.5-flash" });
}

async function callGemini(prompt, maxRetries = 3) {
  const model = getModel();
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      const isRateLimit = err.message?.includes("429") || err.message?.includes("quota");
      if (isRateLimit && attempt < maxRetries) {
        const wait = attempt * 4000;
        console.log(`Rate limited, waiting ${wait}ms before retry ${attempt + 1}...`);
        await new Promise(r => setTimeout(r, wait));
      } else {
        throw err;
      }
    }
  }
}

async function callGeminiJSON(prompt) {
  const raw = await callGemini(prompt);
  const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  return JSON.parse(cleaned);
}

// ─────────────────────────────────────────────
// PROMPT 1: Analyze a single repository
// ─────────────────────────────────────────────
async function analyzeRepo(repo, jobDescription = "") {
  const jobContext = jobDescription
    ? `\n\nTarget Job Description (tailor analysis to this role):\n${jobDescription.slice(0, 800)}`
    : "";

  const prompt = `You are a senior software engineer writing portfolio copy for a job applicant.
Analyze this GitHub repository and return structured JSON. Be specific — mention actual technologies,
real problems solved, concrete impact. Never invent technologies not present in the data.
You MUST respond with valid JSON only. No markdown fences, no commentary.

Repository: ${repo.name}
Description: ${repo.description || "(none)"}
Primary Language: ${repo.primaryLanguage}
All Languages: ${repo.languages.join(", ") || "(none)"}
Topics/Tags: ${repo.topics.join(", ") || "(none)"}
Stars: ${repo.stars} | Forks: ${repo.forks}
README excerpt:
---
${repo.readme?.slice(0, 2000) || "(no README)"}
---
${jobContext}

Return this exact JSON shape:
{
  "title": "Clean display name (can reformat repo name)",
  "summary": "2-3 sentence professional description of what this project does, the problem it solves, and its approach",
  "impact": "1 sentence on real-world use, impact, or why it matters",
  "technologies": ["array", "of", "specific", "tech", "used"],
  "highlights": ["bullet 1: specific technical achievement", "bullet 2: another achievement"],
  "category": "one of: web-app, mobile, cli-tool, library, data-science, devops, game, api, other",
  "complexityScore": 5,
  "relevanceScore": 5
}`;

  return callGeminiJSON(prompt);
}

// ─────────────────────────────────────────────
// PROMPT 2: Generate user bio + skills
// ─────────────────────────────────────────────
async function generateBioAndSkills(profile, repos, jobDescription = "") {
  const repoSummary = repos
    .slice(0, 8)
    .map(r => `- ${r.name} [${r.primaryLanguage}] stars:${r.stars} — ${r.description || "no desc"}`)
    .join("\n");

  const allLangs = [...new Set(repos.flatMap(r => r.languages))];

  const jobContext = jobDescription
    ? `\nTarget role context:\n${jobDescription.slice(0, 600)}`
    : "";

  const prompt = `You are a professional tech recruiter writing a developer portfolio bio.
Write authentic, compelling copy based only on evidence from the GitHub data.
No fluff, no cliches like "passionate developer" or "love to code".
You MUST respond with valid JSON only. No markdown fences, no commentary.

Profile:
- Name: ${profile.name}
- GitHub bio: ${profile.bio || "(none)"}
- Location: ${profile.location || "(unknown)"}
- Company: ${profile.company || "(none)"}
- Public repos: ${profile.publicRepos}
- Followers: ${profile.followers}

Top repositories:
${repoSummary}

Languages seen across repos: ${allLangs.join(", ")}
${jobContext}

Return this exact JSON shape:
{
  "tagline": "One punchy sentence that captures who they are technically (not a job title, something interesting)",
  "bio": ["paragraph 1: who they are and their focus", "paragraph 2: notable technical work"],
  "skills": {
    "languages": ["list of programming languages"],
    "frameworks": ["frameworks and libraries"],
    "tools": ["tools, platforms, DevOps"],
    "databases": ["databases and storage"],
    "concepts": ["architectural patterns, methodologies"]
  },
  "topSkills": ["3-5 most prominent skills for the hero section"]
}`;

  return callGeminiJSON(prompt);
}

// ─────────────────────────────────────────────
// PROMPT 3: Job targeting
// ─────────────────────────────────────────────
async function applyJobTargeting(analyzedRepos, jobDescription) {
  if (!jobDescription?.trim()) return { repos: analyzedRepos, jobKeywords: [], requiredTech: [] };

  const repoList = analyzedRepos
    .map((r, i) => `[${i}] ${r.name}: ${r.summary} | Tech: ${r.technologies?.join(", ")}`)
    .join("\n");

  const prompt = `You are a career coach helping a developer tailor their portfolio for a specific job.
You MUST respond with valid JSON only. No markdown fences, no commentary.

Job Description:
${jobDescription.slice(0, 1200)}

Developer's projects:
${repoList}

Return this exact JSON shape:
{
  "jobKeywords": ["key", "skills", "from", "job", "desc"],
  "requiredTech": ["specific", "technologies", "required"],
  "updates": [
    {
      "index": 0,
      "relevanceScore": 8,
      "jobAlignedSummary": "rewritten summary that connects to the job, or null to keep original"
    }
  ]
}`;

  const result = await callGeminiJSON(prompt);

  const updated = [...analyzedRepos];
  for (const update of result.updates || []) {
    if (update.index >= 0 && update.index < updated.length) {
      updated[update.index] = {
        ...updated[update.index],
        relevanceScore: update.relevanceScore,
        summary: update.jobAlignedSummary || updated[update.index].summary,
      };
    }
  }

  return {
    repos: updated,
    jobKeywords: result.jobKeywords || [],
    requiredTech: result.requiredTech || [],
  };
}

// ─────────────────────────────────────────────
// MASTER PIPELINE
// ─────────────────────────────────────────────
async function processPortfolio(githubData, jobDescription = "") {
  const { profile, repos } = githubData;

  // Sequential with small delays to respect free tier (15 req/min)
  const analyzed = [];
  for (let i = 0; i < repos.length; i++) {
    const repo = repos[i];
    try {
      const analysis = await analyzeRepo(repo, jobDescription);
      analyzed.push({
        ...repo,
        ...analysis,
        stars: repo.stars,
        forks: repo.forks,
        htmlUrl: repo.htmlUrl,
        homepage: repo.homepage,
      });
    } catch (err) {
      console.error(`Failed to analyze ${repo.name}:`, err.message);
      analyzed.push({
        ...repo,
        title: repo.name,
        summary: repo.description || "No description available.",
        impact: "",
        technologies: repo.languages,
        highlights: [],
        category: "other",
        complexityScore: 3,
        relevanceScore: 3,
      });
    }
    // ~1.5s between calls → well under 15 req/min free tier limit
    if (i < repos.length - 1) {
      await new Promise(r => setTimeout(r, 1500));
    }
  }

  const bioData = await generateBioAndSkills(profile, repos, jobDescription);

  let finalRepos = analyzed;
  let jobKeywords = [];
  let requiredTech = [];

  if (jobDescription?.trim()) {
    const targeting = await applyJobTargeting(analyzed, jobDescription);
    finalRepos = targeting.repos;
    jobKeywords = targeting.jobKeywords;
    requiredTech = targeting.requiredTech;
  }

  finalRepos.sort((a, b) => {
    const sA = (a.relevanceScore || 5) * 2 + (a.complexityScore || 5) * 1.5 + Math.log(a.stars + 1) * 2;
    const sB = (b.relevanceScore || 5) * 2 + (b.complexityScore || 5) * 1.5 + Math.log(b.stars + 1) * 2;
    return sB - sA;
  });

  return {
    profile: { ...profile, ...bioData },
    repos: finalRepos.slice(0, 6),
    allRepos: finalRepos,
    jobKeywords,
    requiredTech,
    hasJobTargeting: !!(jobDescription?.trim()),
  };
}

module.exports = { processPortfolio };
