// src/components/SystemHealthTab.jsx
// ─────────────────────────────────────────────────────────────
// Settings → System Health (admin/supervisor). Status of the background jobs
// (InternalProducts sync, SP-only sync, automated scraper, watchdog), read from the
// job-status JSON files the Function App keeps in Blob Storage. Read-only; refreshes every 60 s.
// ─────────────────────────────────────────────────────────────
import { useEffect, useState, useCallback } from 'react';
import { getSystemHealth } from '../services/api';

const HEALTH = {
  ok:      { label: 'Healthy',     dot: 'bg-emerald-400', text: 'text-emerald-300', ring: 'border-emerald-800/60' },
  failing: { label: 'Failing',     dot: 'bg-red-400',     text: 'text-red-300',     ring: 'border-red-800/60' },
  stale:   { label: 'Not running', dot: 'bg-amber-400',   text: 'text-amber-300',   ring: 'border-amber-800/60' },
  unknown: { label: 'No runs yet', dot: 'bg-slate-500',   text: 'text-slate-400',   ring: 'border-slate-700/60' },
};

const STATUS_STYLE = {
  SUCCESS: 'text-emerald-400', PARTIAL: 'text-amber-300', FAILED: 'text-red-400',
  SKIPPED: 'text-slate-500', RUNNING: 'text-sky-400',
};

function ago(val) {
  if (!val) return 'never';
  const min = Math.round((Date.now() - new Date(val).getTime()) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
}

function fmt(val) {
  if (!val) return '—';
  return new Date(val).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function SystemHealthTab() {
  const [data, setData]       = useState(null);
  const [error, setError]     = useState(null);
  const [open, setOpen]       = useState(null);

  const load = useCallback(() => getSystemHealth()
    .then(d => { setData(d); setError(null); })
    .catch(err => setError(err?.response?.data?.error || err.message || 'Could not load system health')), []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 60_000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [load]);

  if (error) return <div className="p-4 rounded-xl bg-red-900/30 border border-red-700/50 text-red-400 text-sm">{error}</div>;
  if (!data) return <p className="py-16 text-center text-sm text-slate-400">Loading system health…</p>;

  if (data.setupRequired) {
    return (
      <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 text-sm text-slate-300">
        Job status is not available: the API has no Blob Storage settings
        (<code className="text-violet-300">AZURE_BLOB_LOG_CONNECTION_STRING</code> / <code className="text-violet-300">AZURE_BLOB_LOG_CONTAINER</code>).
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-slate-400">
        Background jobs and their last runs. Failures and jobs that stop running are also emailed when alert mail is configured
        on the Function App. Updated {ago(data.checkedAt)} · refreshes every minute.
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        {data.jobs.map(j => {
          const h = HEALTH[j.health] || HEALTH.unknown;
          const isOpen = open === j.job;
          return (
            <section key={j.job} className={`rounded-xl border bg-slate-900/60 px-4 py-3 ${h.ring}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-100">{j.label}</h3>
                  <p className="text-[11px] text-slate-500">Expected every {j.everyMin} min</p>
                </div>
                <span className={`flex items-center gap-1.5 text-xs font-medium ${h.text}`}>
                  <span className={`h-2 w-2 rounded-full ${h.dot}`} />{h.label}
                </span>
              </div>

              <dl className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                <div><dt className="text-slate-500">Last run</dt><dd className="text-slate-200">{ago(j.lastRunAt)}</dd></div>
                <div><dt className="text-slate-500">Last success</dt><dd className="text-slate-200">{ago(j.lastSuccessAt)}</dd></div>
                <div><dt className="text-slate-500">Failures in a row</dt>
                  <dd className={j.consecutiveFailures ? 'text-red-300' : 'text-slate-200'}>{j.consecutiveFailures}</dd></div>
              </dl>

              {j.lastStatus === 'FAILED' && j.lastError && (
                <p className="mt-2 truncate rounded bg-red-950/40 px-2 py-1 text-[11px] text-red-300" title={j.lastError}>
                  {j.lastError}
                </p>
              )}

              {j.recent.length > 0 && (
                <button onClick={() => setOpen(isOpen ? null : j.job)}
                  className="mt-2 text-[11px] text-violet-400 hover:text-violet-300">
                  {isOpen ? 'Hide' : 'Show'} last {j.recent.length} runs
                </button>
              )}

              {isOpen && (
                <table className="mt-2 w-full text-[11px]">
                  <thead>
                    <tr className="text-slate-500">
                      <th className="py-1 text-left font-medium">Started</th>
                      <th className="py-1 text-left font-medium">Status</th>
                      <th className="py-1 text-right font-medium">Time</th>
                      <th className="py-1 pl-3 text-left font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {j.recent.map(r => (
                      <tr key={r.startedAt} className="border-t border-slate-800">
                        <td className="py-1 text-slate-300">{fmt(r.startedAt)}</td>
                        <td className={`py-1 font-medium ${STATUS_STYLE[r.status] || 'text-slate-300'}`}>{r.status}</td>
                        <td className="py-1 text-right text-slate-400">{r.durationSec != null ? `${Number(r.durationSec)}s` : '—'}</td>
                        <td className="max-w-[220px] truncate py-1 pl-3 text-slate-400" title={r.error || r.summary || ''}>
                          {r.error || r.summary || (r.rows != null ? `${r.rows} rows` : '')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
