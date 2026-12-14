import { useMemo, useState } from 'react';
import { Tag } from 'lucide-react';
import { Btn, Field, PanelHeader } from '../components/ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { updateRepoTopics } from '../services/githubApi.js';

const VALID = /^[a-z0-9][a-z0-9-]{0,49}$/;
const same = (a, b) => a.length === b.length && [...a].sort().every((t, i) => t === [...b].sort()[i]);

export default function TopicsTab() {
  const { token, view, batch, patchRepo } = useSuite();
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('add');
  const sel = view.selectedRepos;

  const tags = useMemo(
    () => [
      ...new Set(
        input
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
      )
    ],
    [input]
  );
  const invalid = tags.filter((t) => !VALID.test(t));

  const finalTopics = (current) => {
    if (mode === 'replace') return tags;
    if (mode === 'add') return [...new Set([...(current || []), ...tags])];
    return (current || []).filter((t) => !tags.includes(t));
  };

  const apply = () => {
    batch.confirmAndRun({
      title: 'Update Repository Topics',
      desc: `Topic operation: ${mode.toUpperCase()} [${tags.join(', ')}]`,
      actionName: 'Update Topics',
      targets: sel,
      danger: mode === 'replace',
      plan: (r) => {
        if (r.archived) return { text: 'archived (read-only)', skip: true };
        const next = finalTopics(r.topics);
        if (next.length > 20) return { text: "would exceed GitHub's limit of 20 topics", skip: true };
        if (same(next, r.topics || [])) return { text: 'topics already match', skip: true };
        return `[${(r.topics || []).join(', ')}] -> [${next.join(', ')}]`;
      },
      worker: async (item) => {
        const next = finalTopics(item.repo.topics);
        await updateRepoTopics(token, item.owner, item.name, next);
        patchRepo(item.owner, item.name, { topics: next });
        return { undo: { type: 'topics', topics: item.repo.topics || [] } };
      }
    });
  };

  return (
    <div>
      <PanelHeader
        icon={<Tag size={20} color="var(--primary)" />}
        title="Topics & Repository Tags"
        help="tab.topics"
        desc="Bulk add, remove, or replace repository topic tags (comma-separated, e.g. react, tool, utilities)."
      />
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <Field label="Mode" help="topics.mode">
          <select className="select-input" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="add">Add Topics (Append)</option>
            <option value="remove">Remove Specific Topics</option>
            <option value="replace">Overwrite / Replace All Topics</option>
          </select>
        </Field>
        <Field label="Topics" help="topics.input" style={{ flex: 1, minWidth: '240px' }}>
          <input
            type="text"
            className="search-input"
            placeholder="react, web-app, tools..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-invalid={invalid.length > 0}
          />
        </Field>
      </div>
      {invalid.length > 0 && (
        <div className="field-error">Not valid topic names: {invalid.join(', ')} (use lowercase letters, numbers and hyphens).</div>
      )}
      <Btn
        className="btn btn-primary"
        help="topics.apply"
        disabled={sel.length === 0 || batch.isProcessing || tags.length === 0 || invalid.length > 0}
        onClick={apply}
      >
        <Tag size={16} /> Execute Topic Changes on {sel.length} Repos
      </Btn>
    </div>
  );
}
