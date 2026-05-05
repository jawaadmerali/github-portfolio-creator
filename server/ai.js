// server/ai.js
// AI processing pipeline using Google Gemini 1.5 Flash (free tier)
// Free tier: 15 requests/min, 1,500 requests/day
// Get your free key at: https://aistudio.google.com/app/apikey

const { GoogleGenerativeAI } = require("@google/generative-ai");

let _client = null;
let _workingModelName = null;

function getClient() {
  if (!_client) {
    _client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return _client;
}

function getModelCandidates() {
  const envModel = process.env.GEMINI_MODEL?.trim();
  const defaults = ["gemini-2.0-flash", "gemini-1.5-flash-latest", "gemini-1.5-flash"];
  return envModel ? [envModel, ...defaults.filter((m) => m !== envModel)] : defaults;
}

function isQuotaExceededError(err) {
  const msg = err?.message || "";
  return msg.includes("429") && (msg.includes("Quota exceeded") || msg.includes("limit: 0"));
}

function inferCategory(repo) {
  const langs = (repo.languages || []).map((l) => l.toLowerCase());
  const topics = (repo.topics || []).map((t) => t.toLowerCase());
  if (langs.some((l) => ["swift", "kotlin", "dart"].includes(l))) return "mobile";
  if (topics.some((t) => ["ios", "android", "react-native", "flutter"].includes(t))) return "mobile";
  if (langs.some((l) => ["python", "r", "jupyter notebook"].includes(l))) return "data-science";
  if (topics.some((t) => ["machine-learning", "data-science", "nlp"].includes(t))) return "data-science";
  if (langs.some((l) => ["dockerfile", "shell", "bash"].includes(l))) return "devops";
  if (topics.some((t) => ["devops", "docker", "kubernetes", "ci-cd"].includes(t))) return "devops";
  if (langs.some((l) => ["javascript", "typescript", "html", "css"].includes(l))) return "web-app";
  if (topics.some((t) => ["web", "frontend", "backend", "fullstack"].includes(t))) return "web-app";
  return "other";
}

function inferTechnologies(repo) {
  const set = new Set();
  if (repo.primaryLanguage) set.add(repo.primaryLanguage);
  (repo.languages || []).forEach((lang) => set.add(lang));

  const topicToTech = {
    react: "React",
    nextjs: "Next.js",
    "next-js": "Next.js",
    nodejs: "Node.js",
    express: "Express",
    mongodb: "MongoDB",
    postgresql: "PostgreSQL",
    mysql: "MySQL",
    firebase: "Firebase",
    tailwindcss: "Tailwind CSS",
    docker: "Docker",
    kubernetes: "Kubernetes",
    graphql: "GraphQL",
    flask: "Flask",
    django: "Django",
  };

  for (const topic of repo.topics || []) {
    const key = String(topic).toLowerCase();
    if (topicToTech[key]) set.add(topicToTech[key]);
  }

  const hintText = `${repo.description || ""} ${repo.readme || ""}`.toLowerCase();
  const hints = [
    ["next.js", "Next.js"],
    ["react", "React"],
    ["typescript", "TypeScript"],
    ["javascript", "JavaScript"],
    ["node", "Node.js"],
    ["express", "Express"],
    ["mongo", "MongoDB"],
    ["postgres", "PostgreSQL"],
    ["tailwind", "Tailwind CSS"],
    ["docker", "Docker"],
  ];
  hints.forEach(([needle, tech]) => {
    if (hintText.includes(needle)) set.add(tech);
  });

  return [...set].slice(0, 8);
}

function buildFallbackRepo(repo) {
  const tech = inferTechnologies(repo);
  const category = inferCategory(repo);
  const hasLiveDemo = Boolean((repo.homepage || "").trim());
  const hasDescription = Boolean((repo.description || "").trim());
  const hasTopics = (repo.topics || []).length > 0;
  const title = repo.name
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const summary = repo.description
    ? `${repo.description} Built as a ${category.replace("-", " ")} project with a focus on practical implementation and maintainable structure.`
    : `Production-style ${category.replace("-", " ")} project demonstrating implementation quality, repository organization, and iterative development.`;

  let impact = "";
  if (repo.stars > 0) {
    impact = `Demonstrates external traction with ${repo.stars} stars and ongoing developer visibility.`;
  } else if (hasLiveDemo) {
    impact = "Includes a live-facing deliverable suitable for showcasing product quality and UX decisions.";
  } else if (hasTopics) {
    impact = "Organized with clear domain topics, making the project easier to discover and evaluate.";
  } else if (hasDescription) {
    impact = "Captures a concrete build outcome with clear technical scope and implementation intent.";
  } else {
    impact = "Represents hands-on engineering execution with reproducible structure and incremental iteration.";
  }

  const highlights = [
    `Primary stack includes ${tech.length ? tech.join(", ") : "core web technologies"}.`,
    hasLiveDemo
      ? "Includes a deployable/public endpoint that supports portfolio-ready demos."
      : hasTopics
        ? `Repository topics include ${(repo.topics || []).slice(0, 4).join(", ")}, improving context and discoverability.`
        : "Repository structure supports extension, deployment, and team collaboration workflows.",
  ];

  return {
    ...repo,
    title,
    summary,
    impact,
    technologies: tech.length ? tech : repo.languages || [],
    highlights,
    category,
    complexityScore: Math.min(10, Math.max(3, Math.ceil((repo.size || 0) / 200))),
    relevanceScore: 6,
  };
}

function deriveSkillsFromRepos(repos) {
  const allLangs = [...new Set(repos.flatMap((r) => r.languages || []))];
  const frameworks = allLangs.filter((l) =>
    ["React", "Next.js", "Vue", "Angular", "Node.js", "Express", "Django", "Flask"].includes(l)
  );
  const tools = [];
  if (repos.some((r) => (r.homepage || "").trim())) tools.push("Deployment");
  if (repos.some((r) => (r.topics || []).length > 0)) tools.push("GitHub Topics");
  tools.push("Git", "REST APIs");

  return {
    languages: allLangs.slice(0, 10),
    frameworks: frameworks.slice(0, 8),
    tools: [...new Set(tools)].slice(0, 8),
    databases: [],
    concepts: ["System Design", "API Integration", "Frontend/Backend Integration"],
  };
}

function parseResumeSections(resumeText = "") {
  const text = String(resumeText || "").replace(/\r/g, "");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) {
    return { experience: [], education: [], certifications: [], achievements: [] };
  }

  const splitSection = (patterns) => {
    const start = lines.findIndex((l) => patterns.some((p) => p.test(l.toLowerCase())));
    if (start < 0) return [];
    const chunk = [];
    for (let i = start + 1; i < lines.length; i++) {
      const low = lines[i].toLowerCase();
      if (/^(experience|work experience|education|projects|skills|certifications|awards|achievements|summary)$/.test(low)) {
        break;
      }
      chunk.push(lines[i]);
    }
    return chunk;
  };

  const toBullets = (arr, max = 6) =>
    arr
      .filter((l) => l.length > 3)
      .map((l) => l.replace(/^[-*•]\s*/, ""))
      .filter((l) => !/^page \d+/i.test(l))
      .slice(0, max);

  const experienceRaw = splitSection([/^experience$/, /^work experience$/, /^professional experience$/]);
  const educationRaw = splitSection([/^education$/]);
  const certRaw = splitSection([/^certifications$/, /^certification$/]);
  const achievementsRaw = splitSection([/^achievements$/, /^awards$/]);

  const experience = [];
  for (let i = 0; i < experienceRaw.length; i++) {
    const line = experienceRaw[i];
    if (!line) continue;
    if (i + 1 < experienceRaw.length && !experienceRaw[i + 1].startsWith("-") && experienceRaw[i].length < 120) {
      experience.push({
        role: line,
        company: experienceRaw[i + 1],
        period: "",
        highlights: toBullets(experienceRaw.slice(i + 2, i + 5), 3),
      });
      i += 2;
    }
  }

  // Heuristic fallback: detect experience-like lines by date patterns when section headers are missing.
  if (experience.length === 0) {
    const dateLike = /(20\d{2}|19\d{2}|present|current|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
    for (let i = 0; i < lines.length - 1; i++) {
      if (dateLike.test(lines[i]) && lines[i - 1] && lines[i - 1].length < 100) {
        experience.push({
          role: lines[i - 1],
          company: lines[i],
          period: "",
          highlights: toBullets(lines.slice(i + 1, i + 4), 3),
        });
      }
      if (experience.length >= 4) break;
    }
  }

  // Heuristic fallback: education/certs/achievements from keyword scanning across all lines.
  const educationHeuristic = lines.filter((l) =>
    /(university|college|b\.?s|bachelor|m\.?s|master|degree|school|gpa)/i.test(l)
  );
  const certHeuristic = lines.filter((l) =>
    /(certified|certification|aws|azure|gcp|coursera|udemy|license)/i.test(l)
  );
  const achievementHeuristic = lines.filter((l) =>
    /(led|built|improved|increased|reduced|launched|shipped|developed|implemented|optimized)/i.test(l)
  );

  return {
    experience: experience.slice(0, 5),
    education: toBullets(educationRaw, 5).length ? toBullets(educationRaw, 5) : toBullets(educationHeuristic, 5),
    certifications: toBullets(certRaw, 5).length ? toBullets(certRaw, 5) : toBullets(certHeuristic, 5),
    achievements: toBullets(achievementsRaw, 6).length ? toBullets(achievementsRaw, 6) : toBullets(achievementHeuristic, 6),
  };
}

function ensureResumeFallbackSections(parsed, resumeText = "") {
  const hasAny =
    (parsed.experience || []).length ||
    (parsed.education || []).length ||
    (parsed.certifications || []).length ||
    (parsed.achievements || []).length;
  if (hasAny || !resumeText.trim()) return parsed;

  const lines = resumeText
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 3)
    .slice(0, 30);

  return {
    experience: lines.slice(0, 2).map((line) => ({
      role: line,
      company: "",
      period: "",
      highlights: [],
    })),
    education: lines.filter((l) => /(university|college|degree|bachelor|master|school)/i.test(l)).slice(0, 3),
    certifications: lines.filter((l) => /(certification|certified|aws|azure|gcp)/i.test(l)).slice(0, 3),
    achievements: lines.slice(0, 5),
  };
}

async function callGemini(prompt, maxRetries = 3) {
  const candidates = _workingModelName
    ? [_workingModelName, ...getModelCandidates().filter((m) => m !== _workingModelName)]
    : getModelCandidates();

  let lastError = null;
  for (const modelName of candidates) {
    const model = getClient().getGenerativeModel({ model: modelName });
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        _workingModelName = modelName;
        return result.response.text();
      } catch (err) {
        lastError = err;
        const msg = err.message || "";
        const isRateLimit = msg.includes("429") || msg.includes("quota");
        const isMissingModel = msg.includes("404") || msg.includes("not found for API version");
        const isHardQuotaExceeded = isQuotaExceededError(err);

        if (isMissingModel) {
          break;
        }

        // Don't waste time retrying when quota is explicitly unavailable.
        if (isHardQuotaExceeded) {
          throw err;
        }

        if (isRateLimit && attempt < maxRetries) {
          const wait = attempt * 4000;
          console.log(`Rate limited, waiting ${wait}ms before retry ${attempt + 1}...`);
          await new Promise((r) => setTimeout(r, wait));
          continue;
        }

        throw err;
      }
    }
  }

  throw lastError || new Error("No compatible Gemini model available.");
}

async function callGeminiJSON(prompt) {
  const raw = await callGemini(prompt);
  const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  return JSON.parse(cleaned);
}

// ─────────────────────────────────────────────
// PROMPT 1: Analyze a single repository
// ─────────────────────────────────────────────
async function analyzeRepo(repo, jobDescription = "", resumeText = "") {
  const jobContext = jobDescription
    ? `\n\nTarget Job Description (tailor analysis to this role):\n${jobDescription.slice(0, 800)}`
    : "";
  const resumeContext = resumeText
    ? `\n\nCandidate resume highlights:\n${resumeText.slice(0, 1500)}`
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
${resumeContext}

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
async function generateBioAndSkills(profile, repos, jobDescription = "", resumeText = "") {
  const repoSummary = repos
    .slice(0, 8)
    .map(r => `- ${r.name} [${r.primaryLanguage}] stars:${r.stars} — ${r.description || "no desc"}`)
    .join("\n");

  const allLangs = [...new Set(repos.flatMap(r => r.languages))];

  const jobContext = jobDescription
    ? `\nTarget role context:\n${jobDescription.slice(0, 600)}`
    : "";
  const resumeContext = resumeText
    ? `\nResume context:\n${resumeText.slice(0, 1800)}`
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
${resumeContext}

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
  "topSkills": ["3-5 most prominent skills for the hero section"],
  "experience": [
    {
      "role": "Software Engineer",
      "company": "Company Name",
      "period": "2022 - Present",
      "highlights": ["achievement 1", "achievement 2"]
    }
  ],
  "education": ["degree or program line"],
  "certifications": ["certification line"],
  "achievements": ["notable impact line"]
}`;

  return callGeminiJSON(prompt);
}

// ─────────────────────────────────────────────
// PROMPT 3: Job targeting
// ─────────────────────────────────────────────
async function applyJobTargeting(analyzedRepos, jobDescription, resumeText = "") {
  if (!jobDescription?.trim()) return { repos: analyzedRepos, jobKeywords: [], requiredTech: [] };

  const repoList = analyzedRepos
    .map((r, i) => `[${i}] ${r.name}: ${r.summary} | Tech: ${r.technologies?.join(", ")}`)
    .join("\n");

  const prompt = `You are a career coach helping a developer tailor their portfolio for a specific job.
You MUST respond with valid JSON only. No markdown fences, no commentary.

Job Description:
${jobDescription.slice(0, 1200)}
${resumeText ? `\nCandidate resume highlights:\n${resumeText.slice(0, 900)}` : ""}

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
async function processPortfolio(githubData, jobDescription = "", resumeText = "") {
  const { profile, repos } = githubData;
  const resumeData = ensureResumeFallbackSections(parseResumeSections(resumeText), resumeText);

  // Sequential with small delays to respect free tier (15 req/min)
  const analyzed = [];
  let quotaBlocked = false;
  for (let i = 0; i < repos.length; i++) {
    const repo = repos[i];
    try {
      const analysis = await analyzeRepo(repo, jobDescription, resumeText);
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
      if (isQuotaExceededError(err)) {
        quotaBlocked = true;
      }
      analyzed.push(buildFallbackRepo(repo));
      if (quotaBlocked) {
        // Populate the rest with deterministic fallback content so users still get a full portfolio.
        for (let j = i + 1; j < repos.length; j++) {
          analyzed.push(buildFallbackRepo(repos[j]));
        }
        break;
      }
    }
    // ~1.5s between calls → well under 15 req/min free tier limit
    if (i < repos.length - 1) {
      await new Promise(r => setTimeout(r, 1500));
    }
  }

  let bioData = {
    tagline: `${profile.name} - GitHub developer portfolio`,
    bio: [
      profile.bio || `${profile.name} builds software projects across multiple repositories and ships practical software across different domains.`,
      "This portfolio was generated in resilient fallback mode due to temporary AI quota limits, using GitHub project metadata and repository signals.",
    ],
    skills: deriveSkillsFromRepos(repos),
    topSkills: [...new Set(repos.flatMap((r) => r.languages || []))].slice(0, 5),
    experience: resumeData.experience,
    education: resumeData.education,
    certifications: resumeData.certifications,
    achievements: resumeData.achievements,
  };
  if (!quotaBlocked) {
    try {
      bioData = await generateBioAndSkills(profile, repos, jobDescription, resumeText);
      bioData = {
        ...bioData,
        experience: Array.isArray(bioData.experience) && bioData.experience.length ? bioData.experience : resumeData.experience,
        education: Array.isArray(bioData.education) && bioData.education.length ? bioData.education : resumeData.education,
        certifications: Array.isArray(bioData.certifications) && bioData.certifications.length ? bioData.certifications : resumeData.certifications,
        achievements: Array.isArray(bioData.achievements) && bioData.achievements.length ? bioData.achievements : resumeData.achievements,
      };
    } catch (err) {
      if (!isQuotaExceededError(err)) throw err;
      quotaBlocked = true;
    }
  }

  let finalRepos = analyzed;
  let jobKeywords = [];
  let requiredTech = [];

  if (jobDescription?.trim() && !quotaBlocked) {
    const targeting = await applyJobTargeting(analyzed, jobDescription, resumeText);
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
    repos: finalRepos.slice(0, 12),
    allRepos: finalRepos,
    jobKeywords,
    requiredTech,
    hasJobTargeting: !!(jobDescription?.trim()),
  };
}

module.exports = { processPortfolio };
