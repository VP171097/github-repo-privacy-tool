import { useMemo, useState } from 'react';
import { History, Undo2 } from 'lucide-react';
import Help from './Help.jsx';
import { Btn } from './ui.jsx';
import { useSuite } from '../context/SuiteContext.jsx';
import { UNDO_LABELS, groupByBatch, revertEntry } from '../lib/undoLog.js';

/** Collapsible list of past batches with an "Undo batch" button. */
export default function HistoryPanel() {
  const { token, undo, batch, patchRepo } = useSuite();
  const [open, setOpen] = useState(false);
  const batches = useMemo(() => groupByBatch(undo.entries), [undo.entries]);
  if (batches.length === 0) return null;

  const undoBatch = async (b) => {
    const pending = b.entries.filter((e) => e.status === 'available');
    if (!pending.length) return;
    const items = pending.map((entry) => ({ key: entry.id, label: entry.label, owner: entry.owner, name: entry.name, entry }));
    await batch.runItems({
      actionName: `Undo: ${b.actionName}`,
      items,
      worker: async (item) => {
        try {
          const { patch } = await revertEntry(token, item.entry);
          if (patch && Object.keys(patch).length) patchRepo(item.owner, item.name, patch);
          undo.mark(item.entry.id, 'reverted');
        } catch (err) {
          undo.mark(item.entry.id, 'failed', err.message);
          throw err;
        }
      }
    });
  };

  return (
    <section className="history-card" aria-label="Undo history">
      <div className="history-head">
        <button type="button" className="history-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <History size={16} /> Undo history ({batches.length} batch{batches.length === 1 ? '' : 'es'})
        </button>
        <Help id="app.history" />
        {open && (
          <Btn help="undo.clear" onClick={undo.clear}>
            Clear history
          </Btn>
        )}
      </div>
      {open && (
        <div className="history-list">
          {batches.map((b) => {
            const available = b.entries.filter((e) => e.status === 'available').length;
            return (
              <div key={b.batchId} className="history-batch">
                <div className="history-batch-head">
                  <strong>{b.actionName}</strong>
                  <span className="history-meta">
                    {new Date(b.ts).toLocaleTimeString()} - {b.entries.length} change{b.entries.length === 1 ? '' : 's'}, {available} can be
                    undone
                  </span>
                  <Btn help="undo.batch" disabled={available === 0 || batch.isProcessing} onClick={() => undoBatch(b)}>
                    <Undo2 size={14} /> Undo batch
                  </Btn>
                </div>
                <ul className="history-entries">
                  {b.entries.slice(0, 50).map((e) => (
                    <li key={e.id} className={`entry-${e.status}`}>
                      {e.label} - {UNDO_LABELS[e.undo.type] || e.undo.type}
                      {e.status !== 'available' && (
                        <em>
                          {' '}
                          ({e.status}
                          {e.error ? `: ${e.error}` : ''})
                        </em>
                      )}
                    </li>
                  ))}
                  {b.entries.length > 50 && <li>...and {b.entries.length - 50} more</li>}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
