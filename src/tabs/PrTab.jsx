import { useMemo, useState } from 'react';
import { CheckSquare, ExternalLink, FileText, GitPullRequest, RefreshCw } from 'lucide-react';
import { Btn, Check, Field, PanelHeader } from '../components/ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { applyEdit, buildPattern, countMatches } from '../lib/prEdit.js';
import { downloadText } from '../lib/report.js';
import { fetchPullRequests, updatePullRequestBody } from '../services/githubApi.js';

const prKey = (pr) => `${pr.repoFullName}#${pr.number}`;

export default function PrTab() {
  const { token, view, batch, addLog } = useSuite();
  const [stateFilter, setStateFilter] = useState('all');
  const [prList, setPrList] = useState([]);
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [tidy, setTidy] = useState(true);
  const [onlyMatching, setOnlyMatching] = useState(true);
  const sel = view.selectedRepos;

  const pattern = useMemo(() => buildPattern({ find, useRegex, caseSensitive }), [find, useRegex, caseSensitive]);

  const rows = useMemo(
    () =>
      prList
        .map((pr) => {
          const newBody = applyEdit(pr.body, pattern, replace, { useRegex, tidy });
          return { pr, newBody, changed: newBody !== pr.body };
        })
        .filter((row) => !onlyMatching || !pattern.regex || row.changed),
    [prList, pattern, replace, useRegex, tidy, onlyMatching]
  );
  const chosen = rows.filter((row) => row.changed && selectedKeys.has(prKey(row.pr)));

  const load = async () => {
    if (sel.length === 0) return;
    setLoading(true);
    setPrList([]);
    setSelectedKeys(new Set());
    addLog(`Loading ${stateFilter} pull requests from ${sel.length} repositories...`, 'info');
    const all = [];
    for (const repo of sel) {
      try {
        all.push(...(await fetchPullRequests(token, repo.owner, repo.name, stateFilter)));
      } catch (err) {
        addLog(`FAILED to list PRs for ${repo.fullName} -> ${err.message}`, 'error');
      }
    }
    setPrList(all);
    setLoading(false);
    addLog(`Loaded ${all.length} pull requests.`, 'success');
  };

  const toggle = (key) =>
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const backup = () => {
    const data = chosen.map(({ pr }) => ({
      repo: pr.repoFullName,
      number: pr.number,
      title: pr.title,
      url: pr.htmlUrl,
      originalBody: pr.body
    }));
    downloadText(`pr-descriptions-backup-${Date.now()}.json`, JSON.stringify(data, null, 2), 'application/json');
  };

  const apply = () => {
    const items = chosen.map(({ pr, newBody }) => ({
      key: prKey(pr),
      label: prKey(pr),
      owner: pr.owner,
      name: pr.repo,
      pr,
      newBody,
      detail: `${countMatches(pr.body, pattern)} match(es), ${pr.body.length} -> ${newBody.length} characters (${pr.state})`
    }));
    batch.confirmItems({
      title: 'Edit Pull Request Descriptions',
      desc: `Rewrite the description of ${items.length} pull requests (open, closed or merged). Download the backup first if you may need the old text.`,
      actionName: 'Edit PR Descriptions',
      items,
      worker: async (item) => {
        await updatePullRequestBody(token, item.owner, item.name, item.pr.number, item.newBody);
        setPrList((prev) => prev.map((p) => (prKey(p) === item.key ? { ...p, body: item.newBody } : p)));
        setSelectedKeys((prev) => {
          const next = new Set(prev);
          next.delete(item.key);
          return next;
        });
        return { undo: { type: 'prBody', number: item.pr.number, body: item.pr.body } };
      }
    });
  };

  return (
    <div>
      <PanelHeader
        icon={<GitPullRequest size={20} color="var(--primary)" />}
        title="Bulk PR Description Editor"
        help="tab.prs"
        desc='Select repositories below, load their pull requests (open, closed and merged), then find & replace text in their descriptions. Leave "Replace with" empty to remove the text.'
      />

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <Field label="Pull requests" help="pr.state">
          <select className="select-input" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
            <option value="all">All PRs (open, closed, merged)</option>
            <option value="open">Open only</option>
            <option value="closed">Closed &amp; merged only</option>
          </select>
        </Field>
        <Btn help="pr.load" disabled={sel.length === 0 || loading || batch.isProcessing} onClick={load}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} /> Load PRs from {sel.length} Repos
        </Btn>
        {prList.length > 0 && <span className="muted-text">{prList.length} PRs loaded</span>}
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        <Field label="Find text" help="pr.find" style={{ flex: 1, minWidth: '260px' }}>
          <input
            type="text"
            className="search-input"
            placeholder="Sentence or pattern to find"
            value={find}
            onChange={(e) => setFind(e.target.value)}
          />
        </Field>
        <Field label="Replace with" help="pr.replace" style={{ flex: 1, minWidth: '260px' }}>
          <input
            type="text"
            className="search-input"
            placeholder="(empty = remove)"
            value={replace}
            onChange={(e) => setReplace(e.target.value)}
          />
        </Field>
      </div>
      {pattern.error && <div className="field-error">Invalid regex: {pattern.error}</div>}

      <div className="options-row">
        <Check checked={useRegex} onChange={setUseRegex} label="Regex" help="pr.regex" />
        <Check checked={caseSensitive} onChange={setCaseSensitive} label="Case sensitive" help="pr.case" />
        <Check checked={tidy} onChange={setTidy} label="Tidy leftover spaces / blank lines" help="pr.tidy" />
        <Check checked={onlyMatching} onChange={setOnlyMatching} label="Show only PRs that change" help="pr.onlyMatching" />
      </div>

      {prList.length > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <Btn
              help="pr.selectAll"
              disabled={!find}
              onClick={() => setSelectedKeys(new Set(rows.filter((r) => r.changed).map((r) => prKey(r.pr))))}
            >
              <CheckSquare size={16} /> Select all {rows.filter((r) => r.changed).length} matching
            </Btn>
            <Btn help="pr.clear" onClick={() => setSelectedKeys(new Set())}>
              Clear
            </Btn>
            <span className="muted-text">{chosen.length} selected to change</span>
          </div>

          <div className="pr-list">
            {rows.length === 0 && (
              <div style={{ padding: '1rem' }} className="muted-text">
                No pull requests match.
              </div>
            )}
            {rows.map(({ pr, newBody, changed }) => {
              const key = prKey(pr);
              return (
                <div key={key} className="pr-row">
                  <label className="pr-row-head">
                    <input type="checkbox" checked={selectedKeys.has(key)} disabled={!changed} onChange={() => toggle(key)} />
                    <span style={{ fontWeight: 600 }}>{key}</span>
                    <span className="repo-badge badge-public">{pr.state}</span>
                    <span className="pr-title">{pr.title}</span>
                    <a
                      href={pr.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${key} on GitHub`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ExternalLink size={14} />
                    </a>
                  </label>
                  {changed && (
                    <div className="pr-diff">
                      <pre className="diff-old">{pr.body}</pre>
                      <pre className="diff-new">{newBody || '(empty description)'}</pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Btn help="pr.backup" disabled={chosen.length === 0} onClick={backup}>
          <FileText size={16} /> Download backup of originals
        </Btn>
        <Btn
          className="btn btn-primary"
          help="pr.apply"
          disabled={chosen.length === 0 || batch.isProcessing || !!pattern.error}
          onClick={apply}
        >
          <GitPullRequest size={16} /> Apply to {chosen.length} PRs
        </Btn>
      </div>
    </div>
  );
}
