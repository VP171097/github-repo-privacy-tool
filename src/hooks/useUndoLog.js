import { useCallback, useEffect, useState } from 'react';
import { clearUndoLog, loadUndoLog, saveUndoLog } from '../lib/undoLog.js';

export function useUndoLog() {
  const [entries, setEntries] = useState(() => loadUndoLog());

  useEffect(() => {
    saveUndoLog(entries);
  }, [entries]);

  const record = useCallback((entry) => {
    const full = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ts: Date.now(), status: 'available', ...entry };
    setEntries((prev) => [full, ...prev]);
  }, []);

  const mark = useCallback((id, status, error = '') => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, status, error } : e)));
  }, []);

  const clear = useCallback(() => {
    clearUndoLog();
    setEntries([]);
  }, []);

  return { entries, record, mark, clear };
}
