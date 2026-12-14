import { CheckCircle2, XCircle, MinusCircle, RefreshCw, Download, X } from 'lucide-react';
import Help from './Help.jsx';
import { Btn } from './ui.jsx';
import { downloadText, resultsToCsv, resultsToJson, summarize } from '../lib/report.js';
import { useSuite } from '../context/SuiteContext.jsx';

const ICONS = {
  success: <CheckCircle2 size={14} color="var(--success)" />,
  failed: <XCircle size={14} color="var(--danger)" />,
  skipped: <MinusCircle size={14} color="var(--text-dim)" />
};

/** Per-item outcome of the last bulk run, with retry and export. */
export default function ResultsReport() {
  const { batch } = useSuite();
  const run = batch.lastRun;
  if (!run) return null;
  const { success, failed, skipped } = summarize(run.results);
  const stamp = new Date(run.finishedAt).toISOString().replace(/[:.]/g, '-');
  const slug = run.actionName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <section className="report-card" aria-label="Results report">
      <div className="report-head">
        <strong>
          Results: {run.actionName} <Help id="report.table" />
        </strong>
        <span className="report-counts">
          <span className="count-ok">{success} succeeded</span>
          <span className="count-fail">{failed} failed</span>
          <span className="count-skip">{skipped} skipped</span>
        </span>
        <div className="report-actions">
          {failed > 0 && (
            <Btn className="btn btn-primary" help="report.retry" disabled={batch.isProcessing} onClick={batch.retryFailed}>
              <RefreshCw size={14} /> Retry failed ({failed})
            </Btn>
          )}
          <Btn help="report.csv" onClick={() => downloadText(`${slug}-${stamp}.csv`, resultsToCsv(run.results), 'text/csv')}>
            <Download size={14} /> CSV
          </Btn>
          <Btn help="report.json" onClick={() => downloadText(`${slug}-${stamp}.json`, resultsToJson(run), 'application/json')}>
            <Download size={14} /> JSON
          </Btn>
          <Btn help="report.dismiss" onClick={batch.dismissReport} aria-label="Dismiss report">
            <X size={14} /> Dismiss
          </Btn>
        </div>
      </div>
      <div className="report-table" role="table">
        {run.results.map((r) => (
          <div key={r.key} className={`report-row row-${r.status}`} role="row">
            <span className="report-icon">{ICONS[r.status]}</span>
            <span className="report-label">{r.label}</span>
            <span className="report-msg">
              {r.message}
              {r.hint && <span className="report-hint">{r.hint}</span>}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
