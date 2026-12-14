import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockGithub } from '../demo/mockGithub.js';
import { configureHttp } from '../services/http.js';
import * as api from '../services/githubApi.js';
import { revertEntry } from '../lib/undoLog.js';
import { AUDIT_CHECKS, auditAll } from '../lib/audit.js';
import { explainError, resultsToCsv, summarize } from '../lib/report.js';
import { checkTabScopes } from '../lib/scopes.js';
import { fillTemplate } from '../lib/templates.js';

const T = 'token';
let mock;
beforeEach(() => {
  mock = createMockGithub({ latencyMs: 0 });
  vi.stubGlobal('fetch', mock.fetch);
  configureHttp({ mutationGapMs: 0, sleep: async () => {}, maxRetries: 0 });
});

describe('API layer against the mock GitHub', () => {
  it('validates the token and lists repositories', async () => {
    const info = await api.validateToken(T);
    expect(info.tokenType).toBe('classic');
    expect(info.scopes).toContain('repo');
    const repos = await api.fetchAllRepositories(T);
    expect(repos.length).toBe(10);
    expect(repos[0]).toHaveProperty('pushedAt');
  });

  it('visibility change can be undone', async () => {
    await api.updateRepoVisibility(T, 'demo-user', 'portfolio-site', true);
    expect(mock.repos[0].private).toBe(true);
    await revertEntry(T, { owner: 'demo-user', name: 'portfolio-site', undo: { type: 'visibility', isPrivate: false } });
    expect(mock.repos[0].private).toBe(false);
  });

  it('file commit: skips existing when overwrite is off, and undo removes a new file', async () => {
    const skipped = await api.commitFileToRepo(T, 'demo-user', 'portfolio-site', '.github/workflows/ci.yml', 'x', 'm', 'main', {
      overwrite: false
    });
    expect(skipped.skipped).toBe(true);

    const created = await api.commitFileToRepo(T, 'demo-user', 'dotfiles', 'SECURITY.md', 'hello', 'm', 'main');
    expect(created.existed).toBe(false);
    expect(mock.files['demo-user/dotfiles:SECURITY.md'].content).toBe('hello');
    await revertEntry(T, {
      owner: 'demo-user',
      name: 'dotfiles',
      undo: { type: 'file', path: 'SECURITY.md', branch: 'main', existed: false }
    });
    expect(mock.files['demo-user/dotfiles:SECURITY.md']).toBeUndefined();
  });

  it('file commit: overwriting keeps the old content for undo and restores it', async () => {
    const out = await api.commitFileToRepo(T, 'demo-user', 'portfolio-site', '.github/workflows/ci.yml', 'new', 'm', 'main');
    expect(out.existed).toBe(true);
    expect(out.previousContent).toBe('name: CI\n');
    await revertEntry(T, {
      owner: 'demo-user',
      name: 'portfolio-site',
      undo: { type: 'file', path: out.path, branch: 'main', existed: true, previousContent: out.previousContent }
    });
    expect(mock.files['demo-user/portfolio-site:.github/workflows/ci.yml'].content).toBe('name: CI\n');
  });

  it('branch protection round-trips through undo (snapshot and none)', async () => {
    const before = await api.getBranchProtection(T, 'demo-user', 'portfolio-site', 'main');
    await api.setBranchProtection(T, 'demo-user', 'portfolio-site', 'main', {
      requirePR: false,
      blockForcePushes: false,
      blockDeletions: false
    });
    await revertEntry(T, { owner: 'demo-user', name: 'portfolio-site', undo: { type: 'protection', branch: 'main', snapshot: before } });
    const after = await api.getBranchProtection(T, 'demo-user', 'portfolio-site', 'main');
    expect(after.required_pull_request_reviews.required_approving_review_count).toBe(2);
    expect(after.allow_force_pushes.enabled).toBe(false);

    expect(await api.getBranchProtection(T, 'demo-user', 'dotfiles', 'main')).toBeNull();
    await api.setBranchProtection(T, 'demo-user', 'dotfiles', 'main', { requirePR: true });
    await revertEntry(T, { owner: 'demo-user', name: 'dotfiles', undo: { type: 'protection', branch: 'main', snapshot: null } });
    expect(await api.getBranchProtection(T, 'demo-user', 'dotfiles', 'main')).toBeNull();
  });

  it('security settings and default branch rename can be reverted', async () => {
    await api.toggleVulnerabilityAlerts(T, 'demo-user', 'dotfiles', true);
    expect(await api.getVulnerabilityAlerts(T, 'demo-user', 'dotfiles')).toBe(true);
    await revertEntry(T, { owner: 'demo-user', name: 'dotfiles', undo: { type: 'security', prev: { vulnAlerts: false } } });
    expect(await api.getVulnerabilityAlerts(T, 'demo-user', 'dotfiles')).toBe(false);

    await api.renameBranch(T, 'demo-user', 'etl-pipelines', 'master', 'main');
    expect(mock.repos[1].default_branch).toBe('main');
    await revertEntry(T, { owner: 'demo-user', name: 'etl-pipelines', undo: { type: 'renameBranch', from: 'master', to: 'main' } });
    expect(mock.repos[1].default_branch).toBe('master');
  });

  it('collaborator permission is captured and restored', async () => {
    expect(await api.getCollaboratorPermission(T, 'demo-user', 'dotfiles', 'octocat')).toBeNull();
    await api.addCollaborator(T, 'demo-user', 'dotfiles', 'octocat', 'push');
    expect(await api.getCollaboratorPermission(T, 'demo-user', 'dotfiles', 'octocat')).toBe('push');
    await revertEntry(T, { owner: 'demo-user', name: 'dotfiles', undo: { type: 'collaborator', username: 'octocat', previous: null } });
    expect(await api.getCollaboratorPermission(T, 'demo-user', 'dotfiles', 'octocat')).toBeNull();
  });

  it('edits PR descriptions including closed and merged ones, and restores them', async () => {
    const prs = await api.fetchPullRequests(T, 'demo-user', 'portfolio-site', 'all');
    expect(prs.map((p) => p.state).sort()).toEqual(['closed', 'merged', 'open', 'open']);
    const merged = prs.find((p) => p.state === 'merged');
    await api.updatePullRequestBody(T, 'demo-user', 'portfolio-site', merged.number, 'new body');
    expect(mock.pulls['demo-user/portfolio-site'][0].body).toBe('new body');
    await revertEntry(T, {
      owner: 'demo-user',
      name: 'portfolio-site',
      undo: { type: 'prBody', number: merged.number, body: merged.body }
    });
    expect(mock.pulls['demo-user/portfolio-site'][0].body).toBe(merged.body);
  });

  it('read-only (archived) repositories reject changes', async () => {
    await expect(api.updateRepoFeatures(T, 'demo-user', 'archived-poc', { hasIssues: false })).rejects.toThrow(/archived/i);
  });

  it('surfaces GitHub errors with status and a hint', async () => {
    let error;
    try {
      await api.updateRepoVisibility(T, 'demo-user', 'legacy-billing', false);
    } catch (e) {
      error = e;
    }
    expect(error.status).toBe(403);
    expect(explainError(error)).toMatch(/fine-grained token/i);
    await api.updateRepoVisibility(T, 'demo-user', 'legacy-billing', false); // works on the second try
  });
});

describe('helpers', () => {
  it('audits repositories', () => {
    const repos = [
      { id: 1, archived: false, isPrivate: false, license: null, description: '', topics: [], pushedAt: '2020-01-01T00:00:00Z' },
      { id: 2, archived: true, isPrivate: false, license: null, description: '', topics: [] },
      { id: 3, archived: false, isPrivate: true, license: 'MIT', description: 'ok', topics: ['a'], pushedAt: new Date().toISOString() }
    ];
    const { byIssue } = auditAll(repos, { 3: { protected: false, hasCI: true } }, { staleDays: 365 });
    expect(byIssue.noLicense).toEqual([1]);
    expect(byIssue.publicNoDescription).toEqual([1]);
    expect(byIssue.stale).toEqual([1]);
    expect(byIssue.noProtection).toEqual([3]);
    expect(byIssue.noCI).toEqual([]);
    expect(Object.keys(byIssue)).toEqual(Object.keys(AUDIT_CHECKS));
  });

  it('checks token scopes per tab', () => {
    expect(checkTabScopes('workflows', { tokenType: 'classic', scopes: ['repo'] }).missing).toEqual(['workflow']);
    expect(checkTabScopes('workflows', { tokenType: 'classic', scopes: ['repo', 'workflow'] }).missing).toEqual([]);
    expect(checkTabScopes('files', { tokenType: 'fine-grained', scopes: [] }).verified).toBe(false);
  });

  it('exports results as CSV and counts them', () => {
    const results = [
      { label: 'a/b', status: 'success', message: '' },
      { label: 'a/c', status: 'failed', message: 'bad, "thing"', hint: 'fix it' },
      { label: 'a/d', status: 'skipped', message: 'already' }
    ];
    expect(summarize(results)).toEqual({ success: 1, failed: 1, skipped: 1 });
    expect(resultsToCsv(results)).toContain('"bad, ""thing"""');
  });

  it('fills template placeholders per repo', () => {
    expect(fillTemplate('{{OWNER}}/{{REPO}} {{YEAR}}', { owner: 'o', name: 'r' })).toBe(`o/r ${new Date().getFullYear()}`);
  });
});
