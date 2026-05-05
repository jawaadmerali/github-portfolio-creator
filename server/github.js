// server/github.js
// GitHub API integration — fetches user profile + repos + READMEs

const axios = require("axios");

const BASE = "https://api.github.com";

function githubHeaders() {
  const headers = { Accept: "application/vnd.github.v3+json" };
  if (process.env.GITHUB_TOKEN) {
    headers["Authorization"] = `token ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

/**
 * Extract GitHub username from various URL formats:
 * - https://github.com/username
 * - github.com/username
 * - username
 */
function extractUsername(input) {
  const cleaned = input.trim().replace(/\/$/, "");
  const match = cleaned.match(/github\.com\/([^/]+)/);
  if (match) return match[1];
  // If no URL pattern, treat as raw username
  if (!cleaned.includes("/") && !cleaned.includes(".")) return cleaned;
  throw new Error("Could not parse GitHub username from: " + input);
}

async function fetchUserProfile(username) {
  const { data } = await axios.get(`${BASE}/users/${username}`, {
    headers: githubHeaders(),
  });
  return {
    login: data.login,
    name: data.name || data.login,
    bio: data.bio || "",
    avatar: data.avatar_url,
    location: data.location || "",
    blog: data.blog || "",
    company: data.company || "",
    publicRepos: data.public_repos,
    followers: data.followers,
    following: data.following,
    email: data.email || "",
    twitterUsername: data.twitter_username || "",
    hireable: data.hireable,
    createdAt: data.created_at,
    htmlUrl: data.html_url,
  };
}

async function fetchRepositories(username) {
  const allRepos = [];
  let page = 1;

  while (true) {
    const { data } = await axios.get(`${BASE}/users/${username}/repos`, {
      headers: githubHeaders(),
      params: {
        per_page: 100,
        page,
        sort: "updated",
        type: "owner",
      },
    });
    if (!data.length) break;
    allRepos.push(...data);
    if (data.length < 100) break;
    page++;
  }

  return allRepos;
}

async function fetchReadme(username, repoName) {
  try {
    const { data } = await axios.get(
      `${BASE}/repos/${username}/${repoName}/readme`,
      {
        headers: {
          ...githubHeaders(),
          Accept: "application/vnd.github.v3.raw",
        },
      }
    );
    // Truncate to 3000 chars so we don't blow up context
    return typeof data === "string" ? data.slice(0, 3000) : "";
  } catch {
    return "";
  }
}

async function fetchLanguages(username, repoName) {
  try {
    const { data } = await axios.get(
      `${BASE}/repos/${username}/${repoName}/languages`,
      { headers: githubHeaders() }
    );
    return data; // { JavaScript: 12345, TypeScript: 5678, ... }
  } catch {
    return {};
  }
}

async function fetchCommitActivity(username, repoName) {
  try {
    const { data } = await axios.get(
      `${BASE}/repos/${username}/${repoName}/stats/commit_activity`,
      { headers: githubHeaders() }
    );
    if (!Array.isArray(data)) return 0;
    // Sum commits in the last 52 weeks
    return data.reduce((sum, week) => sum + (week.total || 0), 0);
  } catch {
    return 0;
  }
}

/**
 * Score a repo for quality filtering.
 * Returns a score 0-100. Below ~15 = likely not worth including.
 */
function qualityScore(repo) {
  let score = 0;
  if (repo.description && repo.description.trim().length > 10) score += 20;
  if (repo.stargazers_count > 0) score += Math.min(repo.stargazers_count * 5, 25);
  if (repo.forks_count > 0) score += Math.min(repo.forks_count * 3, 15);
  if (!repo.fork) score += 20; // Original work bonus
  if (repo.has_issues) score += 5;
  if (repo.size > 50) score += 10; // Not an empty/tiny repo
  if (repo.topics && repo.topics.length > 0) score += 5;
  // Penalize clearly template/placeholder repos
  const badNames = ["test", "hello-world", "demo", "practice", "learning", "tutorial"];
  if (badNames.some((n) => repo.name.toLowerCase().includes(n))) score -= 15;
  return score;
}

/**
 * Main entry point — fetches everything needed for the AI pipeline.
 */
async function fetchGitHubData(profileUrl) {
  const username = extractUsername(profileUrl);

  const [profile, rawRepos] = await Promise.all([
    fetchUserProfile(username),
    fetchRepositories(username),
  ]);

  // Filter: no forks, not empty, quality score threshold
  const filtered = rawRepos.filter((r) => {
    if (r.fork) return false;
    if (r.size === 0) return false;
    if (r.archived) return false;
    if (qualityScore(r) < 10) return false;
    return true;
  });

  // Sort by a combined popularity + recency signal
  const sorted = filtered.sort((a, b) => {
    const scoreA =
      a.stargazers_count * 10 +
      a.forks_count * 5 +
      new Date(a.pushed_at).getTime() / 1e11;
    const scoreB =
      b.stargazers_count * 10 +
      b.forks_count * 5 +
      new Date(b.pushed_at).getTime() / 1e11;
    return scoreB - scoreA;
  });

  // Take top 12 to avoid insane API calls / context overflow
  const topRepos = sorted.slice(0, 12);

  // Fetch details in parallel (languages + README)
  const enriched = await Promise.all(
    topRepos.map(async (repo) => {
      const [languages, readme] = await Promise.all([
        fetchLanguages(username, repo.name),
        fetchReadme(username, repo.name),
      ]);

      const topLanguages = Object.entries(languages)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([lang]) => lang);

      return {
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description || "",
        htmlUrl: repo.html_url,
        homepage: repo.homepage || "",
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        watchers: repo.watchers_count,
        topics: repo.topics || [],
        primaryLanguage: repo.language || "",
        languages: topLanguages,
        languageBytes: languages,
        readme,
        pushedAt: repo.pushed_at,
        createdAt: repo.created_at,
        size: repo.size,
        openIssues: repo.open_issues_count,
        hasPages: repo.has_pages,
        license: repo.license?.name || "",
        qualityScore: qualityScore(repo),
      };
    })
  );

  return { profile, repos: enriched };
}

module.exports = { fetchGitHubData, extractUsername };
