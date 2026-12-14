// Result report helpers: CSV / JSON export and plain-language error hints.

const csvCell = (value) => {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function resultsToCsv(results) {
  const header = ['target', 'status', 'message', 'hint'];
  const rows = results.map((r) => [r.label, r.status, r.message || '', r.hint || ''].map(csvCell).join(','));
  return [header.join(','), ...rows].join('\n');
}

export function resultsToJson(run) {
  return JSON.stringify(
    {
      action: run.actionName,
      finishedAt: new Date(run.finishedAt || Date.now()).toISOString(),
      results: run.results.map(({ label, status, message, hint }) => ({ target: label, status, message, hint }))
    },
    null,
    2
  );
}

export function summarize(results) {
  return {
    success: results.filter((r) => r.status === 'success').length,
    failed: results.filter((r) => r.status === 'failed').length,
    skipped: results.filter((r) => r.status === 'skipped').length
  };
}

/** Turn a raw GitHub error into advice a user can act on. */
export function explainError(err) {
  const message = (err && err.message) || String(err);
  const status = err && err.status;
  if (/resource not accessible by personal access token/i.test(message)) {
    return 'Your fine-grained token is missing a permission for this action. Edit the token on GitHub and grant the repository permission named in the ⓘ for this tab (Administration, Contents, Workflows or Pull requests: read & write).';
  }
  if (/saml|sso/i.test(message)) {
    return 'This organization requires SSO. On GitHub open Settings -> Developer settings -> Tokens and click "Configure SSO" -> Authorize for the organization.';
  }
  if (/bad credentials/i.test(message) || status === 401) {
    return 'The token was rejected. It may be expired or revoked - generate a new one and reconnect.';
  }
  if (/rate limit/i.test(message)) {
    return 'GitHub rate limit reached. Wait for the reset time shown in the header, then use "Retry failed".';
  }
  if (/must have admin rights|admin access|need admin/i.test(message)) {
    return 'You need admin permission on this repository (or organization owner rights) for this action.';
  }
  if (/delete_repo/i.test(message)) {
    return 'Deleting repositories needs the delete_repo scope. Add it to your classic token and reconnect.';
  }
  if (/archived/i.test(message)) {
    return 'The repository is archived (read-only). Unarchive it first, then retry.';
  }
  if (/upgrade to github pro|not available for|advanced security|requires github/i.test(message)) {
    return 'This feature is not available for this repository plan (for example secret scanning on private repos needs GitHub Advanced Security).';
  }
  if (status === 404) {
    return 'Not found. Either it does not exist, or your token cannot see it (private repos need the "repo" scope / repository access).';
  }
  if (status === 403) {
    return 'Forbidden. Your token or role does not allow this action on this repository.';
  }
  if (status === 422) {
    return 'GitHub rejected the request as invalid for this repository (for example a branch name that already exists).';
  }
  return '';
}

export function downloadText(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
