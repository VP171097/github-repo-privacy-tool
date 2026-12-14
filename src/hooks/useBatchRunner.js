import { useCallback, useRef, useState } from 'react';
import { explainError, summarize } from '../lib/report.js';

let runCounter = 0;

/**
 * Runs a worker over a list of items (repos, pull requests, undo entries...) one at a time,
 * collects a per-item report, supports retrying the failures and stopping early.
 *
 * Item shape:   { key, label, owner, name, skip?, detail?, ...anything the worker needs }
 * Worker:       async (item) => void | { note?, skipped?, undo? }
 */
export function useBatchRunner({ addLog, recordUndo, toast }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [lastRun, setLastRun] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const runRef = useRef(null);
  const stopRef = useRef(false);

  const record = useCallback(
    (batchId, actionName, item, undo) => {
      if (!undo || !recordUndo) return;
      for (const u of Array.isArray(undo) ? undo : [undo]) {
        recordUndo({ batchId, actionName, label: item.label, owner: item.owner, name: item.name, undo: u });
      }
    },
    [recordUndo]
  );

  const execute = useCallback(
    async ({ actionName, items, worker, skippedItems = [], previousResults = null, allItems }) => {
      const batchId = `run-${Date.now()}-${++runCounter}`;
      setIsProcessing(true);
      stopRef.current = false;
      const total = items.length;
      setProgress({ current: 0, total });
      addLog(`Starting [${actionName}] on ${total} item${total === 1 ? '' : 's'}...`, 'info');

      const fresh = [];
      for (let i = 0; i < total; i++) {
        const item = items[i];
        if (stopRef.current) {
          fresh.push({ key: item.key, label: item.label, status: 'skipped', message: 'Stopped by user before this item ran' });
          continue;
        }
        setProgress({ current: i + 1, total });
        try {
          const out = (await worker(item)) || {};
          if (out.skipped) {
            fresh.push({ key: item.key, label: item.label, status: 'skipped', message: out.note || 'Nothing to do' });
            addLog(`[${i + 1}/${total}] SKIPPED: ${item.label} (${out.note || 'nothing to do'})`, 'info');
          } else {
            fresh.push({ key: item.key, label: item.label, status: 'success', message: out.note || '' });
            addLog(`[${i + 1}/${total}] SUCCESS: ${actionName} on ${item.label}`, 'success');
            record(batchId, actionName, item, out.undo);
          }
        } catch (err) {
          // Steps that already succeeded before the failure can still be undone.
          record(batchId, actionName, item, err.partialUndo);
          fresh.push({ key: item.key, label: item.label, status: 'failed', message: err.message || String(err), hint: explainError(err) });
          addLog(`[${i + 1}/${total}] FAILED: ${item.label} -> ${err.message}`, 'error');
        }
      }

      const skippedResults = skippedItems.map((item) => ({
        key: item.key,
        label: item.label,
        status: 'skipped',
        message: item.detail || 'No change needed'
      }));
      let results;
      if (previousResults) {
        const byKey = new Map(fresh.map((r) => [r.key, r]));
        results = previousResults.map((r) => byKey.get(r.key) || r);
      } else {
        results = [...fresh, ...skippedResults];
      }

      const run = { id: batchId, actionName, results, finishedAt: Date.now() };
      runRef.current = { actionName, worker, items: allItems || items, results };
      setLastRun(run);
      setIsProcessing(false);

      const { success, failed, skipped } = summarize(fresh);
      addLog(
        `Batch completed: ${success} succeeded, ${failed} failed, ${skipped + skippedItems.length} skipped.`,
        failed ? 'error' : 'success'
      );
      if (toast) {
        toast(`${actionName}: ${success} succeeded, ${failed} failed`, failed ? 'error' : 'success');
      }
      return run;
    },
    [addLog, record, toast]
  );

  /** Show the preview + confirmation dialog for a list of ready-made items. */
  const confirmItems = useCallback(({ title, desc, actionName, items, worker, typed = 'confirm', danger = true }) => {
    if (!items.length) return;
    setConfirm({ title, desc, actionName, items, worker, typed, danger });
  }, []);

  /** Convenience for repo actions: build preview items from repos with a plan(repo) function. */
  const confirmAndRun = useCallback(
    ({ title, desc, actionName, targets, plan, worker, typed, danger }) => {
      const items = targets.map((repo) => {
        const p = plan ? plan(repo) : {};
        const detail = typeof p === 'string' ? p : p && p.text;
        return {
          key: String(repo.id),
          label: repo.fullName,
          owner: repo.owner,
          name: repo.name,
          repo,
          detail,
          skip: !!(p && typeof p === 'object' && p.skip)
        };
      });
      confirmItems({ title, desc, actionName, items, worker, typed, danger });
    },
    [confirmItems]
  );

  const runConfirmed = useCallback(async () => {
    if (!confirm) return;
    const { items, worker, actionName } = confirm;
    setConfirm(null);
    await execute({
      actionName,
      items: items.filter((i) => !i.skip),
      skippedItems: items.filter((i) => i.skip),
      worker
    });
  }, [confirm, execute]);

  const retryFailed = useCallback(async () => {
    const run = runRef.current;
    if (!run || isProcessing) return;
    const failedKeys = new Set(run.results.filter((r) => r.status === 'failed').map((r) => r.key));
    const retryItems = run.items.filter((i) => failedKeys.has(i.key));
    if (!retryItems.length) return;
    await execute({
      actionName: run.actionName,
      items: retryItems,
      worker: run.worker,
      previousResults: run.results,
      allItems: run.items
    });
  }, [execute, isProcessing]);

  return {
    isProcessing,
    progress,
    lastRun,
    confirm,
    cancelConfirm: () => setConfirm(null),
    confirmItems,
    confirmAndRun,
    runConfirmed,
    runItems: execute,
    retryFailed,
    stop: () => {
      stopRef.current = true;
    },
    dismissReport: () => {
      runRef.current = null;
      setLastRun(null);
    }
  };
}
