// Audit checks for the repository health dashboard.

export const AUDIT_CHECKS = {
  noLicense: { label: 'No license', deep: false, hint: 'Add a LICENSE file in the License & Files tab.' },
  noDescription: { label: 'No description', deep: false, hint: 'Add a short description on GitHub so people know what the repo is.' },
  publicNoDescription: { label: 'Public without description', deep: false, hint: 'Public repos should explain themselves.' },
  noTopics: { label: 'No topics', deep: false, hint: 'Add topics in the Topics & Tags tab.' },
  stale: { label: 'Stale (no recent push)', deep: false, hint: 'Consider archiving it in the Visibility & Archival tab.' },
  noProtection: { label: 'Default branch unprotected', deep: true, hint: 'Apply rules in the Branch Protection tab.' },
  noCI: { label: 'No CI workflow', deep: true, hint: 'Inject a workflow in the Actions Workflow Injector tab.' }
};

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Issue ids found for one repository. deep = { protected, hasCI } (undefined until checked). */
export function auditRepo(repo, deep, { staleDays = 365, now = Date.now() } = {}) {
  const issues = [];
  if (!repo.license) issues.push('noLicense');
  if (!repo.description) {
    issues.push('noDescription');
    if (!repo.isPrivate) issues.push('publicNoDescription');
  }
  if (!repo.topics || repo.topics.length === 0) issues.push('noTopics');
  if (repo.pushedAt && now - new Date(repo.pushedAt).getTime() > staleDays * DAY_MS) issues.push('stale');
  if (deep) {
    if (deep.protected === false) issues.push('noProtection');
    if (deep.hasCI === false) issues.push('noCI');
  }
  return issues;
}

/** Map of issue id -> list of repo ids. Archived repos are skipped (read-only by design). */
export function auditAll(repos, deepData, options) {
  const result = Object.fromEntries(Object.keys(AUDIT_CHECKS).map((id) => [id, []]));
  const perRepo = new Map();
  for (const repo of repos) {
    if (repo.archived) continue;
    const issues = auditRepo(repo, deepData[repo.id], options);
    perRepo.set(repo.id, issues);
    for (const id of issues) result[id].push(repo.id);
  }
  return { byIssue: result, perRepo };
}
