import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import SetupWizard from './components/SetupWizard';
import ScanningView from './components/ScanningView';
import RecommendationsView from './components/RecommendationsView';
import HardwareView from './components/HardwareView';
import GameSetup from './components/GameSetup';
import SettingsView from './components/SettingsView';
import HistoryView from './components/HistoryView';

const V = {
  SETUP: 'setup',
  SCANNING: 'scanning',
  GAME_SELECT: 'gameSelect',
  ANALYZING: 'analyzing',
  RESULTS: 'results',
  HARDWARE: 'hardware',
  HISTORY: 'history',
  SETTINGS: 'settings',
};

function AnalyzingView({ status }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6">
      <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      <div className="text-center">
        <p className="text-xl font-semibold text-slate-100 mb-2">Analyzing your system</p>
        <p className="text-slate-400 text-sm">{status}</p>
      </div>
      <p className="text-xs text-slate-600 max-w-xs text-center">
        Claude AI is reviewing your hardware profile and generating personalized recommendations...
      </p>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState(V.SETUP);
  const [hardware, setHardware] = useState(null);
  const [detectedGames, setDetectedGames] = useState([]);
  const [selectedGames, setSelectedGames] = useState([]);
  const [profile, setProfile] = useState('gaming');
  const [fpsTarget, setFpsTarget] = useState(144);
  const [qualityPreference, setQualityPreference] = useState('balanced');
  const [recommendations, setRecommendations] = useState([]);
  const [gameSettings, setGameSettings] = useState({});
  const [systemAnalysis, setSystemAnalysis] = useState('');
  const [appliedChanges, setAppliedChanges] = useState([]);
  const [settings, setSettings] = useState({ apiKey: '' });
  const [scanProgress, setScanProgress] = useState({ step: '', percent: 0 });
  const [analysisStatus, setAnalysisStatus] = useState('');
  const [hasScanned, setHasScanned] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    window.electronAPI.getSettings().then(setSettings).catch(() => {});
    window.electronAPI.getHistory().then(setAppliedChanges).catch(() => {});
  }, []);

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  const handleStartScan = useCallback(async () => {
    setView(V.SCANNING);

    try {
      setScanProgress({ step: 'Reading CPU, GPU, RAM, Storage...', percent: 25 });
      const hw = await window.electronAPI.scanHardware();
      setHardware(hw);

      if (profile === 'gaming') {
        setScanProgress({ step: 'Detecting Steam, Epic, GOG, Riot games...', percent: 65 });
        const games = await window.electronAPI.detectGames();
        setDetectedGames(games);
        setScanProgress({ step: 'Scan complete!', percent: 100 });
        setTimeout(() => setView(V.GAME_SELECT), 600);
      } else {
        setScanProgress({ step: 'Scan complete!', percent: 100 });
        setTimeout(() => runAnalysis(hw, [], 'business'), 600);
      }
    } catch (err) {
      showToast(err.message || 'Scan failed', 'error');
      setView(V.SETUP);
    }
  }, [profile]);

  const runAnalysis = useCallback(async (hw, games, mode) => {
    setView(V.ANALYZING);
    setAnalysisStatus('Sending hardware profile to Claude AI...');

    try {
      setAnalysisStatus('Getting personalized recommendations — this takes 10–20 seconds...');
      const result = await window.electronAPI.getRecommendations(
        mode, games, fpsTarget, qualityPreference
      );
      setRecommendations(result.recommendations ?? []);
      setGameSettings(result.gameSettings ?? {});
      setSystemAnalysis(result.systemAnalysis ?? '');
      setHasScanned(true);
      setView(V.RESULTS);
    } catch (err) {
      showToast(err.message || 'Failed to get recommendations. Check your API key in Settings.', 'error');
      setView(profile === 'gaming' ? V.GAME_SELECT : V.SETUP);
    }
  }, [fpsTarget, qualityPreference, profile]);

  const handleApplyChange = useCallback(async (rec) => {
    const result = await window.electronAPI.applyChange(rec);
    if (result.success) {
      const history = await window.electronAPI.getHistory();
      setAppliedChanges(history);
      setRecommendations((prev) => prev.map((r) => r.id === rec.id ? { ...r, applied: true } : r));
      showToast(`Applied: ${rec.title}`);
    } else {
      showToast(result.error || 'Failed to apply change', 'error');
    }
    return result;
  }, []);

  const handleApplyAll = useCallback(async (recs) => {
    let applied = 0;
    for (const rec of recs) {
      const result = await window.electronAPI.applyChange(rec);
      if (result.success) {
        applied++;
        setRecommendations((prev) => prev.map((r) => r.id === rec.id ? { ...r, applied: true } : r));
      }
    }
    const history = await window.electronAPI.getHistory();
    setAppliedChanges(history);
    showToast(`Applied ${applied} of ${recs.length} changes`);
  }, []);

  const handleRollback = useCallback(async (changeId) => {
    const result = await window.electronAPI.rollbackChange(changeId);
    if (result.success) {
      const history = await window.electronAPI.getHistory();
      setAppliedChanges(history);
      showToast('Change rolled back successfully');
    } else {
      showToast(result.error || 'Rollback failed', 'error');
    }
  }, []);

  const handleSaveSettings = useCallback(async (newSettings) => {
    await window.electronAPI.saveSettings(newSettings);
    setSettings(newSettings);
    showToast('Settings saved');
  }, []);

  const sidebarVisible = view !== V.SETUP && view !== V.SCANNING && view !== V.ANALYZING;

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {sidebarVisible && (
        <Sidebar
          currentView={view}
          onNavigate={setView}
          hasScanned={hasScanned}
          profile={profile}
          appliedCount={appliedChanges.filter((c) => c.status === 'applied').length}
        />
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        {sidebarVisible && <Header hardware={hardware} profile={profile} systemAnalysis={systemAnalysis} />}

        <main className="flex-1 overflow-y-auto">
          {view === V.SETUP && (
            <SetupWizard
              profile={profile}
              settings={settings}
              onProfileChange={setProfile}
              onStart={handleStartScan}
              onGoToSettings={() => setView(V.SETTINGS)}
            />
          )}

          {view === V.SCANNING && <ScanningView progress={scanProgress} />}

          {view === V.GAME_SELECT && (
            <GameSetup
              games={detectedGames}
              selectedGames={selectedGames}
              fpsTarget={fpsTarget}
              qualityPreference={qualityPreference}
              onSelectionChange={setSelectedGames}
              onFpsChange={setFpsTarget}
              onQualityChange={setQualityPreference}
              onAnalyze={() => runAnalysis(hardware, selectedGames, 'gaming')}
              onBack={() => setView(V.SETUP)}
            />
          )}

          {view === V.ANALYZING && <AnalyzingView status={analysisStatus} />}

          {view === V.RESULTS && (
            <RecommendationsView
              recommendations={recommendations}
              gameSettings={gameSettings}
              systemAnalysis={systemAnalysis}
              onApply={handleApplyChange}
              onApplyAll={handleApplyAll}
              onRescan={() => setView(V.SETUP)}
            />
          )}

          {view === V.HARDWARE && <HardwareView hardware={hardware} />}

          {view === V.HISTORY && (
            <HistoryView changes={appliedChanges} onRollback={handleRollback} />
          )}

          {view === V.SETTINGS && (
            <SettingsView
              settings={settings}
              onSave={handleSaveSettings}
              onBack={() => setView(hasScanned ? V.RESULTS : V.SETUP)}
            />
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium z-50 transition-all animate-in
            ${toast.type === 'error'
              ? 'bg-red-950 border-red-800 text-red-200'
              : 'bg-green-950 border-green-800 text-green-200'
            }`}
        >
          {toast.type === 'error' ? '✕' : '✓'} {toast.message}
        </div>
      )}
    </div>
  );
}
