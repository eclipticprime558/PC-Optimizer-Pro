import React from 'react';
import { Gamepad2, Briefcase, Cpu, Zap, ShieldCheck, Settings } from 'lucide-react';

export default function SetupWizard({ profile, settings, onProfileChange, onStart, onGoToSettings }) {
  const hasKey = Boolean(settings?.apiKey || import.meta.env?.VITE_ANTHROPIC_API_KEY);

  return (
    <div className="flex flex-col items-center justify-center min-h-full p-8 gap-8">
      {/* Logo */}
      <div className="text-center">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-900/50">
          <Cpu size={32} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold text-slate-100">PC Optimizer Pro</h1>
        <p className="text-slate-400 mt-2 text-sm max-w-md">
          AI-powered optimization for gaming &amp; business PCs. Analyzes your hardware, writes actual game config files,
          and applies safe Windows tweaks — all with your approval.
        </p>
      </div>

      {/* Advantages */}
      <div className="grid grid-cols-3 gap-3 max-w-2xl w-full">
        {[
          { icon: Zap, label: 'Writes Game Configs', sub: 'Actually changes in-game settings for max FPS' },
          { icon: ShieldCheck, label: 'Safe by Design', sub: 'Restore point created before every change' },
          { icon: Cpu, label: 'Any GPU', sub: 'Works with NVIDIA, AMD and Intel Arc' },
        ].map(({ icon: Icon, label, sub }) => (
          <div key={label} className="card text-center py-4">
            <Icon size={20} className="text-blue-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-200">{label}</p>
            <p className="text-xs text-slate-500 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {/* Mode selection */}
      <div className="w-full max-w-md">
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-3 text-center">
          Select Optimization Mode
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => onProfileChange('gaming')}
            className={`card flex flex-col items-center gap-2 py-5 cursor-pointer transition-all border-2
              ${profile === 'gaming'
                ? 'border-purple-500 bg-purple-950/30'
                : 'border-slate-800 hover:border-slate-600'
              }`}
          >
            <Gamepad2 size={28} className={profile === 'gaming' ? 'text-purple-400' : 'text-slate-500'} />
            <span className={`font-semibold text-sm ${profile === 'gaming' ? 'text-purple-300' : 'text-slate-400'}`}>
              Gaming PC
            </span>
            <span className="text-xs text-slate-600 text-center leading-tight">
              FPS boost, game configs, GPU &amp; CPU tuning
            </span>
          </button>

          <button
            onClick={() => onProfileChange('business')}
            className={`card flex flex-col items-center gap-2 py-5 cursor-pointer transition-all border-2
              ${profile === 'business'
                ? 'border-blue-500 bg-blue-950/30'
                : 'border-slate-800 hover:border-slate-600'
              }`}
          >
            <Briefcase size={28} className={profile === 'business' ? 'text-blue-400' : 'text-slate-500'} />
            <span className={`font-semibold text-sm ${profile === 'business' ? 'text-blue-300' : 'text-slate-400'}`}>
              Business PC
            </span>
            <span className="text-xs text-slate-600 text-center leading-tight">
              Cleanup, startup speed, privacy &amp; stability
            </span>
          </button>
        </div>
      </div>

      {/* API Key warning */}
      {!hasKey && (
        <div className="flex items-center gap-3 bg-amber-950/50 border border-amber-800 rounded-xl px-4 py-3 max-w-md w-full">
          <Settings size={16} className="text-amber-400 shrink-0" />
          <div className="flex-1 text-xs text-amber-300">
            Anthropic API key required. Add it in Settings before scanning.
          </div>
          <button onClick={onGoToSettings} className="text-xs text-amber-400 underline font-medium shrink-0">
            Open Settings
          </button>
        </div>
      )}

      <button
        onClick={onStart}
        disabled={!hasKey}
        className="btn-primary text-base px-10 py-3 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Scan My PC →
      </button>

      <button onClick={onGoToSettings} className="text-xs text-slate-600 hover:text-slate-400 underline">
        Settings
      </button>
    </div>
  );
}
