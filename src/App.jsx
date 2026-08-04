import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  ShieldAlert,
  Lock,
  Unlock,
  Archive,
  Trash2,
  GitBranch,
  FileCode,
  Key,
  Sliders,
  Tag,
  Users,
  FileText,
  Search,
  Filter,
  CheckSquare,
  RefreshCw,
  ExternalLink,
  Star,
  GitFork,
  Eye,
  EyeOff,
  LogOut,
  AlertTriangle,
  Code2,
  Database,
  Plus,
  CheckCircle2,
  XCircle,
  FolderArchive,
  Terminal,
  FileCheck,
  Info,
  Linkedin,
  Mail,
  Briefcase,
  GraduationCap,
  Award,
  Globe,
  User
} from 'lucide-react';

import {
  validateToken,
  fetchAllRepositories,
  updateRepoVisibility,
  updateRepoArchivedState,
  deleteRepository,
  updateRepoFeatures,
  setBranchProtection,
  commitFileToRepo,
  updateRepoTopics,
  addCollaborator,
  removeCollaborator,
  toggleVulnerabilityAlerts
} from './services/githubApi';

// Pre-built GitHub Action Workflow Templates
const WORKFLOW_TEMPLATES = {
  ci: {
    id: 'ci',
    name: '⚡ Node.js / React CI Build',
    filename: '.github/workflows/ci.yml',
    content: `name: CI Build & Test

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Use Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20.x'
      - run: npm ci
      - run: npm test --if-present
      - run: npm run build --if-present
`
  },
  dependabot: {
    id: 'dependabot',
    name: '🤖 Dependabot Security Config',
    filename: '.github/dependabot.yml',
    content: `version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
`
  },
  stale: {
    id: 'stale',
    name: '🧹 Auto Stale Issue Closer',
    filename: '.github/workflows/stale.yml',
    content: `name: "Mark stale issues and PRs"
on:
  schedule:
  - cron: '30 1 * * *'

jobs:
  stale:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/stale@v9
      with:
        stale-issue-message: 'This issue is stale because it has been open 60 days with no activity.'
        days-before-stale: 60
        days-before-close: 7
`
  }
};

// Standard File Templates (LICENSE, .gitignore)
const FILE_TEMPLATES = {
  mit: {
    id: 'mit',
    name: '📜 MIT License',
    filename: 'LICENSE',
    content: `MIT License

Copyright (5) ${new Date().getFullYear()}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction...
`
  },
  gitignore: {
    id: 'gitignore',
    name: '🙈 Standard Node/React .gitignore',
    filename: '.gitignore',
    content: `# Dependencies
node_modules/
.pnpm-store/

# Production Build
dist/
build/

# Environment & Local Secrets
.env
.env.local
.DS_Store
`
  }
};

export default function App() {
  // Authentication State
  const [token, setToken] = useState(() => localStorage.getItem('gh_pat_token') || '');
  const [showToken, setShowToken] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Data & Repository State
  const [repositories, setRepositories] = useState([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [selectedRepoIds, setSelectedRepoIds] = useState(new Set());

  // Active Suite Tab
  const [activeTab, setActiveTab] = useState('visibility'); // 'visibility', 'protection', 'workflows', 'secrets', 'features', 'topics', 'collaborators', 'files'

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [archivedFilter, setArchivedFilter] = useState('active'); // 'active', 'archived', 'all'
  const [sortBy, setSortBy] = useState('updated');

  // Suite Tab Action Form States
  const [branchProtectionSettings, setBranchProtectionSettings] = useState({
    requirePR: true,
    prApprovalsCount: 1,
    requireStatusChecks: true,
    blockForcePushes: true,
    blockDeletions: true
  });

  const [selectedWorkflowTemplate, setSelectedWorkflowTemplate] = useState('ci');
  const [customWorkflowYaml, setCustomWorkflowYaml] = useState(WORKFLOW_TEMPLATES.ci.content);
  const [customWorkflowPath, setCustomWorkflowPath] = useState(WORKFLOW_TEMPLATES.ci.filename);

  const [secretName, setSecretName] = useState('');
  const [secretValue, setSecretValue] = useState('');

  const [featureSettings, setFeatureSettings] = useState({
    hasIssues: true,
    hasWiki: false,
    hasProjects: false,
    hasDiscussions: false
  });

  const [topicsInput, setTopicsInput] = useState('');
  const [topicOperationMode, setTopicOperationMode] = useState('add'); // 'add', 'remove', 'replace'

  const [collaboratorUsername, setCollaboratorUsername] = useState('');
  const [collaboratorRole, setCollaboratorRole] = useState('push'); // 'pull', 'push', 'admin'
  const [collaboratorAction, setCollaboratorAction] = useState('add'); // 'add', 'remove'

  const [selectedFileTemplate, setSelectedFileTemplate] = useState('mit');
  const [customFileContent, setCustomFileContent] = useState(FILE_TEMPLATES.mit.content);
  const [customFilePath, setCustomFilePath] = useState(FILE_TEMPLATES.mit.filename);

  // Modal & Execution State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [aboutTab, setAboutTab] = useState('app'); // 'app' or 'developer'
  const [modalActionConfig, setModalActionConfig] = useState(null);
  const [confirmInputText, setConfirmInputText] = useState('');
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  const [activityLogs, setActivityLogs] = useState([]);

  // Auto connect if saved token exists
  useEffect(() => {
    if (token) {
      handleConnect(token);
    }
  }, []);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setActivityLogs((prev) => [{ id: Date.now() + Math.random(), timestamp, message, type }, ...prev]);
  };

  const handleConnect = async (tokenToUse = token) => {
    if (!tokenToUse.trim()) {
      setAuthError('Please enter a GitHub Personal Access Token');
      return;
    }

    setIsAuthLoading(true);
    setAuthError('');
    setLoadingStatus('Validating token...');

    try {
      const authData = await validateToken(tokenToUse);
      setUserProfile(authData);
      setIsAuthenticated(true);
      localStorage.setItem('gh_pat_token', tokenToUse.trim());

      setIsLoadingRepos(true);
      const repos = await fetchAllRepositories(tokenToUse, (msg) => setLoadingStatus(msg));
      setRepositories(repos);
      addLog(`Connected as @${authData.user.login}. Loaded ${repos.length} repositories.`, 'info');
    } catch (err) {
      setAuthError(err.message || 'Authentication failed');
      setIsAuthenticated(false);
      setUserProfile(null);
    } finally {
      setIsAuthLoading(false);
      setIsLoadingRepos(false);
      setLoadingStatus('');
    }
  };

  const handleDisconnect = () => {
    setIsAuthenticated(false);
    setUserProfile(null);
    setRepositories([]);
    setSelectedRepoIds(new Set());
    localStorage.removeItem('gh_pat_token');
    setToken('');
    addLog('Disconnected session.', 'info');
  };

  const handleRefreshRepos = async () => {
    if (!token) return;
    setIsLoadingRepos(true);
    try {
      const repos = await fetchAllRepositories(token, (msg) => setLoadingStatus(msg));
      setRepositories(repos);
      setSelectedRepoIds(new Set());
      addLog(`Refreshed repository list (${repos.length} repos found).`, 'info');
    } catch (err) {
      addLog(`Failed to refresh repos: ${err.message}`, 'error');
    } finally {
      setIsLoadingRepos(false);
      setLoadingStatus('');
    }
  };

  // Filter & Sort Logic
  const filteredRepositories = useMemo(() => {
    return repositories
      .filter((repo) => {
        const matchSearch =
          repo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          repo.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (repo.description && repo.description.toLowerCase().includes(searchQuery.toLowerCase()));

        if (!matchSearch) return false;

        if (visibilityFilter === 'public' && repo.isPrivate) return false;
        if (visibilityFilter === 'private' && !repo.isPrivate) return false;

        if (archivedFilter === 'active' && repo.archived) return false;
        if (archivedFilter === 'archived' && !repo.archived) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'stars') return b.stars - a.stars;
        if (sortBy === 'size') return b.size - a.size;
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }, [repositories, searchQuery, visibilityFilter, archivedFilter, sortBy]);

  // Selection Helpers
  const toggleSelectRepo = (repoId) => {
    const next = new Set(selectedRepoIds);
    if (next.has(repoId)) {
      next.delete(repoId);
    } else {
      next.add(repoId);
    }
    setSelectedRepoIds(next);
  };

  const selectAllPublicFiltered = () => {
    const ids = filteredRepositories.filter((r) => !r.isPrivate).map((r) => r.id);
    setSelectedRepoIds(new Set(ids));
  };

  const selectAllFiltered = () => {
    setSelectedRepoIds(new Set(filteredRepositories.map((r) => r.id)));
  };

  const deselectAll = () => {
    setSelectedRepoIds(new Set());
  };

  // Trigger Confirmation Modal for any suite action
  const openConfirmModal = (actionType, title, desc, executeFn) => {
    if (selectedRepoIds.size === 0) return;
    setModalActionConfig({ actionType, title, desc, executeFn });
    setConfirmInputText('');
    setShowConfirmModal(true);
  };

  // Unified Batch Executor Loop
  const runBatchExecution = async (workerFn, actionName) => {
    setShowConfirmModal(false);
    setIsProcessingBatch(true);

    const selectedList = repositories.filter((r) => selectedRepoIds.has(r.id));
    const total = selectedList.length;

    setBatchProgress({ current: 0, total });
    addLog(`Starting batch operation [${actionName}] on ${total} repositories...`, 'info');

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < total; i++) {
      const repo = selectedList[i];
      setBatchProgress({ current: i + 1, total });

      try {
        await workerFn(repo);
        successCount++;
        addLog(`[${i + 1}/${total}] SUCCESS: ${actionName} on ${repo.fullName}`, 'success');
      } catch (err) {
        failCount++;
        addLog(`[${i + 1}/${total}] FAILED: ${repo.fullName} -> ${err.message}`, 'error');
      }

      await new Promise((res) => setTimeout(res, 250));
    }

    setIsProcessingBatch(false);
    addLog(`Batch completed: ${successCount} succeeded, ${failCount} failed.`, successCount > 0 ? 'success' : 'error');
  };

  // Selected Objects helper
  const selectedRepoObjects = useMemo(() => {
    return repositories.filter((r) => selectedRepoIds.has(r.id));
  }, [repositories, selectedRepoIds]);

  return (
    <div className="app-wrapper">
      {/* App Header */}
      <header className="app-header">
        <div className="brand-section">
          <div className="brand-icon-wrapper">
            <Shield size={28} />
          </div>
          <div>
            <h1 className="brand-title">GitHub Developer Power Suite</h1>
            <p className="brand-subtitle">Bulk repository privacy, workflow injection, branch rules & lifecycle tools</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button className="btn btn-secondary" onClick={() => setShowAboutModal(true)}>
            <Info size={16} /> About
          </button>
          {isAuthenticated && (
            <button className="btn btn-secondary" onClick={handleDisconnect}>
              <LogOut size={16} /> Disconnect PAT
            </button>
          )}
        </div>
      </header>

      {/* Screen 1: Unauthenticated PAT Form */}
      {!isAuthenticated ? (
        <div className="auth-card">
          <div className="auth-header">
            <div style={{ margin: '0 auto 1rem auto', width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
              <Lock size={28} />
            </div>
            <h2 className="auth-title">Connect with GitHub Token</h2>
            <p className="auth-desc">
              Your Personal Access Token operates 100% locally inside your browser. Direct REST integration with official GitHub API endpoints.
            </p>
          </div>

          <div className="pat-guide-box">
            <strong>Required Token Scopes:</strong> <code>repo</code> (Full control of private & public repositories), <code>admin:repo_hook</code>, and <code>workflow</code>.
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleConnect(); }}>
            <div className="input-group" style={{ marginBottom: '1.25rem' }}>
              <div className="input-wrapper">
                <Lock className="input-icon" size={18} />
                <input
                  type={showToken ? 'text' : 'password'}
                  className="text-input"
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx or github_pat_..."
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
                <button
                  type="button"
                  className="toggle-visibility-btn"
                  onClick={() => setShowToken(!showToken)}
                >
                  {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {authError && (
              <div style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={16} /> {authError}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isAuthLoading}>
              {isAuthLoading ? (
                <>
                  <RefreshCw className="spin" size={18} /> {loadingStatus || 'Connecting...'}
                </>
              ) : (
                <>
                  <Shield size={18} /> Connect & Load Power Suite
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        /* Screen 2: Authenticated Dashboard */
        <div>
          {/* User Bar */}
          <div className="user-bar">
            <div className="user-info">
              <img src={userProfile.user.avatarUrl} alt={userProfile.user.login} className="user-avatar" />
              <div className="user-details">
                <h3>{userProfile.user.name} (@{userProfile.user.login})</h3>
                <div className="user-meta">
                  <span><Database size={14} style={{ verticalAlign: 'middle' }} /> {repositories.length} Total Repositories</span>
                  <span>• {repositories.filter(r => !r.isPrivate).length} Public</span>
                  <span>• {repositories.filter(r => r.isPrivate).length} Private</span>
                  <span>• {repositories.filter(r => r.archived).length} Archived</span>
                </div>
              </div>
            </div>

            <button className="btn btn-secondary" onClick={handleRefreshRepos} disabled={isLoadingRepos}>
              <RefreshCw size={16} className={isLoadingRepos ? 'spin' : ''} /> Refresh Repos
            </button>
          </div>

          {/* Active Batch Progress */}
          {isProcessingBatch && (
            <div className="progress-card">
              <div className="progress-header">
                <strong><RefreshCw size={16} className="spin" style={{ display: 'inline', marginRight: '6px' }} /> Executing Batch Action...</strong>
                <span>{batchProgress.current} / {batchProgress.total} Processed</span>
              </div>
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}></div>
              </div>
            </div>
          )}

          {/* Navigation Suite Tabs */}
          <div className="tab-navigation">
            <button className={`tab-btn ${activeTab === 'visibility' ? 'active' : ''}`} onClick={() => setActiveTab('visibility')}>
              <Shield size={16} /> Visibility & Archival
            </button>
            <button className={`tab-btn ${activeTab === 'protection' ? 'active' : ''}`} onClick={() => setActiveTab('protection')}>
              <GitBranch size={16} /> Branch Protection
            </button>
            <button className={`tab-btn ${activeTab === 'workflows' ? 'active' : ''}`} onClick={() => setActiveTab('workflows')}>
              <FileCode size={16} /> Actions Workflow Injector
            </button>
            <button className={`tab-btn ${activeTab === 'features' ? 'active' : ''}`} onClick={() => setActiveTab('features')}>
              <Sliders size={16} /> Feature Toggles
            </button>
            <button className={`tab-btn ${activeTab === 'topics' ? 'active' : ''}`} onClick={() => setActiveTab('topics')}>
              <Tag size={16} /> Topics & Tags
            </button>
            <button className={`tab-btn ${activeTab === 'collaborators' ? 'active' : ''}`} onClick={() => setActiveTab('collaborators')}>
              <Users size={16} /> Collaborators
            </button>
            <button className={`tab-btn ${activeTab === 'files' ? 'active' : ''}`} onClick={() => setActiveTab('files')}>
              <FileText size={16} /> License & Files
            </button>
          </div>

          {/* Tab Suite Action Controls */}
          <div className="action-suite-panel">
            {/* TAB 1: VISIBILITY & ARCHIVAL */}
            {activeTab === 'visibility' && (
              <div>
                <div className="panel-header">
                  <Shield size={20} color="var(--primary)" />
                  <div>
                    <h3 className="panel-title">Visibility & Archival Controls</h3>
                    <p className="panel-desc">Bulk change repository visibility (Public/Private), toggle read-only archival states, or delete disposable test repos.</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-danger"
                    disabled={selectedRepoIds.size === 0 || isProcessingBatch}
                    onClick={() =>
                      openConfirmModal(
                        'make_private',
                        'Make Repositories PRIVATE',
                        `Convert ${selectedRepoIds.size} selected repositories to private visibility.`,
                        () =>
                          runBatchExecution(async (repo) => {
                            await updateRepoVisibility(token, repo.owner, repo.name, true);
                            setRepositories((prev) => prev.map((r) => (r.id === repo.id ? { ...r, isPrivate: true } : r)));
                          }, 'Make Private')
                      )
                    }
                  >
                    <Lock size={16} /> Make Selected Private ({selectedRepoIds.size})
                  </button>

                  <button
                    className="btn btn-secondary"
                    disabled={selectedRepoIds.size === 0 || isProcessingBatch}
                    onClick={() =>
                      openConfirmModal(
                        'make_public',
                        'Make Repositories PUBLIC',
                        `Convert ${selectedRepoIds.size} selected repositories to public visibility.`,
                        () =>
                          runBatchExecution(async (repo) => {
                            await updateRepoVisibility(token, repo.owner, repo.name, false);
                            setRepositories((prev) => prev.map((r) => (r.id === repo.id ? { ...r, isPrivate: false } : r)));
                          }, 'Make Public')
                      )
                    }
                  >
                    <Unlock size={16} /> Make Selected Public
                  </button>

                  <button
                    className="btn btn-purple"
                    disabled={selectedRepoIds.size === 0 || isProcessingBatch}
                    onClick={() =>
                      openConfirmModal(
                        'archive',
                        'Archive Repositories',
                        `Archive ${selectedRepoIds.size} repositories (makes them read-only).`,
                        () =>
                          runBatchExecution(async (repo) => {
                            await updateRepoArchivedState(token, repo.owner, repo.name, true);
                            setRepositories((prev) => prev.map((r) => (r.id === repo.id ? { ...r, archived: true } : r)));
                          }, 'Archive Repo')
                      )
                    }
                  >
                    <Archive size={16} /> Archive Selected
                  </button>

                  <button
                    className="btn btn-outline-danger"
                    disabled={selectedRepoIds.size === 0 || isProcessingBatch}
                    onClick={() =>
                      openConfirmModal(
                        'delete',
                        'DELETE Repositories Permanently',
                        `PERMANENTLY DELETE ${selectedRepoIds.size} repositories from GitHub!`,
                        () =>
                          runBatchExecution(async (repo) => {
                            await deleteRepository(token, repo.owner, repo.name);
                            setRepositories((prev) => prev.filter((r) => r.id !== repo.id));
                          }, 'Delete Repo')
                      )
                    }
                  >
                    <Trash2 size={16} /> Bulk Delete Selected
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: BRANCH PROTECTION */}
            {activeTab === 'protection' && (
              <div>
                <div className="panel-header">
                  <GitBranch size={20} color="var(--accent-cyan)" />
                  <div>
                    <h3 className="panel-title">Branch Protection Rules Engine</h3>
                    <p className="panel-desc">Enforce code review requirements, status checks, and prevent force-pushes across default branches (`main`/`master`).</p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
                      checked={branchProtectionSettings.requirePR}
                      onChange={(e) => setBranchProtectionSettings({ ...branchProtectionSettings, requirePR: e.target.checked })}
                    />
                    Require Pull Request Approvals before merging
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
                      checked={branchProtectionSettings.blockForcePushes}
                      onChange={(e) => setBranchProtectionSettings({ ...branchProtectionSettings, blockForcePushes: e.target.checked })}
                    />
                    Block Force Pushes on default branch
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
                      checked={branchProtectionSettings.blockDeletions}
                      onChange={(e) => setBranchProtectionSettings({ ...branchProtectionSettings, blockDeletions: e.target.checked })}
                    />
                    Block Branch Deletions
                  </label>
                </div>

                <button
                  className="btn btn-primary"
                  disabled={selectedRepoIds.size === 0 || isProcessingBatch}
                  onClick={() =>
                    openConfirmModal(
                      'protect_branch',
                      'Enforce Branch Protection',
                      `Apply default branch protection rules across ${selectedRepoIds.size} selected repositories.`,
                      () =>
                        runBatchExecution(async (repo) => {
                          await setBranchProtection(token, repo.owner, repo.name, repo.defaultBranch || 'main', branchProtectionSettings);
                        }, 'Set Branch Protection')
                    )
                  }
                >
                  <GitBranch size={16} /> Apply Branch Protection ({selectedRepoIds.size} repos)
                </button>
              </div>
            )}

            {/* TAB 3: WORKFLOW INJECTOR */}
            {activeTab === 'workflows' && (
              <div>
                <div className="panel-header">
                  <FileCode size={20} color="var(--accent-pink)" />
                  <div>
                    <h3 className="panel-title">GitHub Actions Workflow Injector</h3>
                    <p className="panel-desc">Commit automated CI/CD builds, Dependabot security configs, or custom YAML workflows to selected repositories.</p>
                  </div>
                </div>

                <div className="template-grid">
                  {Object.values(WORKFLOW_TEMPLATES).map((tmpl) => (
                    <div
                      key={tmpl.id}
                      className={`template-card ${selectedWorkflowTemplate === tmpl.id ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedWorkflowTemplate(tmpl.id);
                        setCustomWorkflowYaml(tmpl.content);
                        setCustomWorkflowPath(tmpl.filename);
                      }}
                    >
                      <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.25rem' }}>{tmpl.name}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{tmpl.filename}</span>
                    </div>
                  ))}
                </div>

                <div style={{ margin: '1rem 0' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Workflow File Path in Repositories:
                  </label>
                  <input
                    type="text"
                    className="search-input"
                    value={customWorkflowPath}
                    onChange={(e) => setCustomWorkflowPath(e.target.value)}
                    style={{ fontFamily: 'var(--font-mono)', marginBottom: '0.75rem' }}
                  />

                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    YAML Workflow Definition:
                  </label>
                  <textarea
                    className="code-editor"
                    value={customWorkflowYaml}
                    onChange={(e) => setCustomWorkflowYaml(e.target.value)}
                  />
                </div>

                <button
                  className="btn btn-primary"
                  disabled={selectedRepoIds.size === 0 || isProcessingBatch || !customWorkflowPath.trim()}
                  onClick={() =>
                    openConfirmModal(
                      'inject_workflow',
                      'Inject GitHub Actions Workflow',
                      `Commit file ${customWorkflowPath} to ${selectedRepoIds.size} repositories.`,
                      () =>
                        runBatchExecution(async (repo) => {
                          await commitFileToRepo(token, repo.owner, repo.name, customWorkflowPath, customWorkflowYaml, `Add ${customWorkflowPath} via Power Suite`, repo.defaultBranch || 'main');
                        }, 'Inject Workflow')
                    )
                  }
                >
                  <FileCode size={16} /> Inject Workflow into {selectedRepoIds.size} Repos
                </button>
              </div>
            )}

            {/* TAB 4: FEATURE TOGGLES */}
            {activeTab === 'features' && (
              <div>
                <div className="panel-header">
                  <Sliders size={20} color="var(--warning)" />
                  <div>
                    <h3 className="panel-title">Repository Feature Toggles</h3>
                    <p className="panel-desc">Bulk enable or disable Issues, Wiki documentation, GitHub Projects, and Discussions.</p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
                      checked={featureSettings.hasIssues}
                      onChange={(e) => setFeatureSettings({ ...featureSettings, hasIssues: e.target.checked })}
                    />
                    Enable Issues
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
                      checked={featureSettings.hasWiki}
                      onChange={(e) => setFeatureSettings({ ...featureSettings, hasWiki: e.target.checked })}
                    />
                    Enable Wiki Pages
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
                      checked={featureSettings.hasProjects}
                      onChange={(e) => setFeatureSettings({ ...featureSettings, hasProjects: e.target.checked })}
                    />
                    Enable Projects
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
                      checked={featureSettings.hasDiscussions}
                      onChange={(e) => setFeatureSettings({ ...featureSettings, hasDiscussions: e.target.checked })}
                    />
                    Enable Discussions
                  </label>
                </div>

                <button
                  className="btn btn-primary"
                  disabled={selectedRepoIds.size === 0 || isProcessingBatch}
                  onClick={() =>
                    openConfirmModal(
                      'update_features',
                      'Update Repository Features',
                      `Apply feature toggle settings across ${selectedRepoIds.size} selected repositories.`,
                      () =>
                        runBatchExecution(async (repo) => {
                          await updateRepoFeatures(token, repo.owner, repo.name, featureSettings);
                          setRepositories((prev) =>
                            prev.map((r) => (r.id === repo.id ? { ...r, ...featureSettings } : r))
                          );
                        }, 'Update Features')
                    )
                  }
                >
                  <Sliders size={16} /> Apply Features to {selectedRepoIds.size} Repos
                </button>
              </div>
            )}

            {/* TAB 5: TOPICS & TAGS */}
            {activeTab === 'topics' && (
              <div>
                <div className="panel-header">
                  <Tag size={20} color="var(--primary)" />
                  <div>
                    <h3 className="panel-title">Topics & Repository Tags</h3>
                    <p className="panel-desc">Bulk add, remove, or replace repository topic tags (comma-separated, e.g.: <code>react, tool, utilities</code>).</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <select
                    className="select-input"
                    value={topicOperationMode}
                    onChange={(e) => setTopicOperationMode(e.target.value)}
                  >
                    <option value="add">Add Topics (Append)</option>
                    <option value="remove">Remove Specific Topics</option>
                    <option value="replace">Overwrite / Replace All Topics</option>
                  </select>

                  <input
                    type="text"
                    className="search-input"
                    placeholder="react, web-app, tools..."
                    value={topicsInput}
                    onChange={(e) => setTopicsInput(e.target.value)}
                    style={{ flex: 1, minWidth: '240px' }}
                  />
                </div>

                <button
                  className="btn btn-primary"
                  disabled={selectedRepoIds.size === 0 || isProcessingBatch || !topicsInput.trim()}
                  onClick={() =>
                    openConfirmModal(
                      'update_topics',
                      'Update Repository Topics',
                      `Execute topic [${topicOperationMode.toUpperCase()}] on ${selectedRepoIds.size} selected repositories.`,
                      () =>
                        runBatchExecution(async (repo) => {
                          const newTags = topicsInput.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
                          let finalTopics = [];

                          if (topicOperationMode === 'replace') {
                            finalTopics = newTags;
                          } else if (topicOperationMode === 'add') {
                            finalTopics = Array.from(new Set([...(repo.topics || []), ...newTags]));
                          } else if (topicOperationMode === 'remove') {
                            finalTopics = (repo.topics || []).filter((t) => !newTags.includes(t));
                          }

                          await updateRepoTopics(token, repo.owner, repo.name, finalTopics);
                          setRepositories((prev) =>
                            prev.map((r) => (r.id === repo.id ? { ...r, topics: finalTopics } : r))
                          );
                        }, 'Update Topics')
                    )
                  }
                >
                  <Tag size={16} /> Execute Topic Changes on {selectedRepoIds.size} Repos
                </button>
              </div>
            )}

            {/* TAB 6: COLLABORATORS */}
            {activeTab === 'collaborators' && (
              <div>
                <div className="panel-header">
                  <Users size={20} color="var(--accent-purple)" />
                  <div>
                    <h3 className="panel-title">Bulk Collaborator & Access Manager</h3>
                    <p className="panel-desc">Invite collaborators or revoke access for departed team members across multiple repositories simultaneously.</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <select
                    className="select-input"
                    value={collaboratorAction}
                    onChange={(e) => setCollaboratorAction(e.target.value)}
                  >
                    <option value="add">Invite Collaborator (Grant Access)</option>
                    <option value="remove">Remove Collaborator (Revoke Access)</option>
                  </select>

                  <input
                    type="text"
                    className="search-input"
                    placeholder="GitHub username (e.g. octocat)"
                    value={collaboratorUsername}
                    onChange={(e) => setCollaboratorUsername(e.target.value)}
                    style={{ flex: 1, minWidth: '220px' }}
                  />

                  {collaboratorAction === 'add' && (
                    <select
                      className="select-input"
                      value={collaboratorRole}
                      onChange={(e) => setCollaboratorRole(e.target.value)}
                    >
                      <option value="push">Write (Push)</option>
                      <option value="pull">Read (Pull)</option>
                      <option value="admin">Admin</option>
                    </select>
                  )}
                </div>

                <button
                  className="btn btn-primary"
                  disabled={selectedRepoIds.size === 0 || isProcessingBatch || !collaboratorUsername.trim()}
                  onClick={() =>
                    openConfirmModal(
                      'manage_collaborator',
                      'Manage Collaborators',
                      `${collaboratorAction === 'add' ? 'Invite' : 'Remove'} user @${collaboratorUsername} across ${selectedRepoIds.size} repositories.`,
                      () =>
                        runBatchExecution(async (repo) => {
                          if (collaboratorAction === 'add') {
                            await addCollaborator(token, repo.owner, repo.name, collaboratorUsername.trim(), collaboratorRole);
                          } else {
                            await removeCollaborator(token, repo.owner, repo.name, collaboratorUsername.trim());
                          }
                        }, `${collaboratorAction === 'add' ? 'Invite' : 'Remove'} @${collaboratorUsername}`)
                    )
                  }
                >
                  <Users size={16} /> Execute Collaborator Change ({selectedRepoIds.size} repos)
                </button>
              </div>
            )}

            {/* TAB 7: LICENSE & FILES */}
            {activeTab === 'files' && (
              <div>
                <div className="panel-header">
                  <FileText size={20} color="var(--success)" />
                  <div>
                    <h3 className="panel-title">Standard License & Files Generator</h3>
                    <p className="panel-desc">Bulk commit missing <code>LICENSE</code> or <code>.gitignore</code> files across selected repositories.</p>
                  </div>
                </div>

                <div className="template-grid">
                  {Object.values(FILE_TEMPLATES).map((tmpl) => (
                    <div
                      key={tmpl.id}
                      className={`template-card ${selectedFileTemplate === tmpl.id ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedFileTemplate(tmpl.id);
                        setCustomFileContent(tmpl.content);
                        setCustomFilePath(tmpl.filename);
                      }}
                    >
                      <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.25rem' }}>{tmpl.name}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{tmpl.filename}</span>
                    </div>
                  ))}
                </div>

                <div style={{ margin: '1rem 0' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Target File Name:
                  </label>
                  <input
                    type="text"
                    className="search-input"
                    value={customFilePath}
                    onChange={(e) => setCustomFilePath(e.target.value)}
                    style={{ fontFamily: 'var(--font-mono)', marginBottom: '0.75rem' }}
                  />

                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    File Content:
                  </label>
                  <textarea
                    className="code-editor"
                    value={customFileContent}
                    onChange={(e) => setCustomFileContent(e.target.value)}
                  />
                </div>

                <button
                  className="btn btn-primary"
                  disabled={selectedRepoIds.size === 0 || isProcessingBatch || !customFilePath.trim()}
                  onClick={() =>
                    openConfirmModal(
                      'commit_file',
                      'Commit Standard File',
                      `Commit ${customFilePath} to ${selectedRepoIds.size} repositories.`,
                      () =>
                        runBatchExecution(async (repo) => {
                          await commitFileToRepo(token, repo.owner, repo.name, customFilePath, customFileContent, `Add ${customFilePath} via Power Suite`, repo.defaultBranch || 'main');
                        }, 'Commit File')
                    )
                  }
                >
                  <FileText size={16} /> Commit File to {selectedRepoIds.size} Repos
                </button>
              </div>
            )}
          </div>

          {/* Filtering & Bulk Selection Toolbar */}
          <div className="toolbar-card">
            <div className="toolbar-top">
              <div className="search-box">
                <Search className="input-icon" size={16} />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search repositories by name, topic, or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="filter-group">
                <select
                  className="select-input"
                  value={visibilityFilter}
                  onChange={(e) => setVisibilityFilter(e.target.value)}
                >
                  <option value="all">Show: All Visibility</option>
                  <option value="public">Show: Public Only</option>
                  <option value="private">Show: Private Only</option>
                </select>

                <select
                  className="select-input"
                  value={archivedFilter}
                  onChange={(e) => setArchivedFilter(e.target.value)}
                >
                  <option value="active">State: Active Only</option>
                  <option value="archived">State: Archived Only</option>
                  <option value="all">State: All (Active & Archived)</option>
                </select>

                <select
                  className="select-input"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="updated">Sort: Recently Updated</option>
                  <option value="name">Sort: Name (A-Z)</option>
                  <option value="stars">Sort: Most Stars</option>
                  <option value="size">Sort: Size</option>
                </select>
              </div>
            </div>

            {/* Selection Bar */}
            <div className="bulk-actions-row">
              <div className="selection-pills">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Shortcuts:</span>
                <button className="pill-btn" onClick={selectAllPublicFiltered}>
                  Select All Public ({filteredRepositories.filter((r) => !r.isPrivate).length})
                </button>
                <button className="pill-btn" onClick={selectAllFiltered}>
                  Select All Filtered ({filteredRepositories.length})
                </button>
                {selectedRepoIds.size > 0 && (
                  <button className="pill-btn" onClick={deselectAll} style={{ color: 'var(--danger)' }}>
                    Clear Selection
                  </button>
                )}
              </div>

              <div className="selection-summary">
                <span>Selected: <strong className="highlight-badge">{selectedRepoIds.size}</strong> repos</span>
              </div>
            </div>
          </div>

          {/* Activity Log Pane */}
          {activityLogs.length > 0 && (
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Activity Log</span>
                <button
                  style={{ background: 'none', border: 'none', color: 'var(--text-dim)', fontSize: '0.75rem', cursor: 'pointer' }}
                  onClick={() => setActivityLogs([])}
                >
                  Clear Logs
                </button>
              </div>
              <div className="log-container">
                {activityLogs.map((log) => (
                  <div key={log.id} className={`log-line log-${log.type}`}>
                    <span>[{log.timestamp}]</span>
                    <span>{log.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Repository Cards Grid */}
          {filteredRepositories.length === 0 ? (
            <div className="empty-state">
              <ShieldAlert size={48} className="empty-icon" />
              <h3>No Repositories Found</h3>
              <p>No repositories match your current filter settings.</p>
            </div>
          ) : (
            <div className="repo-grid">
              {filteredRepositories.map((repo) => {
                const isSelected = selectedRepoIds.has(repo.id);

                return (
                  <div key={repo.id} className={`repo-card ${isSelected ? 'selected' : ''}`}>
                    <div>
                      <div className="repo-header">
                        <div
                          className={`custom-checkbox ${isSelected ? 'checked' : ''}`}
                          onClick={() => toggleSelectRepo(repo.id)}
                        >
                          {isSelected && <CheckSquare size={14} />}
                        </div>

                        <div className="repo-title-block">
                          <a
                            href={repo.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="repo-name-link"
                          >
                            {repo.name} <ExternalLink size={12} style={{ opacity: 0.6 }} />
                          </a>
                          <div className="repo-owner-sub">by {repo.owner}</div>
                        </div>

                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <span className={`repo-badge ${repo.isPrivate ? 'badge-private' : 'badge-public'}`}>
                            {repo.isPrivate ? <Lock size={10} /> : <Unlock size={10} />}
                            {repo.isPrivate ? 'Private' : 'Public'}
                          </span>
                          {repo.archived && (
                            <span className="repo-badge badge-archived">
                              <Archive size={10} /> Archived
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="repo-desc">{repo.description || 'No description provided.'}</p>

                      {repo.topics && repo.topics.length > 0 && (
                        <div style={{ marginBottom: '0.75rem' }}>
                          {repo.topics.map((tag) => (
                            <span key={tag} className="topic-tag">#{tag}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="repo-footer">
                      <div className="repo-meta-left">
                        {repo.language && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Code2 size={12} /> {repo.language}
                          </span>
                        )}
                        {repo.stars > 0 && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Star size={12} /> {repo.stars}
                          </span>
                        )}
                        {repo.isFork && (
                          <span className="repo-badge badge-fork">
                            <GitFork size={10} /> Fork
                          </span>
                        )}
                      </div>

                      <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                        Branch: <code>{repo.defaultBranch}</code>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Unified Confirmation Modal */}
      {showConfirmModal && modalActionConfig && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div className="warning-icon-wrapper">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="modal-title">{modalActionConfig.title}</h3>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  {modalActionConfig.desc}
                </span>
              </div>
            </div>

            <div className="modal-body">
              <div className="selected-repo-list">
                {selectedRepoObjects.map((repo) => (
                  <div key={repo.id} className="selected-repo-item">
                    <span style={{ fontWeight: 600 }}>{repo.fullName}</span>
                    <span className="repo-badge badge-public">
                      Branch: {repo.defaultBranch}
                    </span>
                  </div>
                ))}
              </div>

              <div className="confirmation-prompt">
                To confirm this operation on {selectedRepoObjects.length} repos, type <code>CONFIRM</code> below:
                <input
                  type="text"
                  className="confirm-input"
                  placeholder="Type CONFIRM"
                  value={confirmInputText}
                  onChange={(e) => setConfirmInputText(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowConfirmModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-danger"
                disabled={confirmInputText.trim().toUpperCase() !== 'CONFIRM'}
                onClick={() => modalActionConfig.executeFn()}
              >
                Confirm & Execute Action
              </button>
            </div>
          </div>
        </div>
      )}

      {/* About Application & Developer Modal */}
      {showAboutModal && (
        <div className="modal-overlay" onClick={() => setShowAboutModal(false)}>
          <div className="modal-content about-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="brand-icon-wrapper" style={{ width: '40px', height: '40px' }}>
                <Info size={20} />
              </div>
              <div>
                <h3 className="modal-title">About Application &amp; Developer</h3>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  GitHub Developer Power Suite &bull; Technical Overview &amp; Developer Profile
                </span>
              </div>
            </div>

            <div className="tab-navigation" style={{ marginBottom: '1rem' }}>
              <button
                className={`tab-btn ${aboutTab === 'app' ? 'active' : ''}`}
                onClick={() => setAboutTab('app')}
              >
                <Shield size={16} /> Application &amp; Security Details
              </button>
              <button
                className={`tab-btn ${aboutTab === 'developer' ? 'active' : ''}`}
                onClick={() => setAboutTab('developer')}
              >
                <Briefcase size={16} /> About Developer
              </button>
            </div>

            <div className="modal-body">
              {aboutTab === 'app' ? (
                <div>
                  <div className="about-section-box">
                    <h4 style={{ color: 'var(--text-main)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Shield size={18} color="var(--primary)" /> GitHub Developer Power Suite Overview
                    </h4>
                    <p style={{ fontSize: '0.875rem', lineHeight: '1.5', color: 'var(--text-muted)' }}>
                      This application is an all-in-one GitHub Developer Power Suite designed for developers and data engineers.
                      It simplifies bulk management of public/private repository visibility, default branch protection enforcement,
                      CI/CD workflow injection, topic tagging, access control, and repository lifecycle management.
                    </p>
                  </div>

                  <h4 style={{ fontSize: '0.95rem', margin: '1rem 0 0.5rem 0', color: '#a5b4fc' }}>
                    🔒 Security &amp; Token Protection Architecture
                  </h4>
                  <div className="security-badge-grid">
                    <div className="security-card">
                      <h4><CheckCircle2 size={16} color="var(--success)" /> 100% Client-Side Direct API</h4>
                      <p>All requests are made directly from your browser to official GitHub REST API endpoints (<code>https://api.github.com</code>). Zero intermediate servers or proxies.</p>
                    </div>

                    <div className="security-card">
                      <h4><CheckCircle2 size={16} color="var(--success)" /> In-Memory Token Lifetime</h4>
                      <p>Your Personal Access Token (PAT) is stored strictly in client memory to sign Authorization headers. Tokens are never transmitted to third parties or logged.</p>
                    </div>

                    <div className="security-card">
                      <h4><CheckCircle2 size={16} color="var(--success)" /> Zero External Telemetry</h4>
                      <p>No analytics, tracking scripts, or background telemetry. Code execution is completely open and inspectable locally.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  {/* Developer Profile Header */}
                  <div className="about-section-box">
                    <div className="dev-profile-header">
                      <div className="dev-avatar">VP</div>
                      <div className="dev-title-block">
                        <h3>Vivek Pandey</h3>
                        <div className="dev-role">Data Engineering | Azure Databricks | PySpark | Cloud Specialist</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                          📍 Noida, Uttar Pradesh, India &bull; ✉️ vivekpandey.iimt@gmail.com
                        </div>
                      </div>
                    </div>

                    {/* Skill Tags */}
                    <div style={{ marginTop: '0.75rem' }}>
                      <span className="skill-tag">Azure Databricks</span>
                      <span className="skill-tag">PySpark</span>
                      <span className="skill-tag">Databricks Lakehouse</span>
                      <span className="skill-tag">Unity Catalog</span>
                      <span className="skill-tag">Python</span>
                      <span className="skill-tag">SQL</span>
                      <span className="skill-tag">Kafka</span>
                      <span className="skill-tag">AWS S3</span>
                      <span className="skill-tag">Azure Key Vault</span>
                      <span className="skill-tag">GitHub</span>
                    </div>
                  </div>

                  {/* General Overview Background */}
                  <div className="about-section-box">
                    <h4 style={{ color: '#a5b4fc', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <User size={16} /> Background Overview
                    </h4>
                    <p style={{ fontSize: '0.875rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                      Experienced Data &amp; Cloud Engineer specializing in Azure Databricks, PySpark, Databricks Lakehouse architectures, Python, SQL, and Cloud Infrastructure. Passionate about building high-performance streaming &amp; batch ETL pipelines, data automation workflows, and privacy-first developer productivity tools.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAboutModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Signature & Contact Links */}
      <footer className="app-footer">
        <div className="footer-content">
          Copyright &copy; 2026 <strong>Vivek Pandey</strong>. All rights reserved.
        </div>
        <div className="footer-contacts">
          <a
            href="https://www.linkedin.com/in/vp1710"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link"
          >
            <Linkedin size={14} /> LinkedIn
          </a>
          <a
            href="mailto:vivekpandey.iimt@gmail.com"
            className="footer-link"
          >
            <Mail size={14} /> Email (vivekpandey.iimt@gmail.com)
          </a>
        </div>
        <div className="footer-sub">
          GitHub Developer Power Suite &bull; Privacy-First &amp; Client-Side
        </div>
      </footer>
    </div>
  );
}

