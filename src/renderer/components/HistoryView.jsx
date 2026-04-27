import React, { useState } from 'react';
import { History, RotateCcw, CheckCircle2, XCircle, AlertCircle, Loader2 } from 'lucide-react';

const STATUS_META = {
  applied:    { icon: CheckCircle2, color: 'text-green-400',  label: 'Applied' },
  rolled_back:{ icon: XCircle,      color: 'text-slate-500',  label: 'Rolled Back' },
  partial:    { icon: AlertCircle,  color: 'text-amber-400',  label: 'Partial' },
  failed:     { icon: XCircle,      color: 'text-red-400',    label: 'Failed' },
};

function HistoryEntry({ entry, onRollback }) {
  const [rolling, setRolling] = useState(false);
  const { icon: StatusIcon, color, label } = STATUS_META[entry.status] ?? STATUS_META.applied;

  async function handleRollback() {
    setRolling(true);
    await onRollback(entry.id);
    setRolling(false);
  }

  return (
    <div className="card flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <StatusIcon size={16} className={`${color} shrink-0`} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-200 truncate">{entry.title}</p>
            <p className="text-xs text-slate-500">
              {new Date(entry.appliedAt).toLocaleString()} · {entry.category}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs font-medium ${color}`}>{label}</span>
          {entry.status === 'applied' && (
            <button
              onClick={handleRollback}
              disabled={rolling}
              className="btn-danger flex items-center gap-1"
            >
              {rolling ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
              Rollback
            </button>
          )}
        </div>
      </div>

      {entry.errors?.length > 0 && (
        <div className="text-xs text-amber-400 bg-amber-950/30 border border-amber-900 px-3 py-2 rounded-lg">
          ⚠ Partial errors: {entry.errors.join('; ')}
        </div>
      )}

      {entry.rolledBackAt && (
        <p className="text-xs text-slate-600">
          Rolled back: {new Date(entry.rolledBackAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}

export default function HistoryView({ changes, onRollback }) {
  if (!changes?.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-600">
        <History size={40} className="opacity-30" />
        <p className="text-sm">No changes have been applied yet.</p>
        <p className="text-xs">Applied changes will appear here with rollback options.</p>
      </div>
    );
  }

  const sorted = [...changes].sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));

  const applied = sorted.filter((c) => c.status === 'applied').length;
  const rolledBack = sorted.filter((c) => c.status === 'rolled_back').length;

  return (
    <div className="max-w-3xl mx-auto p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-100">Change History</h2>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-green-400 font-medium">{applied} active</span>
          {rolledBack > 0 && <span className="text-slate-500">{rolledBack} rolled back</span>}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {sorted.map((entry) => (
          <HistoryEntry key={entry.id + entry.appliedAt} entry={entry} onRollback={onRollback} />
        ))}
      </div>
    </div>
  );
}
