import { useState } from 'react';
import { GitBranch } from 'lucide-react';
import { Btn, Check, Field, PanelHeader } from '../components/ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { getBranchProtection, setBranchProtection } from '../services/githubApi.js';

export default function ProtectionTab() {
  const { token, view, batch } = useSuite();
  const [s, setS] = useState({
    requirePR: true,
    prApprovalsCount: 1,
    requireStatusChecks: true,
    enforceAdmins: false,
    blockForcePushes: true,
    blockDeletions: true
  });
  const set = (key) => (value) => setS((prev) => ({ ...prev, [key]: value }));
  const sel = view.selectedRepos;

  const apply = () => {
    const rules = [
      s.requirePR ? `${s.prApprovalsCount} approval(s)` : 'no review requirement',
      s.requireStatusChecks ? 'up-to-date branch required' : null,
      s.enforceAdmins ? 'applies to admins' : null,
      s.blockForcePushes ? 'no force pushes' : null,
      s.blockDeletions ? 'no deletion' : null
    ].filter(Boolean);
    batch.confirmAndRun({
      title: 'Enforce Branch Protection',
      desc: 'Replace the protection rules of each default branch with the rules below.',
      actionName: 'Set Branch Protection',
      targets: sel,
      plan: (r) => (r.archived ? { text: 'archived (read-only)', skip: true } : `${r.defaultBranch}: ${rules.join(', ')}`),
      worker: async (item) => {
        const branch = item.repo.defaultBranch || 'main';
        let snapshot;
        let undoable = true;
        try {
          snapshot = await getBranchProtection(token, item.owner, item.name, branch);
        } catch {
          undoable = false;
        }
        await setBranchProtection(token, item.owner, item.name, branch, s);
        return undoable
          ? { undo: { type: 'protection', branch, snapshot } }
          : { note: 'applied, but the previous rules could not be read so this cannot be undone' };
      }
    });
  };

  return (
    <div>
      <PanelHeader
        icon={<GitBranch size={20} color="var(--accent-cyan)" />}
        title="Branch Protection Rules Engine"
        help="tab.protection"
        desc="Enforce code review requirements, status checks, and prevent force-pushes across default branches."
      />
      <div className="options-grid">
        <Check
          checked={s.requirePR}
          onChange={set('requirePR')}
          label="Require Pull Request approvals before merging"
          help="prot.requirePR"
        />
        <Field label="Required approvals" help="prot.approvals">
          <input
            type="number"
            min={1}
            max={6}
            className="search-input narrow-input"
            value={s.prApprovalsCount}
            disabled={!s.requirePR}
            onChange={(e) => set('prApprovalsCount')(Math.min(6, Math.max(1, Number(e.target.value) || 1)))}
          />
        </Field>
        <Check
          checked={s.requireStatusChecks}
          onChange={set('requireStatusChecks')}
          label="Require branch to be up to date"
          help="prot.statusChecks"
        />
        <Check checked={s.enforceAdmins} onChange={set('enforceAdmins')} label="Include administrators" help="prot.enforceAdmins" />
        <Check
          checked={s.blockForcePushes}
          onChange={set('blockForcePushes')}
          label="Block Force Pushes on default branch"
          help="prot.forcePush"
        />
        <Check checked={s.blockDeletions} onChange={set('blockDeletions')} label="Block Branch Deletions" help="prot.deletions" />
      </div>
      <Btn className="btn btn-primary" help="prot.apply" disabled={sel.length === 0 || batch.isProcessing} onClick={apply}>
        <GitBranch size={16} /> Apply Branch Protection ({sel.length} repos)
      </Btn>
    </div>
  );
}
