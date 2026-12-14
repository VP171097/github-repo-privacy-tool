import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getHelp } from '../lib/help.js';

/**
 * ⓘ button. Click to open a small "how to use this option" popover; click again,
 * click elsewhere or press Esc to close it.
 */
export default function Help({ id }) {
  const entry = getHelp(id);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const popId = useId();

  useEffect(() => {
    if (!pos) return undefined;
    const close = () => setPos(null);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setPos(null);
        if (btnRef.current) btnRef.current.focus();
      }
    };
    const onDown = (e) => {
      if (popRef.current && popRef.current.contains(e.target)) return;
      if (btnRef.current && btnRef.current.contains(e.target)) return;
      setPos(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [pos]);

  if (!entry) {
    if (import.meta.env && import.meta.env.DEV) console.warn(`Missing help text for "${id}"`);
    return null;
  }

  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (pos) {
      setPos(null);
      return;
    }
    const rect = btnRef.current.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - 8));
    const below = rect.bottom + 8 + 220 < window.innerHeight || rect.top < 240;
    setPos({ left, width, top: below ? rect.bottom + 8 : undefined, bottom: below ? undefined : window.innerHeight - rect.top + 8 });
  };

  return (
    <>
      <button
        type="button"
        ref={btnRef}
        className="help-btn"
        aria-label={`How to use: ${entry.title}`}
        aria-expanded={!!pos}
        aria-controls={pos ? popId : undefined}
        onClick={toggle}
      >
        ⓘ
      </button>
      {pos &&
        createPortal(
          <div
            ref={popRef}
            id={popId}
            role="dialog"
            aria-label={entry.title}
            className="help-popover"
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
          >
            <strong className="help-title">{entry.title}</strong>
            <p>{entry.text}</p>
            {entry.steps && (
              <ol>
                {entry.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            )}
            {entry.tip && <p className="help-tip">Tip: {entry.tip}</p>}
          </div>,
          document.body
        )}
    </>
  );
}
