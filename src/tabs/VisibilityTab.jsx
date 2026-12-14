import { Archive, ArchiveRestore, Lock, Shield, Trash2, Unlock } from 'lucide-react';
import { Btn, PanelHeader } from '../components/ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { deleteRepository, updateRepoArchivedState, updateRepoVisibility } from '../services/githubApi.js';

const READONLY = { text: 'archived (read-only) - unarchive first', skip: true };

export default function VisibilityTab() {
  const { token, tokenInfo, view, batch, patchRepo, removeRepo } = useSuite();
  const sel = view.selectedRepos;
  const lock = sel.length === 0 || batch.isProcessing;
  const noDeleteScope = tokenInfo && tokenInfo.tokenType === 'classic' && !tokenInfo.scopes.includes('delete_repo');

  const setVisibility = (makePrivate) => {
    const word = makePrivate ? 'private' : 'public';
    batch.confirmAndRun({
      title: `Make Repositories ${word.toUpperCase()}`,
      desc: `Convert the selected repositories to ${word} visibility.`,
      actionName: `Make ${word[0].toUpperCase()}${word.slice(1)}`,
      targets: sel,
      plan: (r) => {
        if (r.archived) return READONLY;
        if (r.isPrivate === makePrivate) return { text: `already ${word}`, skip: true };
        return `${r.isPrivate ? 'Private' : 'Public'} -> ${makePrivate ? 'Private' : 'Public'}`;
      },
      worker: async (item) => {
        await updateRepoVisibility(token, item.owner, item.name, makePrivate);
        patchRepo(item.owner, item.name, { isPrivate: makePrivate });
        return { undo: { type: 'visibility', isPrivate: item.repo.isPrivate } };
      }
    });
  };

  const setArchived = (archive) => {
    batch.confirmAndRun({
      title: archive ? 'Archive Repositories' : 'Unarchive Repositories',
      desc: archive
        ? 'Archive the selected repositories (makes them read-only).'
        : 'Unarchive the selected repositories (makes them writable again).',
      actionName: archive ? 'Archive Repo' : 'Unarchive Repo',
      targets: sel,
      plan: (r) =>
        r.archived === archive
          ? { text: archive ? 'already archived' : 'not archived', skip: true }
          : archive
            ? 'Active -> Archived'
            : 'Archived -> Active',
      worker: async (item) => {
        await updateRepoArchivedState(token, item.owner, item.name, archive);
        patchRepo(item.owner, item.name, { archived: archive });
        return { undo: { type: 'archived', archived: item.repo.archived } };
      }
    });
  };

  const deleteRepos = () => {
    batch.confirmAndRun({
      title: 'DELETE Repositories Permanently',
      desc: 'These repositories will be permanently deleted from GitHub. This cannot be undone.',
      actionName: 'Delete Repo',
      targets: sel,
      typed: 'names',
      plan: () => 'PERMANENTLY DELETED (not undoable)',
      worker: async (item) => {
        await deleteRepository(token, item.owner, item.name);
        removeRepo(item.repo.id);
        return { note: 'deleted' };
      }
    });
  };

  return (
    <div>
      <PanelHeader
        icon={<Shield size={20} color="var(--primary)" />}
        title="Visibility & Archival Controls"
        help="tab.visibility"
        desc="Bulk change repository visibility (Public/Private), toggle read-only archival states, or delete disposable test repos."
      />
      {noDeleteScope && (
        <div className="inline-warning">Your token has no delete_repo scope, so deleting will fail until you add it and reconnect.</div>
      )}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Btn className="btn btn-danger" help="vis.private" disabled={lock} onClick={() => setVisibility(true)}>
          <Lock size={16} /> Make Selected Private ({sel.length})
        </Btn>
        <Btn className="btn btn-secondary" help="vis.public" disabled={lock} onClick={() => setVisibility(false)}>
          <Unlock size={16} /> Make Selected Public
        </Btn>
        <Btn className="btn btn-purple" help="vis.archive" disabled={lock} onClick={() => setArchived(true)}>
          <Archive size={16} /> Archive Selected
        </Btn>
        <Btn className="btn btn-secondary" help="vis.unarchive" disabled={lock} onClick={() => setArchived(false)}>
          <ArchiveRestore size={16} /> Unarchive Selected
        </Btn>
        <Btn className="btn btn-outline-danger" help="vis.delete" disabled={lock} onClick={deleteRepos}>
          <Trash2 size={16} /> Bulk Delete Selected
        </Btn>
      </div>
    </div>
  );
}
