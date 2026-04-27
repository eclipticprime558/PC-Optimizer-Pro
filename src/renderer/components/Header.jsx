import React from 'react';
import { Cpu, Gamepad2, Briefcase } from 'lucide-react';

export default function Header({ hardware, profile, systemAnalysis }) {
  return (
    <header className="flex items-center justify-between px-6 py-3 border-b border-slate-800 bg-slate-950 shrink-0">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Cpu size={16} className="text-white" />
        </div>
        <div>
          <span className="font-bold text-slate-100 text-sm">PC Optimizer Pro</span>
          {hardware && (
            <p className="text-xs text-slate-500 leading-none mt-0.5">
              {hardware.cpu?.brand} · {hardware.gpu?.model}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {profile === 'gaming' ? (
          <span className="flex items-center gap-1.5 text-xs font-medium text-purple-400 bg-purple-950 border border-purple-800 px-3 py-1 rounded-full">
            <Gamepad2 size={12} /> Gaming Mode
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs font-medium text-blue-400 bg-blue-950 border border-blue-800 px-3 py-1 rounded-full">
            <Briefcase size={12} /> Business Mode
          </span>
        )}
      </div>
    </header>
  );
}
