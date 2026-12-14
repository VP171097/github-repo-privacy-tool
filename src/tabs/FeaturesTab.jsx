import { useState } from 'react';
import { Sliders } from 'lucide-react';
import { Btn, Check, PanelHeader } from '../components/ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { updateRepoFeatures } from '../services/githubApi.js';

const KEYS = ['hasIssues', 'hasWiki', 'hasProjects', 'hasDiscussions'];
const NAMES = { hasIssues: 'Issues', hasWiki: 'Wiki', hasProjects: 'Projects', hasDiscussions: 'Discussions' };

export default function FeaturesTab() {
  const { token, view, batch, patchRepo } = useSuite();
  const [f, setF] = useState({ hasIssues: true, hasWiki: false, hasProjects: false, hasDiscussions: false });
  const set = (key) => (value) => setF((prev) => ({ ...prev, [key]: value }));
  const sel = view.selectedRepos;

  const apply = () => {
    batch.confirmAndRun({
      title: 'Update Repository Features',
      desc: 'Set Issues, Wiki, Projects and Discussions exactly as chosen.',
      actionName: 'Update Features',
      targets: sel,
      plan: (r) => {
        if (r.archived) return { text: 'archived (read-only)', skip: true };
        const diffs = KEYS.filter((k) => !!r[k] !== f[k]).map((k) => `${NAMES[k]} ${f[k] ? 'on' : 'off'}`);
        return diffs.length ? diffs.join(', ') : { text: 'already matches', skip: true };
      },
      worker: async (item) => {
        const previous = Object.fromEntries(KEYS.map((k) => [k, !!item.repo[k]]));
        await updateRepoFeatures(token, item.owner, item.name, f);
        patchRepo(item.owner, item.name, f);
        return { undo: { type: 'features', features: previous } };
      }
    });
  };

  return (
    <div>
      <PanelHeader
        icon={<Sliders size={20} color="var(--warning)" />}
        title="Repository Feature Toggles"
        help="tab.features"
        desc="Bulk enable or disable Issues, Wiki documentation, GitHub Projects, and Discussions."
      />
      <div className="options-grid">
        <Check checked={f.hasIssues} onChange={set('hasIssues')} label="Enable Issues" help="feat.issues" />
        <Check checked={f.hasWiki} onChange={set('hasWiki')} label="Enable Wiki Pages" help="feat.wiki" />
        <Check checked={f.hasProjects} onChange={set('hasProjects')} label="Enable Projects" help="feat.projects" />
        <Check checked={f.hasDiscussions} onChange={set('hasDiscussions')} label="Enable Discussions" help="feat.discussions" />
      </div>
      <Btn className="btn btn-primary" help="feat.apply" disabled={sel.length === 0 || batch.isProcessing} onClick={apply}>
        <Sliders size={16} /> Apply Features to {sel.length} Repos
      </Btn>
    </div>
  );
}
