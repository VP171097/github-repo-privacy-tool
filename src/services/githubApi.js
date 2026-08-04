/**
 * Service for interacting directly with GitHub REST API v3
 * Advanced Developer Power Suite Operations
 */

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * Standard fetch headers with token authentication
 */
function getHeaders(token) {
  return {
    'Accept': 'application/vnd.github.v3+json',
    'Authorization': `token ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

/**
 * UTF-8 Base64 Encoder helper for file uploads
 */
function utf8ToBase64(str) {
  return window.btoa(unescape(encodeURIComponent(str)));
}

/**
 * Validate token and retrieve user profile info
 */
export async function validateToken(token) {
  if (!token || !token.trim()) {
    throw new Error('Please enter a valid GitHub Personal Access Token.');
  }

  const response = await fetch(`${GITHUB_API_BASE}/user`, {
    headers: getHeaders(token)
  });

  const scopesHeader = response.headers.get('x-oauth-scopes') || '';
  const scopes = scopesHeader.split(',').map(s => s.trim()).filter(Boolean);

  if (response.status === 401) {
    throw new Error('Invalid token. Authentication failed (401 Unauthorized).');
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `GitHub API error (${response.status})`);
  }

  const userData = await response.json();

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
    scopes
  };
}

/**
 * Fetch all repositories accessible by the user with pagination
 */
export async function fetchAllRepositories(token, onProgress = null) {
  let allRepos = [];
  let page = 1;
  const perPage = 100;
  let hasMore = true;

  while (hasMore) {
    if (onProgress) {
      onProgress(`Fetching repositories page ${page}...`);
    }

    const url = `${GITHUB_API_BASE}/user/repos?per_page=${perPage}&page=${page}&affiliation=owner,collaborator,organization_member&sort=updated`;
    const response = await fetch(url, {
      headers: getHeaders(token)
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to fetch repositories on page ${page}`);
    }

    const repos = await response.json();
    if (!Array.isArray(repos) || repos.length === 0) {
      hasMore = false;
    } else {
      const mapped = repos.map(repo => ({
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
        homepage: repo.homepage
      }));

      allRepos = [...allRepos, ...mapped];
      if (repos.length < perPage) {
        hasMore = false;
      } else {
        page++;
      }
    }
  }

  return allRepos;
}

/**
 * 1. VISIBILITY & LIFECYCLE
 */

// Update repo visibility (Public / Private)
export async function updateRepoVisibility(token, owner, repoName, makePrivate = true) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: { ...getHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ private: makePrivate })
  });

  const resData = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(resData.message || `Failed to update visibility for ${owner}/${repoName}`);
  }
  return resData;
}

// Archive or Unarchive repository
export async function updateRepoArchivedState(token, owner, repoName, archive = true) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: { ...getHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ archived: archive })
  });

  const resData = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(resData.message || `Failed to ${archive ? 'archive' : 'unarchive'} ${owner}/${repoName}`);
  }
  return resData;
}

// Delete repository
export async function deleteRepository(token, owner, repoName) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: getHeaders(token)
  });

  if (!response.ok && response.status !== 204) {
    const resData = await response.json().catch(() => ({}));
    throw new Error(resData.message || `Failed to delete ${owner}/${repoName}`);
  }
  return true;
}

/**
 * 2. FEATURE TOGGLES (Issues, Wiki, Projects, Discussions)
 */
export async function updateRepoFeatures(token, owner, repoName, featureSettings) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: { ...getHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      has_issues: featureSettings.hasIssues,
      has_wiki: featureSettings.hasWiki,
      has_projects: featureSettings.hasProjects,
      has_discussions: featureSettings.hasDiscussions
    })
  });

  const resData = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(resData.message || `Failed to update features for ${owner}/${repoName}`);
  }
  return resData;
}

/**
 * 3. BRANCH PROTECTION RULES
 */
export async function setBranchProtection(token, owner, repoName, branch = 'main', settings = {}) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}/branches/${branch}/protection`;

  const payload = {
    required_status_checks: settings.requireStatusChecks
      ? { strict: true, contexts: [] }
      : null,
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

  const response = await fetch(url, {
    method: 'PUT',
    headers: { ...getHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const resData = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(resData.message || `Failed branch protection on ${owner}/${repoName} (${branch})`);
  }
  return resData;
}

/**
 * 4. WORKFLOW & FILE INJECTOR (Inject .yml or commit standard files)
 */
export async function commitFileToRepo(token, owner, repoName, filePath, fileContent, commitMessage, defaultBranch = 'main') {
  const getFileUrl = `${GITHUB_API_BASE}/repos/${owner}/${repoName}/contents/${filePath}`;
  
  // Check if file already exists to get SHA
  let existingSha = null;
  const getRes = await fetch(getFileUrl, {
    headers: getHeaders(token)
  });
  
  if (getRes.ok) {
    const fileInfo = await getRes.json();
    existingSha = fileInfo.sha;
  }

  const payload = {
    message: commitMessage || `Add/Update ${filePath} via GitHub Manager`,
    content: utf8ToBase64(fileContent),
    branch: defaultBranch
  };

  if (existingSha) {
    payload.sha = existingSha;
  }

  const putResponse = await fetch(getFileUrl, {
    method: 'PUT',
    headers: { ...getHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const putData = await putResponse.json().catch(() => ({}));
  if (!putResponse.ok) {
    throw new Error(putData.message || `Failed to commit ${filePath} to ${owner}/${repoName}`);
  }
  return putData;
}

/**
 * 5. TOPICS / TAGS MANAGEMENT
 */
export async function updateRepoTopics(token, owner, repoName, topicsArray) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}/topics`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      ...getHeaders(token),
      'Accept': 'application/vnd.github.mercy-preview+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ names: topicsArray })
  });

  const resData = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(resData.message || `Failed to update topics for ${owner}/${repoName}`);
  }
  return resData;
}

/**
 * 6. COLLABORATORS & ACCESS CONTROL
 */
export async function addCollaborator(token, owner, repoName, username, permission = 'push') {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}/collaborators/${username}`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: { ...getHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ permission }) // 'pull', 'push', 'admin', 'maintain', 'triage'
  });

  const resData = await response.json().catch(() => ({}));
  if (!response.ok && response.status !== 201 && response.status !== 204) {
    throw new Error(resData.message || `Failed to invite @${username} to ${owner}/${repoName}`);
  }
  return true;
}

export async function removeCollaborator(token, owner, repoName, username) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}/collaborators/${username}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: getHeaders(token)
  });

  if (!response.ok && response.status !== 204) {
    const resData = await response.json().catch(() => ({}));
    throw new Error(resData.message || `Failed to remove @${username} from ${owner}/${repoName}`);
  }
  return true;
}

/**
 * 7. SECURITY & VULNERABILITY ALERTS (DEPENDABOT)
 */
export async function toggleVulnerabilityAlerts(token, owner, repoName, enable = true) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}/vulnerability-alerts`;
  const response = await fetch(url, {
    method: enable ? 'PUT' : 'DELETE',
    headers: getHeaders(token)
  });

  if (!response.ok && response.status !== 204) {
    const resData = await response.json().catch(() => ({}));
    throw new Error(resData.message || `Failed to ${enable ? 'enable' : 'disable'} security alerts on ${owner}/${repoName}`);
  }
  return true;
}
