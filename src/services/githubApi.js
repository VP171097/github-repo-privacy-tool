/**
 * Service for talking directly to the GitHub REST API from the browser.
 * Every call goes through ghFetch (rate-limit aware, see http.js).
 */
import { GITHUB_API_BASE, GitHubError, ghFetch } from './http.js';

export { GitHubError, getRateLimit, subscribeRateLimit } from './http.js';

function getHeaders(token, extra = {}) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
    ...extra
  };
}

/** Encode each segment of a path (keeps the slashes). */
const encPath = (path) => path.split('/').map(encodeURIComponent).join('/');

export function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return globalThis.btoa(binary);
}

export function base64ToUtf8(b64) {
  const binary = globalThis.atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * Low level request helper. Throws GitHubError on failure unless the status is
 * listed in `allow` (then the caller inspects `status`).
 */
async function api(token, path, { method = 'GET', body, allow = [], error, headers } = {}) {
  const res = await ghFetch(`${GITHUB_API_BASE}${path}`, {
    method,
    headers: getHeaders(token, {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    }),
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !allow.includes(res.status)) {
    throw new GitHubError(data.message || error || `GitHub API error (${res.status})`, res.status, data);
  }
  return { status: res.status, data, headers: res.headers };
}

/**
 * Validate token and retrieve user profile info + classic-token scopes.
 */
export async function validateToken(token) {
  if (!token || !token.trim()) {
    throw new Error('Please enter a valid GitHub Personal Access Token.');
  }

  const res = await ghFetch(`${GITHUB_API_BASE}/user`, { headers: getHeaders(token) });
  const scopesHeader = res.headers.get('x-oauth-scopes');
  const scopes = (scopesHeader || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (res.status === 401) {
    throw new Error('Invalid token. Authentication failed (401 Unauthorized).');
  }
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || `GitHub API error (${res.status})`);
  }

  const userData = await res.json();
  return {
    user: {
      login: userData.login,
      name: userData.name || userData.login,
      avatarUrl: userData.avatar_url,
      htmlUrl: userData.html_url,
      publicRepos: userData.public_repos,
      totalPrivateRepos: userData.total_private_repos || 0,
      bio: userData.bio
    },
    scopes,
    // Fine-grained tokens do not send the x-oauth-scopes header at all.
    tokenType: scopesHeader === null ? 'fine-grained' : 'classic'
  };
}

function mapRepo(repo) {
  return {
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    owner: repo.owner.login,
    ownerAvatar: repo.owner.avatar_url,
    ownerType: repo.owner.type,
    isPrivate: repo.private,
    isFork: repo.fork,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    language: repo.language,
    updatedAt: repo.updated_at,
    pushedAt: repo.pushed_at,
    htmlUrl: repo.html_url,
    description: repo.description,
    defaultBranch: repo.default_branch || 'main',
    archived: repo.archived,
    size: repo.size,
    hasIssues: repo.has_issues,
    hasProjects: repo.has_projects,
    hasWiki: repo.has_wiki,
    hasDiscussions: repo.has_discussions,
    topics: repo.topics || [],
    homepage: repo.homepage,
    license: repo.license ? repo.license.spdx_id || repo.license.name : null,
    openIssues: repo.open_issues_count,
    permissions: repo.permissions || null
  };
}

/**
 * Fetch all repositories accessible by the user with pagination
 */
export async function fetchAllRepositories(token, onProgress = null) {
  const all = [];
  const perPage = 100;
  for (let page = 1; ; page++) {
    if (onProgress) onProgress(`Fetching repositories page ${page}...`);
    const { data: repos } = await api(
      token,
      `/user/repos?per_page=${perPage}&page=${page}&affiliation=owner,collaborator,organization_member&sort=updated`,
      { error: `Failed to fetch repositories on page ${page}` }
    );
    if (!Array.isArray(repos) || repos.length === 0) break;
    all.push(...repos.map(mapRepo));
    if (repos.length < perPage) break;
  }
  return all;
}

/** Full details of one repo (used to capture "before" state for the undo log). */
export async function getRepo(token, owner, repoName) {
  const { data } = await api(token, `/repos/${owner}/${repoName}`, {
    error: `Failed to read ${owner}/${repoName}`
  });
  return data;
}

async function patchRepo(token, owner, repoName, body, error) {
  const { data } = await api(token, `/repos/${owner}/${repoName}`, { method: 'PATCH', body, error });
  return data;
}

/**
 * 1. VISIBILITY & LIFECYCLE
 */
export function updateRepoVisibility(token, owner, repoName, makePrivate = true) {
  return patchRepo(token, owner, repoName, { private: makePrivate }, `Failed to update visibility for ${owner}/${repoName}`);
}

export function updateRepoArchivedState(token, owner, repoName, archive = true) {
  return patchRepo(token, owner, repoName, { archived: archive }, `Failed to ${archive ? 'archive' : 'unarchive'} ${owner}/${repoName}`);
}

export async function deleteRepository(token, owner, repoName) {
  await api(token, `/repos/${owner}/${repoName}`, { method: 'DELETE', error: `Failed to delete ${owner}/${repoName}` });
  return true;
}

/**
 * 2. FEATURE TOGGLES (Issues, Wiki, Projects, Discussions)
 */
export function updateRepoFeatures(token, owner, repoName, featureSettings) {
  return patchRepo(
    token,
    owner,
    repoName,
    {
      has_issues: featureSettings.hasIssues,
      has_wiki: featureSettings.hasWiki,
      has_projects: featureSettings.hasProjects,
      has_discussions: featureSettings.hasDiscussions
    },
    `Failed to update features for ${owner}/${repoName}`
  );
}

/** Auto-delete head branches after a PR is merged. */
export function setDeleteBranchOnMerge(token, owner, repoName, enable) {
  return patchRepo(token, owner, repoName, { delete_branch_on_merge: enable }, `Failed to update branch cleanup on ${owner}/${repoName}`);
}

/**
 * 3. BRANCH PROTECTION RULES
 */
export async function setBranchProtection(token, owner, repoName, branch = 'main', settings = {}) {
  const payload = {
    required_status_checks: settings.requireStatusChecks ? { strict: true, contexts: [] } : null,
    enforce_admins: settings.enforceAdmins || false,
    required_pull_request_reviews: settings.requirePR
      ? {
          dismiss_stale_reviews: true,
          require_code_owner_reviews: false,
          required_approving_review_count: settings.prApprovalsCount || 1
        }
      : null,
    restrictions: null,
    allow_force_pushes: !settings.blockForcePushes,
    allow_deletions: !settings.blockDeletions
  };
  const { data } = await api(token, `/repos/${owner}/${repoName}/branches/${encPath(branch)}/protection`, {
    method: 'PUT',
    body: payload,
    error: `Failed branch protection on ${owner}/${repoName} (${branch})`
  });
  return data;
}

/** Current protection of a branch, or null when it has none. */
export async function getBranchProtection(token, owner, repoName, branch) {
  const { status, data } = await api(token, `/repos/${owner}/${repoName}/branches/${encPath(branch)}/protection`, {
    allow: [404],
    error: `Failed to read branch protection on ${owner}/${repoName}`
  });
  if (status === 404) {
    if (/not protected/i.test(data.message || '')) return null;
    // 404 can also mean "no access"; only treat the explicit message as "unprotected".
    throw new GitHubError(data.message || 'Branch protection not accessible', 404, data);
  }
  return data;
}

export async function deleteBranchProtection(token, owner, repoName, branch) {
  await api(token, `/repos/${owner}/${repoName}/branches/${encPath(branch)}/protection`, {
    method: 'DELETE',
    allow: [404],
    error: `Failed to remove branch protection on ${owner}/${repoName}`
  });
  return true;
}

/** Convert a GET protection response into the shape PUT expects. */
export function protectionToPayload(p) {
  const flag = (v) => !!(v && (typeof v === 'object' ? v.enabled : v));
  const reviews = p.required_pull_request_reviews;
  const restrictions = p.restrictions;
  return {
    required_status_checks: p.required_status_checks
      ? {
          strict: !!p.required_status_checks.strict,
          contexts: p.required_status_checks.contexts || []
        }
      : null,
    enforce_admins: flag(p.enforce_admins),
    required_pull_request_reviews: reviews
      ? {
          dismiss_stale_reviews: !!reviews.dismiss_stale_reviews,
          require_code_owner_reviews: !!reviews.require_code_owner_reviews,
          required_approving_review_count: reviews.required_approving_review_count || 1,
          require_last_push_approval: !!reviews.require_last_push_approval
        }
      : null,
    restrictions: restrictions
      ? {
          users: (restrictions.users || []).map((u) => u.login),
          teams: (restrictions.teams || []).map((t) => t.slug),
          apps: (restrictions.apps || []).map((a) => a.slug)
        }
      : null,
    required_linear_history: flag(p.required_linear_history),
    allow_force_pushes: flag(p.allow_force_pushes),
    allow_deletions: flag(p.allow_deletions),
    block_creations: flag(p.block_creations),
    required_conversation_resolution: flag(p.required_conversation_resolution)
  };
}

export async function restoreBranchProtection(token, owner, repoName, branch, snapshot) {
  const { data } = await api(token, `/repos/${owner}/${repoName}/branches/${encPath(branch)}/protection`, {
    method: 'PUT',
    body: protectionToPayload(snapshot),
    error: `Failed to restore branch protection on ${owner}/${repoName}`
  });
  return data;
}

export async function renameBranch(token, owner, repoName, branch, newName) {
  const { data } = await api(token, `/repos/${owner}/${repoName}/branches/${encPath(branch)}/rename`, {
    method: 'POST',
    body: { new_name: newName },
    error: `Failed to rename ${branch} on ${owner}/${repoName}`
  });
  return data;
}

/**
 * 4. FILE & WORKFLOW INJECTOR
 */

/** Read a file from the repo; null when it does not exist. */
export async function getFile(token, owner, repoName, filePath, ref) {
  const query = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  const { status, data } = await api(token, `/repos/${owner}/${repoName}/contents/${encPath(filePath)}${query}`, {
    allow: [404]
  });
  if (status === 404 || Array.isArray(data) || !data.sha) return null;
  return { sha: data.sha, content: data.content ? base64ToUtf8(data.content) : '' };
}

/**
 * Create or update a file. Returns details about the previous state so it can be undone.
 * With overwrite=false an existing file is left alone and { skipped: true } is returned.
 */
export async function commitFileToRepo(
  token,
  owner,
  repoName,
  filePath,
  fileContent,
  commitMessage,
  defaultBranch = 'main',
  { overwrite = true } = {}
) {
  const existing = await getFile(token, owner, repoName, filePath, defaultBranch);
  if (existing && !overwrite) {
    return { skipped: true, reason: 'File already exists' };
  }

  const payload = {
    message: commitMessage || `Add/Update ${filePath} via GitHub Power Suite`,
    content: utf8ToBase64(fileContent),
    branch: defaultBranch
  };
  if (existing) payload.sha = existing.sha;

  const { data } = await api(token, `/repos/${owner}/${repoName}/contents/${encPath(filePath)}`, {
    method: 'PUT',
    body: payload,
    error: `Failed to commit ${filePath} to ${owner}/${repoName}`
  });
  return {
    skipped: false,
    existed: !!existing,
    previousContent: existing ? existing.content : null,
    newSha: data.content ? data.content.sha : null,
    branch: defaultBranch,
    path: filePath
  };
}

export async function deleteFile(token, owner, repoName, filePath, sha, message, branch) {
  await api(token, `/repos/${owner}/${repoName}/contents/${encPath(filePath)}`, {
    method: 'DELETE',
    body: { message: message || `Remove ${filePath} via GitHub Power Suite`, sha, branch },
    error: `Failed to delete ${filePath} on ${owner}/${repoName}`
  });
  return true;
}

/** Names of the workflow files in .github/workflows ([] when the folder is missing). */
export async function listWorkflowFiles(token, owner, repoName) {
  const { status, data } = await api(token, `/repos/${owner}/${repoName}/contents/.github/workflows`, { allow: [404] });
  if (status === 404 || !Array.isArray(data)) return [];
  return data.filter((f) => /\.ya?ml$/i.test(f.name)).map((f) => f.name);
}

/**
 * 5. TOPICS / TAGS MANAGEMENT
 */
export async function updateRepoTopics(token, owner, repoName, topicsArray) {
  const { data } = await api(token, `/repos/${owner}/${repoName}/topics`, {
    method: 'PUT',
    body: { names: topicsArray },
    error: `Failed to update topics for ${owner}/${repoName}`
  });
  return data;
}

/**
 * 6. COLLABORATORS & ACCESS CONTROL
 */
export async function addCollaborator(token, owner, repoName, username, permission = 'push') {
  await api(token, `/repos/${owner}/${repoName}/collaborators/${encodeURIComponent(username)}`, {
    method: 'PUT',
    body: { permission }, // 'pull', 'push', 'admin', 'maintain', 'triage'
    error: `Failed to invite @${username} to ${owner}/${repoName}`
  });
  return true;
}

export async function removeCollaborator(token, owner, repoName, username) {
  await api(token, `/repos/${owner}/${repoName}/collaborators/${encodeURIComponent(username)}`, {
    method: 'DELETE',
    error: `Failed to remove @${username} from ${owner}/${repoName}`
  });
  return true;
}

/** Current role of a user on a repo ('pull'|'triage'|'push'|'maintain'|'admin'), or null. */
export async function getCollaboratorPermission(token, owner, repoName, username) {
  const { status, data } = await api(token, `/repos/${owner}/${repoName}/collaborators/${encodeURIComponent(username)}/permission`, {
    allow: [404]
  });
  if (status === 404) return null;
  const role = data.role_name;
  if (['triage', 'maintain', 'admin'].includes(role)) return role;
  const map = { admin: 'admin', write: 'push', read: 'pull' };
  return map[data.permission] || null;
}

/**
 * 7. SECURITY (Dependabot, secret scanning)
 */
export async function toggleVulnerabilityAlerts(token, owner, repoName, enable = true) {
  await api(token, `/repos/${owner}/${repoName}/vulnerability-alerts`, {
    method: enable ? 'PUT' : 'DELETE',
    error: `Failed to ${enable ? 'enable' : 'disable'} vulnerability alerts on ${owner}/${repoName}`
  });
  return true;
}

export async function getVulnerabilityAlerts(token, owner, repoName) {
  const { status } = await api(token, `/repos/${owner}/${repoName}/vulnerability-alerts`, { allow: [404] });
  return status === 204;
}

export async function setAutomatedSecurityFixes(token, owner, repoName, enable = true) {
  await api(token, `/repos/${owner}/${repoName}/automated-security-fixes`, {
    method: enable ? 'PUT' : 'DELETE',
    error: `Failed to ${enable ? 'enable' : 'disable'} Dependabot security updates on ${owner}/${repoName}`
  });
  return true;
}

export async function getAutomatedSecurityFixes(token, owner, repoName) {
  const { status, data } = await api(token, `/repos/${owner}/${repoName}/automated-security-fixes`, { allow: [404] });
  return status === 200 && !!data.enabled;
}

/** Enable/disable secret scanning and/or push protection (pass undefined to leave unchanged). */
export async function updateSecurityAnalysis(token, owner, repoName, { secretScanning, pushProtection }) {
  const status = (on) => ({ status: on ? 'enabled' : 'disabled' });
  const security = {};
  if (secretScanning !== undefined) security.secret_scanning = status(secretScanning);
  if (pushProtection !== undefined) security.secret_scanning_push_protection = status(pushProtection);
  return patchRepo(token, owner, repoName, { security_and_analysis: security }, `Failed to update secret scanning on ${owner}/${repoName}`);
}

/**
 * 8. PULL REQUEST DESCRIPTIONS (open, closed and merged)
 */
export async function fetchPullRequests(token, owner, repoName, state = 'all') {
  const perPage = 100;
  const all = [];
  for (let page = 1; ; page++) {
    const { data: prs } = await api(
      token,
      `/repos/${owner}/${repoName}/pulls?state=${state}&per_page=${perPage}&page=${page}&sort=updated&direction=desc`,
      { error: `Failed to list pull requests for ${owner}/${repoName}` }
    );
    if (!Array.isArray(prs) || prs.length === 0) break;
    for (const pr of prs) {
      all.push({
        id: pr.id,
        number: pr.number,
        title: pr.title,
        body: pr.body || '',
        state: pr.merged_at ? 'merged' : pr.state, // open | closed | merged
        htmlUrl: pr.html_url,
        author: pr.user ? pr.user.login : 'unknown',
        updatedAt: pr.updated_at,
        owner,
        repo: repoName,
        repoFullName: `${owner}/${repoName}`
      });
    }
    if (prs.length < perPage) break;
  }
  return all;
}

export async function updatePullRequestBody(token, owner, repoName, number, body) {
  const { data } = await api(token, `/repos/${owner}/${repoName}/pulls/${number}`, {
    method: 'PATCH',
    body: { body },
    error: `Failed to update ${owner}/${repoName}#${number}`
  });
  return data;
}
