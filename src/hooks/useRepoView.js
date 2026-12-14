import { useCallback, useMemo, useState } from 'react';
import { DAY_MS } from '../lib/audit.js';

const GROUPS_KEY = 'gh_suite_groups_v1';

function loadGroups() {
  try {
    return JSON.parse(localStorage.getItem(GROUPS_KEY)) || [];
  } catch {
    return [];
  }
}

/** Search, filters, sorting, selection and saved repo groups. */
export function useRepoView(repositories) {
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [archivedFilter, setArchivedFilter] = useState('active');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [pushedFilter, setPushedFilter] = useState('any'); // any | 30 | 90 | 365 | older
  const [sortBy, setSortBy] = useState('updated');
  const [selectedRepoIds, setSelectedRepoIds] = useState(new Set());
  const [groups, setGroups] = useState(loadGroups);

  const languages = useMemo(() => [...new Set(repositories.map((r) => r.language).filter(Boolean))].sort(), [repositories]);
  const owners = useMemo(() => [...new Set(repositories.map((r) => r.owner))].sort((a, b) => a.localeCompare(b)), [repositories]);
  const topics = useMemo(() => [...new Set(repositories.flatMap((r) => r.topics || []))].sort(), [repositories]);

  const filteredRepositories = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const now = Date.now();
    return repositories
      .filter((repo) => {
        const matchSearch =
          repo.name.toLowerCase().includes(q) ||
          repo.fullName.toLowerCase().includes(q) ||
          (repo.description && repo.description.toLowerCase().includes(q)) ||
          (repo.topics || []).some((t) => t.includes(q));
        if (!matchSearch) return false;
        if (visibilityFilter === 'public' && repo.isPrivate) return false;
        if (visibilityFilter === 'private' && !repo.isPrivate) return false;
        if (archivedFilter === 'active' && repo.archived) return false;
        if (archivedFilter === 'archived' && !repo.archived) return false;
        if (languageFilter !== 'all' && repo.language !== languageFilter) return false;
        if (ownerFilter !== 'all' && repo.owner !== ownerFilter) return false;
        if (topicFilter !== 'all' && !(repo.topics || []).includes(topicFilter)) return false;
        if (pushedFilter !== 'any') {
          const ageDays = (now - new Date(repo.pushedAt || repo.updatedAt).getTime()) / DAY_MS;
          if (pushedFilter === 'older' ? ageDays <= 365 : ageDays > Number(pushedFilter)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'stars') return b.stars - a.stars;
        if (sortBy === 'size') return b.size - a.size;
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }, [repositories, searchQuery, visibilityFilter, archivedFilter, languageFilter, ownerFilter, topicFilter, pushedFilter, sortBy]);

  // Only repos that still exist count as selected (e.g. after a delete).
  const selectedRepos = useMemo(() => repositories.filter((r) => selectedRepoIds.has(r.id)), [repositories, selectedRepoIds]);

  const toggleSelectRepo = useCallback((id) => {
    setSelectedRepoIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectIds = useCallback((ids) => setSelectedRepoIds(new Set(ids)), []);
  const deselectAll = useCallback(() => setSelectedRepoIds(new Set()), []);

  const persistGroups = (next) => {
    setGroups(next);
    localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
  };

  const saveGroup = useCallback(
    (name) => {
      const trimmed = name.trim();
      if (!trimmed || selectedRepos.length === 0) return false;
      const entry = { name: trimmed, repos: selectedRepos.map((r) => r.fullName) };
      persistGroups([...groups.filter((g) => g.name !== trimmed), entry]);
      return true;
    },
    [groups, selectedRepos]
  );

  const applyGroup = useCallback(
    (name) => {
      const group = groups.find((g) => g.name === name);
      if (!group) return 0;
      const names = new Set(group.repos.map((n) => n.toLowerCase()));
      const ids = repositories.filter((r) => names.has(r.fullName.toLowerCase())).map((r) => r.id);
      setSelectedRepoIds(new Set(ids));
      return ids.length;
    },
    [groups, repositories]
  );

  const deleteGroup = useCallback((name) => persistGroups(groups.filter((g) => g.name !== name)), [groups]);

  return {
    searchQuery,
    setSearchQuery,
    visibilityFilter,
    setVisibilityFilter,
    archivedFilter,
    setArchivedFilter,
    languageFilter,
    setLanguageFilter,
    ownerFilter,
    setOwnerFilter,
    topicFilter,
    setTopicFilter,
    pushedFilter,
    setPushedFilter,
    sortBy,
    setSortBy,
    languages,
    owners,
    topics,
    filteredRepositories,
    selectedRepoIds,
    selectedRepos,
    toggleSelectRepo,
    selectIds,
    deselectAll,
    groups,
    saveGroup,
    applyGroup,
    deleteGroup
  };
}
