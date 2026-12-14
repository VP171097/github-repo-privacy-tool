import { useCallback, useEffect, useState } from 'react';
import { fetchAllRepositories, validateToken } from '../services/githubApi.js';

const TOKEN_KEY = 'gh_pat_token';
const isDemo = () => new URLSearchParams(window.location.search).has('demo');

/**
 * Token + repository loading. The token lives in memory unless the user ticks
 * "Remember on this device" (then it is kept in localStorage until disconnect).
 */
export function useGithubSession({ addLog, onDisconnect }) {
  const [token, setToken] = useState(() => (isDemo() ? 'demo-token' : localStorage.getItem(TOKEN_KEY) || ''));
  const [remember, setRemember] = useState(() => !isDemo() && !!localStorage.getItem(TOKEN_KEY));
  const [showToken, setShowToken] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [tokenInfo, setTokenInfo] = useState(null); // { scopes, tokenType }
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [repositories, setRepositories] = useState([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');

  const connect = useCallback(
    async (tokenToUse = token) => {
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
        setTokenInfo({ scopes: authData.scopes, tokenType: authData.tokenType });
        setIsAuthenticated(true);
        if (remember) localStorage.setItem(TOKEN_KEY, tokenToUse.trim());
        else localStorage.removeItem(TOKEN_KEY);

        setIsLoadingRepos(true);
        const repos = await fetchAllRepositories(tokenToUse, setLoadingStatus);
        setRepositories(repos);
        addLog(`Connected as @${authData.user.login}. Loaded ${repos.length} repositories.`, 'info');
      } catch (err) {
        setAuthError(err.message || 'Authentication failed');
        setIsAuthenticated(false);
        setUserProfile(null);
        setTokenInfo(null);
      } finally {
        setIsAuthLoading(false);
        setIsLoadingRepos(false);
        setLoadingStatus('');
      }
    },
    [token, remember, addLog]
  );

  // Auto connect if a remembered token exists
  useEffect(() => {
    if (token) connect(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const disconnect = useCallback(() => {
    setIsAuthenticated(false);
    setUserProfile(null);
    setTokenInfo(null);
    setRepositories([]);
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    if (onDisconnect) onDisconnect();
    addLog('Disconnected session.', 'info');
  }, [addLog, onDisconnect]);

  const refresh = useCallback(async () => {
    if (!token) return;
    setIsLoadingRepos(true);
    try {
      const repos = await fetchAllRepositories(token, setLoadingStatus);
      setRepositories(repos);
      addLog(`Refreshed repository list (${repos.length} repos found).`, 'info');
    } catch (err) {
      addLog(`Failed to refresh repos: ${err.message}`, 'error');
    } finally {
      setIsLoadingRepos(false);
      setLoadingStatus('');
    }
  }, [token, addLog]);

  /** Merge fields into one repo in local state (after a successful change). */
  const patchRepo = useCallback((owner, name, patch) => {
    setRepositories((prev) => prev.map((r) => (r.owner === owner && r.name === name ? { ...r, ...patch } : r)));
  }, []);

  const removeRepo = useCallback((id) => setRepositories((prev) => prev.filter((r) => r.id !== id)), []);

  return {
    token,
    setToken,
    remember,
    setRemember,
    showToken,
    setShowToken,
    isAuthenticated,
    userProfile,
    tokenInfo,
    authError,
    isAuthLoading,
    repositories,
    isLoadingRepos,
    loadingStatus,
    connect,
    disconnect,
    refresh,
    patchRepo,
    removeRepo
  };
}
