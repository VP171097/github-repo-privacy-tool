import { FileText } from 'lucide-react';
import FileInjector from './FileInjector.jsx';
import { FILE_TEMPLATES } from '../lib/templates.js';

export default function FilesTab() {
  return (
    <FileInjector
      icon={<FileText size={20} color="var(--success)" />}
      title="Standard Files & Templates"
      desc="Bulk commit LICENSE, .gitignore, SECURITY.md, CONTRIBUTING.md, CODEOWNERS and issue / pull request templates."
      panelHelp="tab.files"
      templates={FILE_TEMPLATES}
      firstId="mit"
      actionName="Commit File"
      contentLabel="File content:"
      helpIds={{ template: 'file.template', path: 'file.path', content: 'file.content', overwrite: 'file.overwrite', apply: 'file.apply' }}
      applyLabel={(n) => (
        <>
          <FileText size={16} /> Commit File to {n} Repos
        </>
      )}
    />
  );
}
