import { useState } from 'react';
import { Users } from 'lucide-react';
import { Btn, Field, PanelHeader } from '../components/ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { addCollaborator, getCollaboratorPermission, removeCollaborator } from '../services/githubApi.js';

export default function CollaboratorsTab() {
  const { token, view, batch } = useSuite();
  const [action, setAction] = useState('add');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('push');
  const sel = view.selectedRepos;
  const user = username.trim().replace(/^@/, '');

  const apply = () => {
    batch.confirmAndRun({
      title: 'Manage Collaborators',
      desc: `${action === 'add' ? 'Invite' : 'Remove'} @${user} ${action === 'add' ? `with ${role} access ` : ''}on the selected repositories.`,
      actionName: `${action === 'add' ? 'Invite' : 'Remove'} @${user}`,
      targets: sel,
      danger: action === 'remove',
      plan: (r) =>
        r.archived
          ? { text: 'archived (read-only)', skip: true }
          : action === 'add'
            ? `invite @${user} as ${role}`
            : `revoke access of @${user}`,
      worker: async (item) => {
        const previous = await getCollaboratorPermission(token, item.owner, item.name, user);
        if (action === 'add') {
          if (previous === role) return { skipped: true, note: `@${user} already has ${role} access` };
          await addCollaborator(token, item.owner, item.name, user, role);
        } else {
          if (!previous) return { skipped: true, note: `@${user} is not a collaborator` };
          await removeCollaborator(token, item.owner, item.name, user);
        }
        return { undo: { type: 'collaborator', username: user, previous } };
      }
    });
  };

  return (
    <div>
      <PanelHeader
        icon={<Users size={20} color="var(--accent-purple)" />}
        title="Bulk Collaborator & Access Manager"
        help="tab.collaborators"
        desc="Invite collaborators or revoke access for departed team members across multiple repositories simultaneously."
      />
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <Field label="Action" help="collab.action">
          <select className="select-input" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="add">Invite Collaborator (Grant Access)</option>
            <option value="remove">Remove Collaborator (Revoke Access)</option>
          </select>
        </Field>
        <Field label="Username" help="collab.user" style={{ flex: 1, minWidth: '220px' }}>
          <input
            type="text"
            className="search-input"
            placeholder="GitHub username (e.g. octocat)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </Field>
        {action === 'add' && (
          <Field label="Role" help="collab.role">
            <select className="select-input" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="push">Write (Push)</option>
              <option value="pull">Read (Pull)</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
        )}
      </div>
      <Btn className="btn btn-primary" help="collab.apply" disabled={sel.length === 0 || batch.isProcessing || !user} onClick={apply}>
        <Users size={16} /> Execute Collaborator Change ({sel.length} repos)
      </Btn>
    </div>
  );
}
