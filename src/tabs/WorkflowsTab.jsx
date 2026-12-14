import { FileCode } from 'lucide-react';
import FileInjector from './FileInjector.jsx';
import { WORKFLOW_TEMPLATES } from '../lib/templates.js';

export default function WorkflowsTab() {
  return (
    <FileInjector
      icon={<FileCode size={20} color="var(--accent-pink)" />}
      title="GitHub Actions Workflow Injector"
      desc="Commit automated CI/CD builds, Dependabot security configs, or custom YAML workflows to selected repositories."
      panelHelp="tab.workflows"
      templates={WORKFLOW_TEMPLATES}
      firstId="ci"
      actionName="Inject Workflow"
      contentLabel="YAML definition:"
      helpIds={{ template: 'wf.template', path: 'wf.path', content: 'wf.yaml', overwrite: 'wf.overwrite', apply: 'wf.apply' }}
      applyLabel={(n) => (
        <>
          <FileCode size={16} /> Inject Workflow into {n} Repos
        </>
      )}
    />
  );
}
