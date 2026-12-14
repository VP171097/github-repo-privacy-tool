import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Btn, Check, Field, PanelHeader, TriState } from '../components/ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import {
  getAutomatedSecurityFixes,
  getRepo,
  getVulnerabilityAlerts,
  renameBranch,
  setAutomatedSecurityFixes,
  setDeleteBranchOnMerge,
  toggleVulnerabilityAlerts,
  updateSecurityAnalysis
} from '../services/githubApi.js';

const want = (v) => (v === 'keep' ? undefined : v === 'on');
const word = (v) => (v === 'on' ? 'enable' : 'disable');

export default function SecurityTab() {
  const { token, view, batch, patchRepo } = useSuite();
  const [s, setS] = useState({ vuln: 'keep', autofix: 'keep', secret: 'keep', push: 'keep', branchCleanup: 'keep' });
  const [renameOn, setRenameOn] = useState(false);
  const [renameFrom, setRenameFrom] = useState('master');
  const [renameTo, setRenameTo] = useState('main');
  const set = (key) => (value) => setS((prev) => ({ ...prev, [key]: value }));
  const sel = view.selectedRepos;
  const doRename = renameOn && renameFrom.trim() && renameTo.trim() && renameFrom.trim() !== renameTo.trim();
  const anything = Object.values(s).some((v) => v !== 'keep') || doRename;

  const apply = () => {
    batch.confirmAndRun({
      title: 'Apply Security Settings',
      desc: 'Settings set to "No change" are left alone. Settings already in the wanted state are skipped.',
      actionName: 'Security Settings',
      targets: sel,
      plan: (r) => {
        if (r.archived) return { text: 'archived (read-only)', skip: true };
        const parts = [];
        if (s.vuln !== 'keep') parts.push(`${word(s.vuln)} Dependabot alerts`);
        if (s.autofix !== 'keep') parts.push(`${word(s.autofix)} security updates`);
        if (s.secret !== 'keep') parts.push(`${word(s.secret)} secret scanning`);
        if (s.push !== 'keep') parts.push(`${word(s.push)} push protection`);
        if (s.branchCleanup !== 'keep') parts.push(`${word(s.branchCleanup)} auto-delete merged branches`);
        if (doRename && r.defaultBranch === renameFrom.trim()) parts.push(`rename ${renameFrom.trim()} -> ${renameTo.trim()}`);
        return parts.length ? parts.join('; ') : { text: 'nothing to change here', skip: true };
      },
      worker: async (item) => {
        const { owner, name, repo } = item;
        const undos = [];
        const prev = {};
        let changed = false;
        try {
          if (s.vuln !== 'keep') {
            const before = await getVulnerabilityAlerts(token, owner, name);
            if (before !== want(s.vuln)) {
              await toggleVulnerabilityAlerts(token, owner, name, want(s.vuln));
              prev.vulnAlerts = before;
              changed = true;
            }
          }
          if (s.autofix !== 'keep') {
            const before = await getAutomatedSecurityFixes(token, owner, name);
            if (before !== want(s.autofix)) {
              await setAutomatedSecurityFixes(token, owner, name, want(s.autofix));
              prev.autoFixes = before;
              changed = true;
            }
          }
          if (s.secret !== 'keep' || s.push !== 'keep' || s.branchCleanup !== 'keep') {
            const full = await getRepo(token, owner, name);
            const sa = full.security_and_analysis || {};
            const status = (key) => (sa[key] ? sa[key].status === 'enabled' : undefined);
            const change = {};
            if (s.secret !== 'keep' && status('secret_scanning') !== want(s.secret)) {
              change.secretScanning = want(s.secret);
              prev.secretScanning = status('secret_scanning') ?? !want(s.secret);
            }
            if (s.push !== 'keep' && status('secret_scanning_push_protection') !== want(s.push)) {
              change.pushProtection = want(s.push);
              prev.pushProtection = status('secret_scanning_push_protection') ?? !want(s.push);
            }
            if (Object.keys(change).length) {
              await updateSecurityAnalysis(token, owner, name, change);
              changed = true;
            }
            if (s.branchCleanup !== 'keep' && !!full.delete_branch_on_merge !== want(s.branchCleanup)) {
              await setDeleteBranchOnMerge(token, owner, name, want(s.branchCleanup));
              prev.deleteBranchOnMerge = !!full.delete_branch_on_merge;
              changed = true;
            }
          }
          if (Object.keys(prev).length) undos.push({ type: 'security', prev });

          if (doRename && repo.defaultBranch === renameFrom.trim()) {
            await renameBranch(token, owner, name, renameFrom.trim(), renameTo.trim());
            patchRepo(owner, name, { defaultBranch: renameTo.trim() });
            undos.push({ type: 'renameBranch', from: renameFrom.trim(), to: renameTo.trim() });
            changed = true;
          }
        } catch (err) {
          err.partialUndo = Object.keys(prev).length && !undos.length ? [{ type: 'security', prev }] : undos;
          throw err;
        }
        if (!changed) return { skipped: true, note: 'already in the wanted state' };
        return { undo: undos };
      }
    });
  };

  return (
    <div>
      <PanelHeader
        icon={<ShieldCheck size={20} color="var(--success)" />}
        title="Security & Branch Settings"
        help="tab.security"
        desc="Dependabot, secret scanning, merged-branch cleanup and default branch rename across many repositories."
      />
      <div className="options-grid">
        <TriState label="Dependabot alerts" help="sec.vuln" value={s.vuln} onChange={set('vuln')} />
        <TriState label="Dependabot security updates" help="sec.autofix" value={s.autofix} onChange={set('autofix')} />
        <TriState label="Secret scanning" help="sec.secretScanning" value={s.secret} onChange={set('secret')} />
        <TriState label="Secret push protection" help="sec.pushProtection" value={s.push} onChange={set('push')} />
        <TriState label="Auto-delete merged branches" help="sec.deleteBranch" value={s.branchCleanup} onChange={set('branchCleanup')} />
      </div>

      <div className="rename-box">
        <Check checked={renameOn} onChange={setRenameOn} label="Rename default branch" help="sec.rename" />
        <Field label="From" help="sec.renameFrom">
          <input
            type="text"
            className="search-input narrow-input"
            value={renameFrom}
            disabled={!renameOn}
            onChange={(e) => setRenameFrom(e.target.value)}
          />
        </Field>
        <Field label="To" help="sec.renameTo">
          <input
            type="text"
            className="search-input narrow-input"
            value={renameTo}
            disabled={!renameOn}
            onChange={(e) => setRenameTo(e.target.value)}
          />
        </Field>
      </div>

      <Btn className="btn btn-primary" help="sec.apply" disabled={sel.length === 0 || batch.isProcessing || !anything} onClick={apply}>
        <ShieldCheck size={16} /> Apply Security Settings ({sel.length} repos)
      </Btn>
    </div>
  );
}
