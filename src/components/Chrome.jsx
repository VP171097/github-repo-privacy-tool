import { useEffect, useState } from 'react';
import { Gauge, X } from 'lucide-react';
import Help from './Help.jsx';
import { getRateLimit, subscribeRateLimit } from '../services/githubApi.js';

/** Header badge showing the remaining GitHub API quota (and any throttle wait). */
export function RateLimitBadge() {
  const [rl, setRl] = useState(getRateLimit());
  const [, tick] = useState(0);
  useEffect(() => subscribeRateLimit(setRl), []);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const waiting = rl.waitingUntil > Date.now();
  const secs = Math.max(0, Math.ceil((rl.waitingUntil - Date.now()) / 1000));
  const low = rl.remaining !== null && rl.limit && rl.remaining / rl.limit < 0.1;
  const reset = rl.reset ? new Date(rl.reset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;

  return (
    <span className={`rate-badge ${waiting ? 'waiting' : low ? 'low' : ''}`} role="status">
      <Gauge size={14} />
      {waiting
        ? ` Waiting ${secs}s - ${rl.waitReason}`
        : rl.remaining === null
          ? ' API quota: --'
          : ` API ${rl.remaining.toLocaleString()}/${(rl.limit || 0).toLocaleString()}${reset ? ` - resets ${reset}` : ''}`}
      <Help id="app.rateLimit" />
    </span>
  );
}

/** Toast stack (aria-live) used instead of alert(). */
export function Toaster({ toasts, onDismiss }) {
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          <span>{t.message}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => onDismiss(t.id)}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
