import React from 'react';
import { DiagnosticForm } from './components/DiagnosticForm';
import { DiagnosticResult } from './components/DiagnosticResult';
import { HistoryView } from './components/HistoryView';
import { VehicleData, DiagnosticResponse } from './types';
import { getDiagnostic } from './services/gemini';
import { Gauge, ShieldCheck, History as HistoryIcon, ChevronLeft, Globe, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { translations, Language } from './translations';

export default function App() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [result, setResult] = React.useState<DiagnosticResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [history, setHistory] = React.useState<any[]>([]);
  const [view, setView] = React.useState<'main' | 'history'>('main');
  const [isScanning, setIsScanning] = React.useState(false);
  const [lang, setLang] = React.useState<Language>(() => {
    const saved = localStorage.getItem('cyber_station_lang');
    return (saved as Language) || 'ru';
  });
  const [isLangMenuOpen, setIsLangMenuOpen] = React.useState(false);

  const t = translations[lang];

  React.useEffect(() => {
    fetchHistory();
  }, []);

  React.useEffect(() => {
    localStorage.setItem('cyber_station_lang', lang);
  }, [lang]);

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/history');
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history);
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
    }
  };

  const handleDiagnostic = async (data: VehicleData) => {
    setIsLoading(true);
    setIsScanning(true);
    setError(null);
    try {
      const response = await getDiagnostic(data, lang);
      setResult(response);

      // Save to history automatically
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, system: response.system, causes: response.causes })
      });
      fetchHistory();
    } catch (err) {
      console.error(err);
      setError(lang === 'ru' ? 'Ошибка при получении данных.' : 'Error fetching data.');
    } finally {
      setIsLoading(false);
      setTimeout(() => setIsScanning(false), 2000);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
    setView('main');
  };

  const isCritical = result?.safetyWarning || result?.causes?.some(c => c.urgency === 'Критическая' || c.urgency === 'Critical');

  const languages: { code: Language; label: string }[] = [
    { code: 'ru', label: 'Русский' },
    { code: 'en', label: 'English' },
    { code: 'de', label: 'Deutsch' },
    { code: 'fr', label: 'Français' },
    { code: 'es', label: 'Español' },
    { code: 'zh', label: '中文' },
  ];

  return (
    <div className={`cyber-bg h-full flex flex-col transition-colors duration-1000 ${isCritical ? 'is-critical bg-red-950/20' : ''}`}>
      {isScanning && (
        <div className="scanner-line" />
      )}

      {/* Header */}
      <header className="border-b border-white/5 bg-slate-950/40 backdrop-blur-xl shrink-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-16 sm:h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group glitch-hover" onClick={reset}>
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-all duration-500 ${isCritical ? 'bg-red-600 shadow-[0_0_20px_rgba(255,75,43,0.4)]' : 'bg-cyan-500 shadow-[0_0_20px_rgba(0,242,255,0.4)]'}`}>
              <Gauge className="text-black" size={24} />
            </div>
            <div className="hidden xs:block">
              <h1 className="text-sm sm:text-xl font-display font-black tracking-tighter text-white leading-none group-hover:neon-text-blue transition-colors uppercase">CYBER SERVICE</h1>
              <p className="text-[8px] sm:text-[10px] font-mono text-slate-500 uppercase tracking-[0.3em] mt-1">Terminal v4.0.0_PRO</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-6">
            {/* Language Selector */}
            <div className="relative">
              <button 
                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                className="flex items-center gap-2 px-2 sm:px-3 py-1.5 glass-morphism rounded-xl border border-white/5 text-[9px] sm:text-[10px] font-mono tracking-widest text-white hover:neon-border-blue transition-all uppercase"
              >
                <Globe size={12} className="neon-text-blue" />
                <span className="hidden xs:inline">{languages.find(l => l.code === lang)?.label}</span>
                <span className="xs:hidden">{lang.toUpperCase()}</span>
                <ChevronDown size={10} className={`transition-transform ${isLangMenuOpen ? 'rotate-180' : ''}`} />
              </button>
              
              <AnimatePresence>
                {isLangMenuOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full right-0 mt-2 w-32 sm:w-40 glass-morphism rounded-xl border border-white/5 py-2 z-50 overflow-hidden shadow-2xl"
                  >
                    {languages.map((l) => (
                      <button
                        key={l.code}
                        onClick={() => {
                          setLang(l.code);
                          setIsLangMenuOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 text-[9px] sm:text-[10px] font-mono tracking-widest hover:bg-cyan-500/10 transition-colors ${lang === l.code ? 'neon-text-blue' : 'text-slate-400'}`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button 
              onClick={() => setView(view === 'history' ? 'main' : 'history')}
              className={`flex items-center gap-2 text-[9px] sm:text-[10px] font-mono tracking-widest transition-all uppercase ${view === 'history' ? 'neon-text-blue' : 'text-slate-500 hover:text-white'}`}
            >
              <HistoryIcon size={14} /> <span className="hidden xs:inline">{t.history}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:py-12">
        <div className="max-w-5xl mx-auto">
          <AnimatePresence mode="wait">
          {view === 'history' ? (
            <motion.div
              key="history"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <button
                onClick={() => setView('main')}
                className="mb-8 flex items-center gap-2 text-xs font-mono text-slate-500 hover:neon-text-blue transition-colors uppercase tracking-widest"
              >
                <ChevronLeft size={16} />
                {t.terminal}
              </button>
              <HistoryView history={history} />
            </motion.div>
          ) : !result ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto"
            >
              <div className="mb-12 text-center">
                <h2 className="text-4xl font-display font-bold text-white mb-4 uppercase tracking-tight italic">
                  <span className="neon-text-blue">{lang === 'ru' ? 'Диагностический' : 'Diagnostic'}</span> {lang === 'ru' ? 'Модуль' : 'Module'}
                </h2>
                <p className="text-slate-500 font-mono text-sm uppercase tracking-widest opacity-60">{lang === 'ru' ? 'Инициализируйте сканирование систем автомобиля' : 'Initialize vehicle systems scan'}</p>
              </div>
              
              <div className="glass-morphism p-8 md:p-12 rounded-[2rem] relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                <DiagnosticForm onSubmit={handleDiagnostic} isLoading={isLoading} lang={lang} />
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 p-4 bg-red-950/40 border border-red-500/50 rounded-xl text-red-400 text-xs font-mono uppercase tracking-widest text-center"
                >
                  [ERROR]: {error}
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
            >
              <button
                onClick={reset}
                className="mb-8 flex items-center gap-2 text-xs font-mono text-slate-500 hover:neon-text-blue transition-colors uppercase tracking-widest"
              >
                <ChevronLeft size={16} />
                {t.newScan}
              </button>
              <DiagnosticResult result={result} lang={lang} />
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="fixed bottom-0 left-0 right-0 bg-slate-950/80 backdrop-blur-md border-t border-white/5 px-6 py-3 flex items-center justify-between text-[9px] font-mono text-slate-600 z-40 uppercase tracking-[0.2em]">
        <div className="flex gap-8">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 indicator-blink" />
            <span>CORE: {t.online.toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 indicator-blink" />
            <span>NEURAL: CONNECTED</span>
          </div>
        </div>
        <div className="hidden md:flex gap-8">
          <span>LATENCY: 24MS</span>
          <span>REGION: GLOBAL_STATION</span>
        </div>
        <div>
          © 2026 CYBER_STATION // ALL_SYSTEMS_GO
        </div>
      </footer>
    </div>
  );
}
