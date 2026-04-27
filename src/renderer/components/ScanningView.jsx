import React from 'react';
import { Cpu } from 'lucide-react';

export default function ScanningView({ progress }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-8 p-8">
      <div className="relative w-24 h-24">
        <div className="absolute inset-0 rounded-full border-4 border-slate-800" />
        <div
          className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"
          style={{ animationDuration: '1s' }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <Cpu size={32} className="text-blue-400" />
        </div>
      </div>

      <div className="text-center max-w-sm">
        <p className="text-xl font-semibold text-slate-100 mb-2">Scanning your system</p>
        <p className="text-slate-400 text-sm">{progress.step || 'Initializing...'}</p>
      </div>

      <div className="w-64">
        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all duration-500"
            style={{ width: `${progress.percent || 5}%` }}
          />
        </div>
        <p className="text-right text-xs text-slate-600 mt-1">{progress.percent || 0}%</p>
      </div>

      <div className="grid grid-cols-2 gap-3 max-w-xs w-full text-xs text-slate-500">
        {['CPU & GPU', 'RAM & Storage', 'OS & Drivers', 'Installed Games'].map((item, i) => (
          <div key={item} className={`flex items-center gap-2 ${(progress.percent ?? 0) > i * 20 ? 'text-green-400' : ''}`}>
            <span>{(progress.percent ?? 0) > i * 20 ? '✓' : '○'}</span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
