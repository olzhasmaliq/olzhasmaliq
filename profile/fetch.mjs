import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_DIR = path.join(ROOT, 'profile', 'data');
const OUT_PATH = path.join(DATA_DIR, 'github.json');

const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
const login = process.env.GITHUB_LOGIN || config.login;
const token = process.env.GITHUB_TOKEN || '';

await fs.mkdir(DATA_DIR, { recursive: true });

if (!token) {
  console.log('[fetch] No GITHUB_TOKEN set; writing fallback metadata.');
  await fs.writeFile(
    OUT_PATH,
    JSON.stringify({ login, live: false, languages: config.focusSplit }, null, 2)
  );
  process.exit(0);
}

const query = `
  query($login: String!) {
    user(login: $login) {
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
        nodes {
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node { name }
            }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
      }
    }
  }
`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': `${login}-profile-cards`,
  },
  body: JSON.stringify({ query, variables: { login } }),
});

const json = await res.json();
if (!res.ok || json.errors) {
  console.warn('[fetch] GraphQL warning:', JSON.stringify(json.errors || res.status));
  await fs.writeFile(
    OUT_PATH,
    JSON.stringify({ login, live: false, languages: config.focusSplit }, null, 2)
  );
  process.exit(0);
}

const repos = json.data.user.repositories.nodes;
const langBytes = new Map();
let stars = 0;
for (const r of repos) {
  stars += r.stargazerCount;
  for (const edge of r.languages.edges) {
    langBytes.set(edge.node.name, (langBytes.get(edge.node.name) || 0) + edge.size);
  }
}

const totalBytes = [...langBytes.values()].reduce((a, b) => a + b, 0) || 1;
const sorted = [...langBytes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
const languages = sorted.map(([name, size]) => ({
  name,
  percent: Math.max(1, Math.round((size / totalBytes) * 100)),
}));

const payload = {
  login,
  live: true,
  fetchedAt: new Date().toISOString(),
  stats: {
    commits: json.data.user.contributionsCollection.totalCommitContributions,
    prs: json.data.user.contributionsCollection.totalPullRequestContributions,
    issues: json.data.user.contributionsCollection.totalIssueContributions,
    stars,
    repos: repos.length,
  },
  languages: languages.length ? languages : config.focusSplit,
};

await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2));
console.log('[fetch] Wrote', OUT_PATH);
