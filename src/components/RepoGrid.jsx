import { Archive, CheckSquare, Code2, ExternalLink, GitFork, Lock, ShieldAlert, Star, Unlock } from 'lucide-react';
import Help from './Help.jsx';
import { useSuite } from '../context/SuiteContext.jsx';

export default function RepoGrid() {
  const { view } = useSuite();
  const repos = view.filteredRepositories;

  if (repos.length === 0) {
    return (
      <div className="empty-state">
        <ShieldAlert size={48} className="empty-icon" />
        <h3>No Repositories Found</h3>
        <p>No repositories match your current filter settings.</p>
      </div>
    );
  }

  return (
    <div className="repo-grid">
      {repos.map((repo, index) => {
        const isSelected = view.selectedRepoIds.has(repo.id);
        const toggle = () => view.toggleSelectRepo(repo.id);
        return (
          <div key={repo.id} className={`repo-card ${isSelected ? 'selected' : ''}`}>
            <div>
              <div className="repo-header">
                <div
                  className={`custom-checkbox ${isSelected ? 'checked' : ''}`}
                  role="checkbox"
                  aria-checked={isSelected}
                  aria-label={`Select ${repo.fullName}`}
                  tabIndex={0}
                  onClick={toggle}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      toggle();
                    }
                  }}
                >
                  {isSelected && <CheckSquare size={14} />}
                </div>
                {index === 0 && <Help id="card.checkbox" />}

                <div className="repo-title-block">
                  <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="repo-name-link">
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
                    <span key={tag} className="topic-tag">
                      #{tag}
                    </span>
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
  );
}
