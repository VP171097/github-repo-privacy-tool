import { useState } from 'react';
import { Search } from 'lucide-react';
import Help from './Help.jsx';
import { Btn } from './ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';

function Filter({ help, label, value, onChange, children }) {
  return (
    <span className="filter-with-help">
      <select className="select-input" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {children}
      </select>
      <Help id={help} />
    </span>
  );
}

/** Search, filters, selection shortcuts and saved groups. */
export default function Toolbar() {
  const { view, toast } = useSuite();
  const [groupName, setGroupName] = useState('');
  const [groupChoice, setGroupChoice] = useState('');
  const { filteredRepositories: filtered, selectedRepos, groups } = view;

  return (
    <div className="toolbar-card">
      <div className="toolbar-top">
        <div className="search-box">
          <Search className="input-icon" size={16} />
          <input
            type="text"
            className="search-input"
            placeholder="Search repositories by name, topic, or description..."
            aria-label="Search repositories"
            value={view.searchQuery}
            onChange={(e) => view.setSearchQuery(e.target.value)}
          />
          <Help id="filter.search" />
        </div>

        <div className="filter-group">
          <Filter help="filter.visibility" label="Visibility filter" value={view.visibilityFilter} onChange={view.setVisibilityFilter}>
            <option value="all">Show: All Visibility</option>
            <option value="public">Show: Public Only</option>
            <option value="private">Show: Private Only</option>
          </Filter>
          <Filter help="filter.state" label="State filter" value={view.archivedFilter} onChange={view.setArchivedFilter}>
            <option value="active">State: Active Only</option>
            <option value="archived">State: Archived Only</option>
            <option value="all">State: All (Active &amp; Archived)</option>
          </Filter>
          <Filter help="filter.language" label="Language filter" value={view.languageFilter} onChange={view.setLanguageFilter}>
            <option value="all">Language: Any</option>
            {view.languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Filter>
          <Filter help="filter.owner" label="Owner filter" value={view.ownerFilter} onChange={view.setOwnerFilter}>
            <option value="all">Owner: Any</option>
            {view.owners.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Filter>
          <Filter help="filter.topic" label="Topic filter" value={view.topicFilter} onChange={view.setTopicFilter}>
            <option value="all">Topic: Any</option>
            {view.topics.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </Filter>
          <Filter help="filter.pushed" label="Last push filter" value={view.pushedFilter} onChange={view.setPushedFilter}>
            <option value="any">Last push: Any time</option>
            <option value="30">Pushed in last 30 days</option>
            <option value="90">Pushed in last 90 days</option>
            <option value="365">Pushed in last year</option>
            <option value="older">Older than a year</option>
          </Filter>
          <Filter help="filter.sort" label="Sort order" value={view.sortBy} onChange={view.setSortBy}>
            <option value="updated">Sort: Recently Updated</option>
            <option value="name">Sort: Name (A-Z)</option>
            <option value="stars">Sort: Most Stars</option>
            <option value="size">Sort: Size</option>
          </Filter>
        </div>
      </div>

      <div className="bulk-actions-row">
        <div className="selection-pills">
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Shortcuts:</span>
          <Btn
            className="pill-btn"
            help="select.public"
            onClick={() => view.selectIds(filtered.filter((r) => !r.isPrivate).map((r) => r.id))}
          >
            Select All Public ({filtered.filter((r) => !r.isPrivate).length})
          </Btn>
          <Btn className="pill-btn" help="select.all" onClick={() => view.selectIds(filtered.map((r) => r.id))}>
            Select All Filtered ({filtered.length})
          </Btn>
          {selectedRepos.length > 0 && (
            <Btn className="pill-btn danger-pill" help="select.clear" onClick={view.deselectAll}>
              Clear Selection
            </Btn>
          )}
        </div>

        <div className="group-controls">
          <input
            type="text"
            className="search-input group-input"
            placeholder="Group name"
            aria-label="Group name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
          <Help id="group.name" />
          <Btn
            className="pill-btn"
            help="group.save"
            disabled={!groupName.trim() || selectedRepos.length === 0}
            onClick={() => {
              if (view.saveGroup(groupName)) {
                toast(`Saved group "${groupName.trim()}" (${selectedRepos.length} repos)`, 'success');
                setGroupName('');
              }
            }}
          >
            Save group
          </Btn>
          <select
            className="select-input group-select"
            value={groupChoice}
            aria-label="Saved groups"
            onChange={(e) => {
              setGroupChoice(e.target.value);
              if (e.target.value) {
                const n = view.applyGroup(e.target.value);
                toast(`Selected ${n} repos from "${e.target.value}"`, 'info');
              }
            }}
          >
            <option value="">Saved groups ({groups.length})</option>
            {groups.map((g) => (
              <option key={g.name} value={g.name}>
                {g.name} ({g.repos.length})
              </option>
            ))}
          </select>
          <Help id="group.apply" />
          <Btn
            className="pill-btn"
            help="group.delete"
            disabled={!groupChoice}
            onClick={() => {
              view.deleteGroup(groupChoice);
              setGroupChoice('');
            }}
          >
            Delete group
          </Btn>
        </div>

        <div className="selection-summary">
          <span>
            Selected: <strong className="highlight-badge">{selectedRepos.length}</strong> repos
          </span>
        </div>
      </div>
    </div>
  );
}
