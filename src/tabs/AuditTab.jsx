import { useMemo, useRef, useState } from 'react';
import { ClipboardCheck, RefreshCw } from 'lucide-react';
import { Btn, Field, PanelHeader } from '../components/ui.jsx';
import Help from '../components/Help.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { AUDIT_CHECKS, auditAll } from '../lib/audit.js';
import { getBranchProtection, listWorkflowFiles } from '../services/githubApi.js';

export default function AuditTab() {
  const { token, repositories, view, addLog, toast } = useSuite();
  const [staleDays, setStaleDays] = useState(365);
  const [deep, setDeep] = useState({}); // repo id -> { protected, hasCI }
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const stopRef = useRef(false);

  const { byIssue, perRepo } = useMemo(() => auditAll(repositories, deep, { staleDays }), [repositories, deep, staleDays]);
  const audited = perRepo.size;
  const withIssues = [...perRepo.values()].filter((i) => i.length > 0).length;
  const nameById = useMemo(() => new Map(repositories.map((r) => [r.id, r])), [repositories]);

  const runDeep = async () => {
    const targets = view.filteredRepositories.filter((r) => !r.archived);
    stopRef.current = false;
    setRunning(true);
    setProgress({ done: 0, total: targets.length });
    addLog(`Deep audit of ${targets.length} repositories (branch protection + CI)...`, 'info');
    for (let i = 0; i < targets.length; i++) {
      if (stopRef.current) break;
      const repo = targets[i];
      const result = { protected: null, hasCI: null };
      try {
        result.protected = !!(await getBranchProtection(token, repo.owner, repo.name, repo.defaultBranch));
      } catch {
        result.protected = null; // unknown (no permission, or plan does not support it)
      }
      try {
        result.hasCI = (await listWorkflowFiles(token, repo.owner, repo.name)).length > 0;
      } catch {
        result.hasCI = null;
      }
      setDeep((prev) => ({ ...prev, [repo.id]: result }));
      setProgress({ done: i + 1, total: targets.length });
    }
    setRunning(false);
    toast('Deep audit finished', 'success');
  };

  const rows = [...perRepo.entries()].filter(([, issues]) => issues.length > 0).slice(0, 200);

  return (
    <div>
      <PanelHeader
        icon={<ClipboardCheck size={20} color="var(--accent-cyan)" />}
        title="Repository Health Audit"
        help="tab.audit"
        desc="Find repositories that need attention, select them with one click, then fix them from the other tabs. Archived repositories are not audited."
      />

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <Field label="Stale after (days)" help="audit.staleDays">
          <input
            type="number"
            min={1}
            className="search-input narrow-input"
            value={staleDays}
            onChange={(e) => setStaleDays(Math.max(1, Number(e.target.value) || 365))}
          />
        </Field>
        <Btn help="audit.deep" disabled={running || repositories.length === 0} onClick={runDeep}>
          <RefreshCw size={16} className={running ? 'spin' : ''} /> Run deep audit (
          {view.filteredRepositories.filter((r) => !r.archived).length} repos)
        </Btn>
        {running && (
          <Btn onClick={() => (stopRef.current = true)} help="progress.stop">
            Stop
          </Btn>
        )}
        {running && (
          <span className="muted-text">
            {progress.done}/{progress.total}
          </span>
        )}
      </div>

      <p className="muted-text" style={{ marginBottom: '0.75rem' }}>
        {withIssues} of {audited} repositories have at least one issue.
      </p>

      <div className="audit-grid">
        {Object.entries(AUDIT_CHECKS).map(([id, check]) => {
          const ids = byIssue[id];
          const checked = !check.deep || Object.keys(deep).length > 0;
          return (
            <div key={id} className={`audit-card ${ids.length ? 'has-issues' : ''}`}>
              <div className="audit-count">{checked ? ids.length : '-'}</div>
              <div className="audit-label">
                {check.label} <Help id="audit.card" />
              </div>
              <div className="audit-hint">{checked ? check.hint : 'Run the deep audit to check this.'}</div>
              <Btn className="pill-btn" help="audit.select" disabled={!ids.length} onClick={() => view.selectIds(ids)}>
                Select {ids.length}
              </Btn>
            </div>
          );
        })}
      </div>

      {rows.length > 0 && (
        <div className="audit-table">
          {rows.map(([id, issues]) => {
            const repo = nameById.get(id);
            return (
              <div key={id} className="audit-row">
                <strong>{repo.fullName}</strong>
                <span>
                  {issues.map((i) => (
                    <span key={i} className="issue-chip">
                      {AUDIT_CHECKS[i].label}
                    </span>
                  ))}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
