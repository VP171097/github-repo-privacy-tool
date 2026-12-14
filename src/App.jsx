import { useCallback, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Code2,
  Database,
  FileCode,
  FileText,
  GitBranch,
  GitPullRequest,
  Info,
  Linkedin,
  LogOut,
  Mail,
  Moon,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sliders,
  Sun,
  Tag,
  Users
} from 'lucide-react';

import { SuiteContext } from './context/SuiteContext.jsx';
import { useBatchRunner } from './hooks/useBatchRunner.js';
import { useGithubSession } from './hooks/useGithubSession.js';
import { useActivityLog, useTheme, useToasts } from './hooks/useMisc.js';
import { useRepoView } from './hooks/useRepoView.js';
import { useUndoLog } from './hooks/useUndoLog.js';
import { checkTabScopes } from './lib/scopes.js';

import AboutModal from './components/AboutModal.jsx';
import AuthCard from './components/AuthCard.jsx';
import { RateLimitBadge, Toaster } from './components/Chrome.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';
import Help from './components/Help.jsx';
import HistoryPanel from './components/HistoryPanel.jsx';
import RepoGrid from './components/RepoGrid.jsx';
import ResultsReport from './components/ResultsReport.jsx';
import Toolbar from './components/Toolbar.jsx';
import { Btn } from './components/ui.jsx';

import AuditTab from './tabs/AuditTab.jsx';
import CollaboratorsTab from './tabs/CollaboratorsTab.jsx';
import FeaturesTab from './tabs/FeaturesTab.jsx';
import FilesTab from './tabs/FilesTab.jsx';
import PrTab from './tabs/PrTab.jsx';
import ProtectionTab from './tabs/ProtectionTab.jsx';
import SecurityTab from './tabs/SecurityTab.jsx';
import TopicsTab from './tabs/TopicsTab.jsx';
import VisibilityTab from './tabs/VisibilityTab.jsx';
import WorkflowsTab from './tabs/WorkflowsTab.jsx';

const TABS = [
  { id: 'visibility', label: 'Visibility & Archival', icon: Shield, Component: VisibilityTab },
  { id: 'security', label: 'Security & Branches', icon: ShieldCheck, Component: SecurityTab },
  { id: 'protection', label: 'Branch Protection', icon: GitBranch, Component: ProtectionTab },
  { id: 'workflows', label: 'Actions Workflow Injector', icon: FileCode, Component: WorkflowsTab },
  { id: 'features', label: 'Feature Toggles', icon: Sliders, Component: FeaturesTab },
  { id: 'topics', label: 'Topics & Tags', icon: Tag, Component: TopicsTab },
  { id: 'collaborators', label: 'Collaborators', icon: Users, Component: CollaboratorsTab },
  { id: 'files', label: 'License & Files', icon: FileText, Component: FilesTab },
  { id: 'prs', label: 'PR Descriptions', icon: GitPullRequest, Component: PrTab },
  { id: 'audit', label: 'Audit', icon: ClipboardCheck, Component: AuditTab }
];

function TokenCheck({ tabId, tokenInfo }) {
  const check = checkTabScopes(tabId, tokenInfo);
  if (!check) return null;
  const bad = check.missing.length > 0;
  return (
    <div className={`token-check ${bad ? 'bad' : 'ok'}`} role={bad ? 'alert' : 'note'}>
      {check.type === 'fine-grained' ? (
        <span>Fine-grained token: make sure it has {check.fine}.</span>
      ) : bad ? (
        <span>
          Your token is missing the <code>{check.missing.join(', ')}</code> scope for this tab. Create a new token with it (GitHub -&gt;
          Settings -&gt; Developer settings) and reconnect.
        </span>
      ) : (
        <span>Token OK for this tab (scopes: {tokenInfo.scopes.join(', ') || 'none'}).</span>
      )}
      {check.note && <span> {check.note}</span>}
      <Help id="token.check" />
    </div>
  );
}

export default function App() {
  const { logs, addLog, clearLogs } = useActivityLog();
  const { toasts, push: toast, dismiss } = useToasts();
  const { theme, toggle: toggleTheme } = useTheme();
  const undo = useUndoLog();

  const session = useGithubSession({ addLog, onDisconnect: () => undo.clear() });
  const view = useRepoView(session.repositories);
  const batch = useBatchRunner({ addLog, recordUndo: undo.record, toast });

  const [activeTab, setActiveTab] = useState('visibility');
  const [showAbout, setShowAbout] = useState(false);

  const closeAbout = useCallback(() => setShowAbout(false), []);

  const suite = useMemo(
    () => ({
      token: session.token,
      tokenInfo: session.tokenInfo,
      repositories: session.repositories,
      patchRepo: session.patchRepo,
      removeRepo: session.removeRepo,
      view,
      batch,
      undo,
      addLog,
      toast
    }),
    [session.token, session.tokenInfo, session.repositories, session.patchRepo, session.removeRepo, view, batch, undo, addLog, toast]
  );

  const onTabKeyDown = (e) => {
    const i = TABS.findIndex((t) => t.id === activeTab);
    let next = null;
    if (e.key === 'ArrowRight') next = TABS[(i + 1) % TABS.length];
    if (e.key === 'ArrowLeft') next = TABS[(i - 1 + TABS.length) % TABS.length];
    if (next) {
      e.preventDefault();
      setActiveTab(next.id);
      document.getElementById(`tab-${next.id}`)?.focus();
    }
  };

  const { progress, isProcessing } = batch;

  return (
    <SuiteContext.Provider value={suite}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="app-wrapper">
        <header className="app-header">
          <div className="brand-section">
            <div className="brand-icon-wrapper">
              <Shield size={28} />
            </div>
            <div>
              <h1 className="brand-title">GitHub Developer Power Suite</h1>
              <p className="brand-subtitle">Bulk repository privacy, workflow injection, branch rules &amp; lifecycle tools</p>
            </div>
          </div>

          <div className="header-actions">
            {session.isAuthenticated && <RateLimitBadge />}
            <Btn help="app.theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />} {theme === 'dark' ? 'Light' : 'Dark'}
            </Btn>
            <Btn help="app.about" onClick={() => setShowAbout(true)}>
              <Info size={16} /> About
            </Btn>
            {session.isAuthenticated && (
              <Btn help="app.disconnect" onClick={session.disconnect}>
                <LogOut size={16} /> Disconnect PAT
              </Btn>
            )}
          </div>
        </header>

        <main id="main">
          {!session.isAuthenticated ? (
            <AuthCard session={session} />
          ) : (
            <div>
              <div className="user-bar">
                <div className="user-info">
                  <img src={session.userProfile.user.avatarUrl} alt="" className="user-avatar" />
                  <div className="user-details">
                    <h3>
                      {session.userProfile.user.name} (@{session.userProfile.user.login})
                    </h3>
                    <div className="user-meta">
                      <span>
                        <Database size={14} style={{ verticalAlign: 'middle' }} /> {session.repositories.length} Total Repositories
                      </span>
                      <span>• {session.repositories.filter((r) => !r.isPrivate).length} Public</span>
                      <span>• {session.repositories.filter((r) => r.isPrivate).length} Private</span>
                      <span>• {session.repositories.filter((r) => r.archived).length} Archived</span>
                    </div>
                  </div>
                </div>
                <Btn help="bar.refresh" disabled={session.isLoadingRepos} onClick={session.refresh}>
                  <RefreshCw size={16} className={session.isLoadingRepos ? 'spin' : ''} /> Refresh Repos
                </Btn>
              </div>

              {isProcessing && (
                <div className="progress-card" role="status">
                  <div className="progress-header">
                    <strong>
                      <RefreshCw size={16} className="spin" style={{ display: 'inline', marginRight: '6px' }} /> Executing Batch Action...
                    </strong>
                    <span>
                      {progress.current} / {progress.total} Processed
                    </span>
                    <Btn help="progress.stop" onClick={batch.stop}>
                      Stop
                    </Btn>
                  </div>
                  <div className="progress-bar-track">
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              )}

              {/* eslint-disable-next-line jsx-a11y/interactive-supports-focus */}
              <div className="tab-navigation" role="tablist" aria-label="Power Suite tools" onKeyDown={onTabKeyDown}>
                {TABS.map(({ id, label, icon: Icon }) => (
                  <span key={id} className="tab-wrap">
                    <button
                      type="button"
                      role="tab"
                      id={`tab-${id}`}
                      aria-selected={activeTab === id}
                      aria-controls={`panel-${id}`}
                      tabIndex={activeTab === id ? 0 : -1}
                      className={`tab-btn ${activeTab === id ? 'active' : ''}`}
                      onClick={() => setActiveTab(id)}
                    >
                      <Icon size={16} /> {label}
                    </button>
                    <Help id={`tab.${id}`} />
                  </span>
                ))}
              </div>

              <TokenCheck tabId={activeTab} tokenInfo={session.tokenInfo} />

              <div className="action-suite-panel">
                {TABS.map(({ id, Component }) => (
                  <div key={id} id={`panel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={activeTab !== id}>
                    <Component />
                  </div>
                ))}
              </div>

              <ResultsReport />
              <HistoryPanel />
              <Toolbar />

              {logs.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <div className="log-head">
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Activity Log</span>
                    <Btn className="link-btn" help="log.clear" onClick={clearLogs}>
                      Clear Logs
                    </Btn>
                  </div>
                  {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
                  <div className="log-container" tabIndex={0} aria-label="Activity log">
                    {logs.map((log) => (
                      <div key={log.id} className={`log-line log-${log.type}`}>
                        <span>[{log.timestamp}]</span>
                        <span>{log.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <RepoGrid />
            </div>
          )}
        </main>

        {batch.confirm && (
          <ConfirmModal
            key={batch.confirm.title + batch.confirm.items.length}
            confirm={batch.confirm}
            onCancel={batch.cancelConfirm}
            onConfirm={batch.runConfirmed}
          />
        )}
        {showAbout && <AboutModal onClose={closeAbout} />}
        <Toaster toasts={toasts} onDismiss={dismiss} />

        <footer className="app-footer">
          <div className="footer-content">
            Copyright &copy; 2026 <strong>Vivek Pandey</strong>. All rights reserved.
          </div>
          <div className="footer-contacts">
            <a href="https://www.linkedin.com/in/vp1710" target="_blank" rel="noopener noreferrer" className="footer-link">
              <Linkedin size={14} /> LinkedIn
            </a>
            <a href="mailto:vivekpandey.iimt@gmail.com" className="footer-link">
              <Mail size={14} /> Email (vivekpandey.iimt@gmail.com)
            </a>
            <a
              href="https://github.com/VP171097/github-repo-privacy-tool"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              <Code2 size={14} /> Source
            </a>
          </div>
          <div className="footer-sub">GitHub Developer Power Suite &bull; Privacy-First &amp; Client-Side</div>
        </footer>
      </div>
    </SuiteContext.Provider>
  );
}
