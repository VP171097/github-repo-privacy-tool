import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Help from './Help.jsx';

const norm = (s) => s.trim().toLowerCase();

/**
 * Dry-run preview + confirmation for a bulk action.
 * - Lists each item and the change that will happen (or why it is skipped).
 * - typed === 'confirm': user types CONFIRM.
 * - typed === 'names': user must enter the full name of every item (used for deletes).
 */
export default function ConfirmModal({ confirm, onCancel, onConfirm }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);
  const active = useMemo(() => confirm.items.filter((i) => !i.skip), [confirm]);
  const skipped = confirm.items.length - active.length;

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const namesOk = useMemo(() => {
    if (confirm.typed !== 'names') return true;
    const typed = new Set(
      text
        .split(/[\n,]+/)
        .map(norm)
        .filter(Boolean)
    );
    const wanted = active.map((i) => norm(i.label));
    return typed.size === wanted.length && wanted.every((n) => typed.has(n));
  }, [confirm.typed, text, active]);

  const missing = useMemo(() => {
    if (confirm.typed !== 'names') return [];
    const typed = new Set(
      text
        .split(/[\n,]+/)
        .map(norm)
        .filter(Boolean)
    );
    return active.filter((i) => !typed.has(norm(i.label))).map((i) => i.label);
  }, [confirm.typed, text, active]);

  const ready = active.length > 0 && (confirm.typed === 'names' ? namesOk : text.trim().toUpperCase() === 'CONFIRM');

  return (
    <div className="modal-overlay">
      <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="modal-header">
          <div className="warning-icon-wrapper">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h3 className="modal-title" id="confirm-title">
              {confirm.title}
            </h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{confirm.desc}</span>
          </div>
        </div>

        <div className="modal-body">
          <div className="preview-heading">
            <strong>
              Preview: {active.length} will change{skipped > 0 ? `, ${skipped} skipped` : ''}
            </strong>
            <Help id="modal.preview" />
          </div>
          <div className="selected-repo-list">
            {confirm.items.map((item) => (
              <div key={item.key} className={`selected-repo-item ${item.skip ? 'is-skipped' : ''}`}>
                <span style={{ fontWeight: 600 }}>{item.label}</span>
                <span className={`preview-change ${item.skip ? 'muted' : ''}`}>
                  {item.skip ? `skip - ${item.detail || 'no change needed'}` : item.detail || 'will be updated'}
                </span>
              </div>
            ))}
          </div>

          <div className="confirmation-prompt">
            {confirm.typed === 'names' ? (
              <>
                <div className="preview-heading">
                  <span>
                    To permanently delete {active.length} repositories, type or paste each full name (<code>owner/repo</code>), one per
                    line:
                  </span>
                  <Help id="modal.names" />
                </div>
                <textarea
                  ref={inputRef}
                  className="confirm-input confirm-names"
                  rows={Math.min(8, Math.max(3, active.length))}
                  placeholder={active
                    .map((i) => i.label)
                    .slice(0, 3)
                    .join('\n')}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  aria-label="Repository names to confirm"
                />
                {text && missing.length > 0 && (
                  <div className="confirm-missing">
                    Still needed: {missing.slice(0, 5).join(', ')}
                    {missing.length > 5 ? ` and ${missing.length - 5} more` : ''}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="preview-heading">
                  <span>
                    To confirm this operation on {active.length} item{active.length === 1 ? '' : 's'}, type <code>CONFIRM</code> below:
                  </span>
                  <Help id="modal.confirm" />
                </div>
                <input
                  ref={inputRef}
                  type="text"
                  className="confirm-input"
                  placeholder="Type CONFIRM"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  aria-label="Type CONFIRM to proceed"
                />
              </>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className={`btn ${confirm.danger ? 'btn-danger' : 'btn-primary'}`} disabled={!ready} onClick={onConfirm}>
            Confirm &amp; Execute ({active.length})
          </button>
        </div>
      </div>
    </div>
  );
}
