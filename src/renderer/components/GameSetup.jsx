import React from 'react';
import { Gamepad2, CheckSquare, Square, ArrowLeft, Zap } from 'lucide-react';

const FPS_OPTIONS = [60, 120, 144, 165, 240, 0];
const QUALITY_OPTIONS = [
  { id: 'performance', label: 'Max FPS', desc: 'Lowest settings, highest framerate' },
  { id: 'balanced', label: 'Balanced', desc: 'Good FPS with decent visuals' },
  { id: 'quality', label: 'Max Quality', desc: 'Best visuals, target FPS is a guide' },
];

export default function GameSetup({
  games, selectedGames, fpsTarget, qualityPreference,
  onSelectionChange, onFpsChange, onQualityChange, onAnalyze, onBack,
}) {
  const toggle = (game) => {
    const name = typeof game === 'string' ? game : game.name;
    onSelectionChange((prev) =>
      prev.includes(name) ? prev.filter((g) => g !== name) : [...prev, name]
    );
  };

  const supported = games.filter((g) => g.supported);
  const others = games.filter((g) => !g.supported);

  return (
    <div className="max-w-3xl mx-auto p-6 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="btn-secondary py-2 px-3">
          <ArrowLeft size={16} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-100">Configure Gaming Optimization</h2>
          <p className="text-sm text-slate-400">
            {games.length} games detected · Select which to optimize
          </p>
        </div>
      </div>

      {/* FPS Target */}
      <div className="card">
        <p className="text-sm font-semibold text-slate-300 mb-3">Target Framerate</p>
        <div className="flex gap-2 flex-wrap">
          {FPS_OPTIONS.map((fps) => (
            <button
              key={fps}
              onClick={() => onFpsChange(fps)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors
                ${fpsTarget === fps
                  ? 'bg-blue-600 border-blue-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
            >
              {fps === 0 ? 'Uncapped' : `${fps} FPS`}
            </button>
          ))}
        </div>
      </div>

      {/* Quality preference */}
      <div className="card">
        <p className="text-sm font-semibold text-slate-300 mb-3">Quality Preference</p>
        <div className="grid grid-cols-3 gap-3">
          {QUALITY_OPTIONS.map(({ id, label, desc }) => (
            <button
              key={id}
              onClick={() => onQualityChange(id)}
              className={`p-3 rounded-lg border text-left transition-colors
                ${qualityPreference === id
                  ? 'bg-blue-950/50 border-blue-600 text-blue-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
                }`}
            >
              <p className="font-semibold text-sm">{label}</p>
              <p className="text-xs mt-1 opacity-70">{desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Supported games */}
      {supported.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-slate-300">
              Games with Config Support
              <span className="ml-2 text-xs text-green-400 font-normal">Can write in-game settings</span>
            </p>
            <button
              onClick={() => onSelectionChange(supported.map((g) => g.name))}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              Select All
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {supported.map((game) => {
              const sel = selectedGames.includes(game.name);
              return (
                <button
                  key={game.name}
                  onClick={() => toggle(game)}
                  className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-all
                    ${sel ? 'bg-green-950/30 border-green-700' : 'bg-slate-800 border-slate-700 hover:border-slate-600'}`}
                >
                  {sel ? <CheckSquare size={16} className="text-green-400 shrink-0" /> : <Square size={16} className="text-slate-600 shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">{game.name}</p>
                    <p className="text-xs text-slate-500">{game.platform}</p>
                  </div>
                  <Zap size={12} className={`ml-auto shrink-0 ${sel ? 'text-green-400' : 'text-slate-700'}`} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Other detected games */}
      {others.length > 0 && (
        <div className="card opacity-60">
          <p className="text-sm font-semibold text-slate-400 mb-2">
            Other Detected Games
            <span className="ml-2 text-xs font-normal">OS-level optimizations only</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {others.map((g) => (
              <span key={g.name} className="text-xs bg-slate-800 text-slate-400 px-3 py-1 rounded-full border border-slate-700">
                {g.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {games.length === 0 && (
        <div className="card text-center py-8 text-slate-500">
          <Gamepad2 size={32} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No games detected. Steam, Epic, GOG, and Riot clients were checked.</p>
          <p className="text-xs mt-1">You can still proceed — OS-level gaming optimizations will be applied.</p>
        </div>
      )}

      <button
        onClick={onAnalyze}
        className="btn-primary w-full py-3 text-base"
      >
        Analyze with Claude AI →
      </button>
    </div>
  );
}
