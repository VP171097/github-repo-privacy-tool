import { AlertTriangle, Eye, EyeOff, Lock, RefreshCw, Shield } from 'lucide-react';
import Help from './Help.jsx';
import { Check } from './ui.jsx';

export default function AuthCard({ session }) {
  const s = session;
  return (
    <div className="auth-card">
      <div className="auth-header">
        <div className="auth-icon">
          <Lock size={28} />
        </div>
        <h2 className="auth-title">Connect with GitHub Token</h2>
        <p className="auth-desc">
          Your Personal Access Token is used only inside your browser. Direct REST integration with the official GitHub API.
        </p>
      </div>

      <div className="pat-guide-box">
        <strong>Required Token Scopes:</strong> <code>repo</code>, <code>workflow</code>, and <code>delete_repo</code> (only if you want to
        delete repositories).
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          s.connect();
        }}
      >
        <div className="input-group" style={{ marginBottom: '0.75rem' }}>
          <div className="input-wrapper">
            <Lock className="input-icon" size={18} />
            <input
              type={s.showToken ? 'text' : 'password'}
              className="text-input"
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxx or github_pat_..."
              aria-label="GitHub Personal Access Token"
              autoComplete="off"
              value={s.token}
              onChange={(e) => s.setToken(e.target.value)}
            />
            <button
              type="button"
              className="toggle-visibility-btn"
              aria-label={s.showToken ? 'Hide token' : 'Show token'}
              onClick={() => s.setShowToken(!s.showToken)}
            >
              {s.showToken ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <div className="auth-help-row">
            <span>
              Token <Help id="auth.token" />
            </span>
            <span>
              Show/hide <Help id="auth.showToken" />
            </span>
          </div>
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <Check checked={s.remember} onChange={s.setRemember} label="Remember on this device" help="auth.remember" />
        </div>

        {s.authError && (
          <div className="auth-error" role="alert">
            <AlertTriangle size={16} /> {s.authError}
          </div>
        )}

        <div className="btn-with-help" style={{ width: '100%' }}>
          <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={s.isAuthLoading}>
            {s.isAuthLoading ? (
              <>
                <RefreshCw className="spin" size={18} /> {s.loadingStatus || 'Connecting...'}
              </>
            ) : (
              <>
                <Shield size={18} /> Connect &amp; Load Power Suite
              </>
            )}
          </button>
          <Help id="auth.connect" />
        </div>
      </form>
    </div>
  );
}
