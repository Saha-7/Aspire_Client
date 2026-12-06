// src/components/AutoScrapeControl.jsx
// ─────────────────────────────────────────────────────────────
// Global "Automated scraping" switch (Settings → Scraping Config).
//   OFF → the hourly scheduler scrapes nothing, whatever each category's switch says.
//   ON  → it scrapes the categories whose own switch is ON, when they are due.
// Manual "Run Scraper" works either way.
// ─────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import Toggle from './Toggle';
import { useToast } from '../context/ToastContext';
import { getAutoScrape, setAutoScrape } from '../services/api';

function fmt(val) {
  if (!val) return '';
  return new Date(val).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function AutoScrapeControl({ onChange, enabledCount, totalCount }) {
  const { showToast } = useToast();
  const [state, setState]     = useState(null);   // { enabled, updatedAt, updatedBy, running }
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [confirmOn, setConfirmOn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAutoScrape()
      .then(s => { if (!cancelled) { setState(s); onChange?.(s.enabled); } })
      .catch(err => showToast({ type: 'error', title: 'Could not load automated scraping status',
        message: err?.response?.data?.error || err.message }))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [onChange, showToast]);

  async function apply(enabled) {
    setSaving(true);
    try {
      const s = await setAutoScrape(enabled);
      setState(prev => ({ ...prev, ...s }));
      onChange?.(enabled);
      showToast({
        type: 'success',
        title: `Automated scraping turned ${enabled ? 'ON' : 'OFF'}`,
        message: enabled
          ? 'Categories switched ON below are scraped automatically when they are due (checked every hour).'
          : 'No category is scraped automatically now. Manual Run Scraper still works.',
      });
    } catch (err) {
      showToast({ type: 'error', title: 'Could not change automated scraping',
        message: err?.response?.data?.error || err.message });
    } finally {
      setSaving(false);
      setConfirmOn(false);
    }
  }

  function handleToggle(next) {
    if (next) setConfirmOn(true);   // turning ON spends Bright Data credits: confirm first
    else apply(false);
  }

  const enabled = !!state?.enabled;
  const running = state?.running;

  return (
    <section className={`mb-5 rounded-xl border px-5 py-4 transition-colors
      ${enabled ? 'border-emerald-700/50 bg-emerald-950/20' : 'border-slate-800 bg-slate-900/60'}`}>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-100">Automated scraping</h2>
            {!loading && (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide
                ${enabled ? 'bg-emerald-900/60 text-emerald-300' : 'bg-slate-700/60 text-slate-400'}`}>
                {enabled ? 'ON' : 'OFF'}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {enabled
              ? <>Every hour, categories switched <span className="text-slate-200">ON</span> below are scraped when their next scrape is due
                  {typeof enabledCount === 'number' && <> ({enabledCount} of {totalCount} categories are ON)</>}.</>
              : <>Nothing is scraped automatically, whatever each category's switch says. Manual <span className="text-slate-200">Run Scraper</span> still works.</>}
          </p>
          <p className="mt-1.5 text-[11px] text-slate-500">
            {state?.updatedBy && <>Last changed by <span className="text-slate-400">{state.updatedBy}</span> · {fmt(state.updatedAt)}</>}
            {running && <span className="ml-2 text-amber-400">● {running.kind === 'scheduled' ? 'Automated' : 'Manual'} run in progress</span>}
          </p>
        </div>

        <div className="flex flex-shrink-0 items-center gap-3">
          {confirmOn ? (
            <div className="flex flex-col items-end gap-2">
              <span className="max-w-xs text-right text-[11px] text-amber-300">
                Turning this on uses Bright Data credits for every due category. Continue?
              </span>
              <div className="flex gap-2">
                <button onClick={() => apply(true)} disabled={saving}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50">
                  {saving ? 'Turning on…' : 'Turn on'}
                </button>
                <button onClick={() => setConfirmOn(false)} disabled={saving}
                  className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-600">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <Toggle size="md" checked={enabled} onChange={handleToggle} disabled={loading || saving}
              label="Automated scraping for all categories" />
          )}
        </div>
      </div>
    </section>
  );
}
