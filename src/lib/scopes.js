// What each tab needs from the Personal Access Token.

export const TAB_REQUIREMENTS = {
  visibility: {
    classic: ['repo'],
    fine: 'Administration: read & write',
    note: 'Deleting repositories also needs the delete_repo scope.'
  },
  protection: { classic: ['repo'], fine: 'Administration: read & write' },
  workflows: { classic: ['repo', 'workflow'], fine: 'Contents: read & write, Workflows: read & write' },
  security: { classic: ['repo'], fine: 'Administration: read & write (secret scanning also needs Secret scanning alerts: read & write)' },
  features: { classic: ['repo'], fine: 'Administration: read & write' },
  topics: { classic: ['repo'], fine: 'Administration: read & write' },
  collaborators: { classic: ['repo'], fine: 'Administration: read & write' },
  files: { classic: ['repo'], fine: 'Contents: read & write' },
  prs: { classic: ['repo'], fine: 'Pull requests: read & write' },
  audit: { classic: ['repo'], fine: 'Administration: read, Contents: read' }
};

/**
 * Compare the token with a tab's needs.
 * Returns { type, missing: [], extraMissing: [], fine, note, verified }.
 */
export function checkTabScopes(tabId, tokenInfo) {
  const need = TAB_REQUIREMENTS[tabId];
  if (!need || !tokenInfo) return null;
  if (tokenInfo.tokenType === 'fine-grained') {
    return { type: 'fine-grained', verified: false, missing: [], fine: need.fine, note: need.note };
  }
  const have = new Set(tokenInfo.scopes);
  const missing = need.classic.filter((s) => !have.has(s));
  return { type: 'classic', verified: true, missing, fine: need.fine, note: need.note, deleteRepo: have.has('delete_repo') };
}
