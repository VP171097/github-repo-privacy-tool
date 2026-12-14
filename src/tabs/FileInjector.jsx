import { useState } from 'react';
import { Btn, Check, Field, PanelHeader } from '../components/ui.jsx';
import Help from '../components/Help.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { fillTemplate } from '../lib/templates.js';
import { commitFileToRepo } from '../services/githubApi.js';

/** Shared editor + bulk commit used by the Workflow Injector and License & Files tabs. */
export default function FileInjector({ icon, title, desc, panelHelp, templates, firstId, actionName, helpIds, applyLabel, contentLabel }) {
  const { token, view, batch } = useSuite();
  const first = templates[firstId];
  const [selected, setSelected] = useState(first.id);
  const [path, setPath] = useState(first.filename);
  const [content, setContent] = useState(first.content);
  const [overwrite, setOverwrite] = useState(false);
  const sel = view.selectedRepos;

  const pathProblem = !path.trim() || path.startsWith('/') || path.includes('..');

  const apply = () => {
    batch.confirmAndRun({
      title: `${actionName}: ${path}`,
      desc: `Commit ${path} to the default branch of each selected repository. ${overwrite ? 'Existing files will be replaced.' : 'Repositories that already have the file are skipped.'}`,
      actionName,
      targets: sel,
      danger: false,
      plan: (r) =>
        r.archived
          ? { text: 'archived (read-only)', skip: true }
          : `${overwrite ? 'create or replace' : 'create if missing'} ${path} on ${r.defaultBranch}`,
      worker: async (item) => {
        const out = await commitFileToRepo(
          token,
          item.owner,
          item.name,
          path.trim(),
          fillTemplate(content, item.repo),
          `Add ${path.trim()} via GitHub Power Suite`,
          item.repo.defaultBranch || 'main',
          { overwrite }
        );
        if (out.skipped) return { skipped: true, note: 'file already exists (overwrite is off)' };
        return {
          note: out.existed ? 'replaced existing file' : 'created',
          undo: {
            type: 'file',
            path: out.path,
            branch: out.branch,
            existed: out.existed,
            previousContent: out.previousContent,
            newSha: out.newSha
          }
        };
      }
    });
  };

  return (
    <div>
      <PanelHeader icon={icon} title={title} desc={desc} help={panelHelp} />

      <div className="template-grid" role="group" aria-label="Templates">
        {Object.values(templates).map((tmpl) => (
          <button
            type="button"
            key={tmpl.id}
            className={`template-card ${selected === tmpl.id ? 'selected' : ''}`}
            aria-pressed={selected === tmpl.id}
            onClick={() => {
              setSelected(tmpl.id);
              setContent(tmpl.content);
              setPath(tmpl.filename);
            }}
          >
            <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.25rem' }}>{tmpl.name}</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{tmpl.filename}</span>
          </button>
        ))}
      </div>
      <div className="help-line">
        Templates <Help id={helpIds.template} />
      </div>

      <div style={{ margin: '1rem 0' }}>
        <Field label="Target file path in repositories:" help={helpIds.path}>
          <input
            type="text"
            className="search-input"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            style={{ fontFamily: 'var(--font-mono)' }}
            aria-invalid={pathProblem}
          />
          {pathProblem && (
            <span className="field-error">Use a relative path such as .github/workflows/ci.yml (no leading slash or ..).</span>
          )}
        </Field>
        <Field label={contentLabel} help={helpIds.content} style={{ marginTop: '0.75rem' }}>
          <textarea className="code-editor" value={content} onChange={(e) => setContent(e.target.value)} />
        </Field>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <Check checked={overwrite} onChange={setOverwrite} label="Overwrite if the file already exists" help={helpIds.overwrite} />
      </div>

      <Btn
        className="btn btn-primary"
        help={helpIds.apply}
        disabled={sel.length === 0 || batch.isProcessing || pathProblem}
        onClick={apply}
      >
        {applyLabel(sel.length)}
      </Btn>
    </div>
  );
}
