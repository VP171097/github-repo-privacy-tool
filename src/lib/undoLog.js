// Undo log: remembers the previous state of everything a bulk run changed.
// Stored in sessionStorage only (cleared when the tab closes) because entries can contain
// file contents and PR descriptions of private repositories. No tokens are ever stored.
import * as api from '../services/githubApi.js';

const STORAGE_KEY = 'gh_suite_undo_log_v1';
const MAX_ENTRIES = 1000;

export function loadUndoLog(storage = globalThis.sessionStorage) {
  try {
    const raw = storage && storage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveUndoLog(entries, storage = globalThis.sessionStorage) {
  try {
    if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // storage full or unavailable: the in-memory log still works for this session
  }
}

export function clearUndoLog(storage = globalThis.sessionStorage) {
  try {
    if (storage) storage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Group log entries into batches, newest first. */
export function groupByBatch(entries) {
  const map = new Map();
  for (const entry of entries) {
    if (!map.has(entry.batchId)) {
      map.set(entry.batchId, { batchId: entry.batchId, actionName: entry.actionName, ts: entry.ts, entries: [] });
    }
    map.get(entry.batchId).entries.push(entry);
  }
  return [...map.values()].sort((a, b) => b.ts - a.ts);
}

export const UNDO_LABELS = {
  visibility: 'Restore previous visibility',
  archived: 'Restore previous archived state',
  features: 'Restore previous feature toggles',
  topics: 'Restore previous topics',
  protection: 'Restore previous branch protection',
  file: 'Restore previous file (or remove the new one)',
  collaborator: "Restore the user's previous access",
  prBody: 'Restore the original PR description',
  security: 'Restore previous security settings',
  renameBranch: 'Rename the branch back'
};

/**
 * Revert one log entry. Returns { patch } with fields to merge into the local repo state.
 */
export async function revertEntry(token, entry) {
  const { owner, name } = entry;
  const u = entry.undo;
  switch (u.type) {
    case 'visibility':
      await api.updateRepoVisibility(token, owner, name, u.isPrivate);
      return { patch: { isPrivate: u.isPrivate } };
    case 'archived':
      await api.updateRepoArchivedState(token, owner, name, u.archived);
      return { patch: { archived: u.archived } };
    case 'features':
      await api.updateRepoFeatures(token, owner, name, u.features);
      return { patch: { ...u.features } };
    case 'topics':
      await api.updateRepoTopics(token, owner, name, u.topics);
      return { patch: { topics: u.topics } };
    case 'protection':
      if (u.snapshot) await api.restoreBranchProtection(token, owner, name, u.branch, u.snapshot);
      else await api.deleteBranchProtection(token, owner, name, u.branch);
      return { patch: {} };
    case 'file': {
      if (u.existed) {
        await api.commitFileToRepo(token, owner, name, u.path, u.previousContent, `Restore ${u.path} via GitHub Power Suite`, u.branch);
      } else {
        const current = await api.getFile(token, owner, name, u.path, u.branch);
        if (current) await api.deleteFile(token, owner, name, u.path, current.sha, undefined, u.branch);
      }
      return { patch: {} };
    }
    case 'collaborator':
      if (u.previous) await api.addCollaborator(token, owner, name, u.username, u.previous);
      else await api.removeCollaborator(token, owner, name, u.username);
      return { patch: {} };
    case 'prBody':
      await api.updatePullRequestBody(token, owner, name, u.number, u.body);
      return { patch: {} };
    case 'security': {
      const p = u.prev;
      const patch = {};
      if (p.vulnAlerts !== undefined) await api.toggleVulnerabilityAlerts(token, owner, name, p.vulnAlerts);
      if (p.autoFixes !== undefined) await api.setAutomatedSecurityFixes(token, owner, name, p.autoFixes);
      if (p.secretScanning !== undefined || p.pushProtection !== undefined) {
        await api.updateSecurityAnalysis(token, owner, name, {
          secretScanning: p.secretScanning,
          pushProtection: p.pushProtection
        });
      }
      if (p.deleteBranchOnMerge !== undefined) await api.setDeleteBranchOnMerge(token, owner, name, p.deleteBranchOnMerge);
      return { patch };
    }
    case 'renameBranch':
      await api.renameBranch(token, owner, name, u.to, u.from);
      return { patch: { defaultBranch: u.from } };
    default:
      throw new Error(`Unknown undo type: ${u.type}`);
  }
}
