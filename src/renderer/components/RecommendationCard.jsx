import React, { useState } from 'react';
import {
  Zap, Monitor, Gamepad2, Trash2, Wifi, PlayCircle,
  CheckCircle2, ChevronDown, ChevronUp, Loader2,
} from 'lucide-react';

const CATEGORY_META = {
  performance: { icon: Zap,        color: 'text-blue-400',   bg: 'bg-blue-950/40',   label: 'Performance' },
  gaming:      { icon: Gamepad2,   color: 'text-purple-400', bg: 'bg-purple-950/40', label: 'Gaming' },
  visual:      { icon: Monitor,    color: 'text-cyan-400',   bg: 'bg-cyan-950/40',   label: 'Visual' },
  cleanup:     { icon: Trash2,     color: 'text-green-400',  bg: 'bg-green-950/40',  label: 'Cleanup' },
  network:     { icon: Wifi,       color: 'text-yellow-400', bg: 'bg-yellow-950/40', label: 'Network' },
  startup:     { icon: PlayCircle, color: 'text-orange-400', bg: 'bg-orange-950/40', label: 'Startup' },
};

const RISK_META = {
  safe:     { label: 'Safe',     badge: 'badge-safe' },
  moderate: { label: 'Moderate', badge: 'badge-moderate' },
  advanced: { label: 'Advanced', badge: 'badge-advanced' },
};

export default function RecommendationCard({ recommendation, onApply }) {
  const [expanded, setExpanded] = useState(false);
  const [applying, setApplying] = useState(false);
  const [skipped, setSkipped] = useState(false);

  const { icon: Icon, color, bg, label: catLabel } = CATEGORY_META[recommendation.category] ?? CATEGORY_META.performance;
  const risk = RISK_META[recommendation.riskLevel] ?? RISK_META.safe;

  if (skipped) return null;

  async function handleApply() {
    setApplying(true);
    await onApply(recommendation);
    setApplying(false);
  }

  const isApplied = recommendation.applied;

  return (
    <div className={`card flex flex-col gap-3 transition-all border
      ${isApplied ? 'border-green-900 bg-green-950/10' : 'border-slate-800 hover:border-slate-700'}`}
    >
      {/* Top row */}
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${bg}`}>
          <Icon size={18} className={color} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs text-slate-500">{catLabel}</span>
            <span className={risk.badge}>{risk.label}</span>
            {isApplied && (
              <span className="flex items-center gap-1 text-xs text-green-400 font-semibold">
                <CheckCircle2 size={12} /> Applied
              </span>
            )}
          </div>
          <h3 className="font-semibold text-slate-100 text-sm leading-snug">{recommendation.title}</h3>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-slate-400 leading-relaxed">{recommendation.description}</p>

      {/* Benefit */}
      {recommendation.estimatedBenefit && (
        <p className="text-xs text-blue-400 bg-blue-950/30 px-3 py-1.5 rounded-lg border border-blue-900/50">
          ↑ {recommendation.estimatedBenefit}
        </p>
      )}

      {/* Expand to show raw changes */}
      {recommendation.changes?.length > 0 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-xs text-slate-600 hover:text-slate-400 w-fit"
        >
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {expanded ? 'Hide' : 'Show'} technical details ({recommendation.changes.length} change{recommendation.changes.length !== 1 ? 's' : ''})
        </button>
      )}

      {expanded && (
        <div className="bg-slate-950 rounded-lg border border-slate-800 p-3 text-xs font-mono text-slate-500 space-y-1">
          {recommendation.changes.map((c, i) => (
            <div key={i}>
              {c.type === 'registry' && <span>{c.hive}\\{c.path} → {c.name} = {c.value}</span>}
              {c.type === 'service' && <span>Service: {c.serviceName} → {c.startType}</span>}
              {c.type === 'power' && <span>Power Plan → {c.planName}</span>}
              {c.type === 'cleanup' && <span>Clean temp files</span>}
              {c.type === 'game_config' && <span>{c.gameName}: {c.configKey} = {c.configValue}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      {!isApplied && (
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => setSkipped(true)}
            className="btn-secondary py-2 px-4 text-sm"
          >
            Skip
          </button>
          <button
            onClick={handleApply}
            disabled={applying}
            className="btn-success flex-1 flex items-center justify-center gap-2 py-2 text-sm"
          >
            {applying ? (
              <><Loader2 size={14} className="animate-spin" /> Applying...</>
            ) : (
              <>Apply Change</>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
