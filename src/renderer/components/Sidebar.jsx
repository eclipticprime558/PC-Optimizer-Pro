import React from 'react';
import { LayoutDashboard, Cpu, Gamepad2, History, Settings, ChevronRight } from 'lucide-react';

const ITEMS = [
  { id: 'results',   label: 'Recommendations', icon: LayoutDashboard, requiresScan: true },
  { id: 'hardware',  label: 'Hardware',         icon: Cpu,             requiresScan: true },
  { id: 'gameSelect',label: 'Games',            icon: Gamepad2,        requiresScan: true, gamingOnly: true },
  { id: 'history',   label: 'History',          icon: History,         requiresScan: false },
  { id: 'settings',  label: 'Settings',         icon: Settings,        requiresScan: false },
];

export default function Sidebar({ currentView, onNavigate, hasScanned, profile, appliedCount }) {
  return (
    <aside className="w-56 flex flex-col bg-slate-900 border-r border-slate-800 shrink-0">
      <div className="p-4 border-b border-slate-800">
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Navigation</p>
      </div>

      <nav className="flex-1 p-3 flex flex-col gap-1">
        {ITEMS.map(({ id, label, icon: Icon, requiresScan, gamingOnly }) => {
          if (gamingOnly && profile !== 'gaming') return null;
          const disabled = requiresScan && !hasScanned;
          const active = currentView === id;

          return (
            <button
              key={id}
              onClick={() => !disabled && onNavigate(id)}
              disabled={disabled}
              className={`nav-item w-full text-left ${active ? 'active' : ''} ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
            >
              <Icon size={16} />
              <span className="flex-1">{label}</span>
              {id === 'history' && appliedCount > 0 && (
                <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full font-semibold">
                  {appliedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800">
        <p className="text-xs text-slate-600 text-center">v1.0.0 · AI-Powered</p>
      </div>
    </aside>
  );
}
