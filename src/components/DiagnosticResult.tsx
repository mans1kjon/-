import React from 'react';
import { DiagnosticResponse } from '../types';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, Zap, Youtube, ExternalLink, FileText, Share2, DollarSign, TrendingDown, Loader2 } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { estimateValueDrop } from '../services/gemini';
import { translations, Language } from '../translations';

interface Props {
  result: DiagnosticResponse;
  lang: Language;
}

const getUrgencyClass = (urgency: string) => {
  const lower = urgency.toLowerCase();
  if (lower.includes('низкая') || lower.includes('low')) return 'text-green-400 border-green-900/50 bg-green-900/10';
  if (lower.includes('средняя') || lower.includes('medium')) return 'text-yellow-400 border-yellow-900/50 bg-yellow-900/10';
  if (lower.includes('критическая') || lower.includes('critical')) return 'text-red-400 border-red-900/50 bg-red-900/10';
  return 'text-slate-400 border-slate-700 bg-slate-800/50';
};

export const DiagnosticResult: React.FC<Props> = ({ result, lang }) => {
  const t = translations[lang];
  const reportRef = React.useRef<HTMLDivElement>(null);
  const [valuation, setValuation] = React.useState<string | null>(null);
  const [isEstimating, setIsEstimating] = React.useState(false);

  const isCritical = result.safetyWarning || result.causes.some(c => {
    const lower = c.urgency.toLowerCase();
    return lower.includes('критическая') || lower.includes('critical');
  });

  const handleEstimateValue = async () => {
    setIsEstimating(true);
    try {
      const estimate = await estimateValueDrop(result.vehicle, result.causes, lang);
      setValuation(estimate);
    } catch (error) {
      console.error(error);
      setValuation(lang === 'ru' ? "Ошибка при оценке стоимости." : "Error estimating value.");
    } finally {
      setIsEstimating(false);
    }
  };

  const generatePDF = async () => {
    if (!reportRef.current) return;

    const element = reportRef.current;
    
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#0a0b10',
        onclone: (clonedDoc) => {
          const style = clonedDoc.createElement('style');
          style.innerHTML = `
            /* Fix for html2canvas oklab/oklch error */
            * {
              color-scheme: dark !important;
            }
            /* Force standard colors for common Tailwind 4 classes */
            .text-slate-200 { color: #e2e8f0 !important; }
            .text-slate-300 { color: #cbd5e1 !important; }
            .text-slate-400 { color: #94a3b8 !important; }
            .text-slate-500 { color: #64748b !important; }
            .text-slate-600 { color: #475569 !important; }
            .text-slate-700 { color: #334155 !important; }
            .text-slate-800 { color: #1e293b !important; }
            .text-slate-900 { color: #0f172a !important; }
            .text-slate-950 { color: #020617 !important; }
            
            .bg-slate-800 { background-color: #1e293b !important; }
            .bg-slate-900 { background-color: #0f172a !important; }
            .bg-slate-950 { background-color: #020617 !important; }
            
            .border-slate-700 { border-color: #334155 !important; }
            .border-slate-800 { border-color: #1e293b !important; }
            
            .text-red-400 { color: #f87171 !important; }
            .text-red-500 { color: #ef4444 !important; }
            .text-yellow-400 { color: #fbbf24 !important; }
            .text-yellow-500 { color: #f59e0b !important; }
            .text-green-400 { color: #4ade80 !important; }
            .text-emerald-500 { color: #10b981 !important; }
            
            .neon-text-blue { color: #00f2ff !important; text-shadow: 0 0 5px #00f2ff !important; }
            .neon-text-red { color: #ff4b2b !important; text-shadow: 0 0 5px #ff4b2b !important; }
            
            /* Remove color-mix which often uses oklab */
            [class*="bg-"], [class*="text-"], [class*="border-"] {
              color-mix: none !important;
            }
          `;
          clonedDoc.head.appendChild(style);
        }
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Cyber_Diagnostic_${result.vehicle.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
      console.error('PDF Generation Error:', error);
      alert('Error generating PDF.');
    }
  };

  const shareToWhatsApp = () => {
    const summary = `*CYBER SERVICE STATION REPORT*\n\n` +
      `🚗 *${t.brand.toUpperCase()}:* ${result.vehicle}\n` +
      `⚙️ *${lang === 'ru' ? 'СИСТЕМА' : 'SYSTEM'}:* ${result.system}\n\n` +
      result.causes.map((c, i) => `${i+1}. *${c.title}*\n   - ${lang === 'ru' ? 'СРОЧНОСТЬ' : 'URGENCY'}: ${c.urgency}\n   - ${lang === 'ru' ? 'ДЕЙСТВИЕ' : 'ACTION'}: ${c.recommendation}`).join('\n\n');
    
    const url = `https://wa.me/?text=${encodeURIComponent(summary)}`;
    window.open(url, '_blank');
  };

  if (result.missingData) {
    return (
      <div className="p-8 glass-morphism rounded-3xl border-yellow-500/30 text-yellow-200 flex gap-6 items-start">
        <Info className="shrink-0 mt-1 text-yellow-500" size={24} />
        <div>
          <h3 className="font-display font-bold text-lg uppercase tracking-wider mb-2">{lang === 'ru' ? 'Недостаточно данных' : 'Insufficient Data'}</h3>
          <p className="text-sm opacity-80 font-mono">{result.requestMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10" ref={reportRef}>
      <div className="text-center py-10 border-b border-white/5 mb-10">
        <h1 className={`text-5xl font-display font-black uppercase tracking-tighter mb-3 italic ${isCritical ? 'neon-text-red' : 'neon-text-blue'}`}>
          {lang === 'ru' ? 'Диагностический отчет' : 'Diagnostic Report'}
        </h1>
        <div className="flex flex-wrap justify-center gap-6 text-[10px] font-mono uppercase tracking-[0.3em]" style={{ color: '#64748b' }}>
          <span>Station: Cyber_01</span>
          <span>•</span>
          <span>Timestamp: {new Date().toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US')}</span>
          <span>•</span>
          <span>Session: {Math.random().toString(36).substr(2, 9).toUpperCase()}</span>
        </div>
      </div>

      {result.safetyWarning && (
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="p-8 border-2 rounded-3xl flex gap-6 items-start shadow-2xl overflow-hidden relative"
          style={{ backgroundColor: 'rgba(255, 75, 43, 0.1)', borderColor: '#ff4b2b', color: '#ff4b2b' }}
        >
          <div className="absolute inset-0 bg-red-600/5 animate-pulse" />
          <ShieldAlert className="shrink-0 animate-pulse relative z-10" size={40} />
          <div className="relative z-10">
            <h3 className="text-2xl font-display font-black uppercase tracking-tighter mb-2 italic">{t.safetyAlert}</h3>
            <p className="text-sm font-mono leading-relaxed uppercase tracking-wide">{result.safetyWarning}</p>
          </div>
        </motion.div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 border-b border-white/5 pb-10">
        <div>
          <h2 className="text-4xl font-display font-black text-white uppercase italic tracking-tight">{result.vehicle}</h2>
          <p className="font-mono text-sm uppercase tracking-[0.4em] mt-2" style={{ color: isCritical ? '#ff4b2b' : '#00f2ff' }}>
            Neural Scan: {result.system}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleEstimateValue}
            disabled={isEstimating}
            className="flex items-center gap-2 px-5 py-2.5 bg-yellow-500/10 hover:bg-yellow-500/20 rounded-xl border border-yellow-500/30 text-[10px] font-mono font-bold text-yellow-500 uppercase tracking-widest transition-all disabled:opacity-50"
          >
            {isEstimating ? <Loader2 size={14} className="animate-spin" /> : <DollarSign size={14} />}
            {t.marketValue}
          </button>
          <button
            onClick={generatePDF}
            className="flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 text-[10px] font-mono font-bold text-white uppercase tracking-widest transition-all"
          >
            <FileText size={14} className="neon-text-blue" />
            {t.exportPdf}
          </button>
          <button
            onClick={shareToWhatsApp}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-xl border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-500 uppercase tracking-widest transition-all"
          >
            <Share2 size={14} />
            WhatsApp
          </button>
        </div>
      </div>

      {valuation && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-8 glass-morphism rounded-[2rem] flex flex-col md:flex-row gap-8 items-center border-yellow-500/30 relative overflow-hidden group"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500/50 to-transparent" />
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center shrink-0 bg-yellow-500/10 border border-yellow-500/20 shadow-[0_0_30px_rgba(234,179,8,0.1)] group-hover:shadow-[0_0_40px_rgba(234,179,8,0.2)] transition-all">
            <TrendingDown className="text-yellow-500" size={40} />
          </div>
          <div className="flex-1 text-center md:text-left">
            <h4 className="text-xs font-mono uppercase tracking-[0.4em] mb-2 text-yellow-500/60">{t.marketImpact}</h4>
            <p className="text-2xl font-display font-black text-yellow-100 uppercase italic tracking-tight leading-tight">{valuation}</p>
            <div className="mt-4 flex gap-4 justify-center md:justify-start">
              <div className="px-3 py-1 bg-yellow-500/5 border border-yellow-500/10 rounded-md text-[9px] font-mono text-yellow-500/70 uppercase tracking-widest">Data_Confidence: High</div>
              <div className="px-3 py-1 bg-yellow-500/5 border border-yellow-500/10 rounded-md text-[9px] font-mono text-yellow-500/70 uppercase tracking-widest">Source: Neural_Market_API</div>
            </div>
          </div>
        </motion.div>
      )}

      <div className="space-y-12">
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-slate-800" />
          <h3 className="text-[10px] font-mono uppercase tracking-[0.6em] text-slate-500 font-bold">{t.detailedAnalysis}</h3>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-800" />
        </div>

        {result.causes.map((cause, idx) => (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.15 }}
            key={idx}
            className="rounded-[2.5rem] overflow-hidden glass-morphism border-white/5 group hover:border-white/10 transition-all duration-500"
          >
            <div className="px-10 py-6 border-b border-white/5 flex flex-wrap items-center justify-between gap-4" style={{ 
              background: (cause.urgency.toLowerCase().includes('критическая') || cause.urgency.toLowerCase().includes('critical'))
                ? 'linear-gradient(90deg, rgba(255, 75, 43, 0.1) 0%, transparent 100%)' 
                : 'linear-gradient(90deg, rgba(0, 242, 255, 0.1) 0%, transparent 100%)',
              color: (cause.urgency.toLowerCase().includes('критическая') || cause.urgency.toLowerCase().includes('critical')) ? '#ff4b2b' : '#00f2ff'
            }}>
              <div className="flex items-center gap-6">
                <div className="w-10 h-10 rounded-lg border border-current flex items-center justify-center font-mono font-black text-lg italic">
                  {idx + 1}
                </div>
                <span className="font-display font-black text-2xl uppercase italic tracking-tight">{cause.title}</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-2 rounded-full border border-current/30 text-[10px] font-mono font-black uppercase tracking-[0.2em] bg-current/5">
                {(cause.urgency.toLowerCase().includes('критическая') || cause.urgency.toLowerCase().includes('critical')) ? <ShieldAlert size={16} /> : <AlertTriangle size={16} />}
                Priority: {cause.urgency}
              </div>
            </div>
            
            <div className="p-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-7 space-y-10">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-1.5 h-1.5 rounded-full bg-current" style={{ color: (cause.urgency.toLowerCase().includes('критическая') || cause.urgency.toLowerCase().includes('critical')) ? '#ff4b2b' : '#00f2ff' }} />
                    <label className="text-[10px] font-mono uppercase tracking-[0.4em] text-slate-500 font-bold">{t.neuralReason}</label>
                  </div>
                  <p className="text-lg leading-relaxed text-slate-200 font-medium pl-4 border-l-2 border-white/5">{cause.reason}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div className="p-6 rounded-3xl bg-white/5 border border-white/5 hover:border-white/10 transition-colors">
                    <label className="text-[10px] font-mono uppercase tracking-[0.3em] block mb-4 text-slate-500 font-bold">{t.hardwareReq}</label>
                    <div className="flex flex-wrap gap-2">
                      {cause.parts.map((part, pIdx) => (
                        <span key={pIdx} className="px-3 py-1.5 bg-slate-950/50 border border-white/5 rounded-lg text-[10px] font-mono text-slate-400 uppercase tracking-widest hover:neon-text-blue transition-colors">
                          {part}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="p-6 rounded-3xl bg-white/5 border border-white/5 hover:border-white/10 transition-colors">
                    <label className="text-[10px] font-mono uppercase tracking-[0.3em] block mb-4 text-slate-500 font-bold">{t.manualCheck}</label>
                    <div className="text-sm font-medium flex gap-4 text-slate-300 leading-relaxed">
                      <Zap size={20} className="shrink-0 mt-0.5 neon-text-blue" />
                      {cause.check}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-10">
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-6 rounded-3xl bg-slate-950/40 border border-white/5">
                    <label className="text-[10px] font-mono uppercase tracking-[0.3em] block mb-3 text-slate-500 font-bold">{t.systemNorms}</label>
                    <p className="text-sm font-mono neon-text-blue font-bold tracking-tight">{cause.norms}</p>
                  </div>
                  <div className="p-6 rounded-3xl bg-slate-950/40 border border-white/5">
                    <label className="text-[10px] font-mono uppercase tracking-[0.3em] block mb-3 text-slate-500 font-bold">{t.costIndex}</label>
                    <p className="text-sm font-display font-black text-slate-200 uppercase italic tracking-widest">{cause.costCategory}</p>
                  </div>
                </div>

                <div className="p-8 rounded-[2rem] bg-gradient-to-br from-white/5 to-transparent border border-white/5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <CheckCircle2 size={60} />
                  </div>
                  <label className="text-[10px] font-mono uppercase tracking-[0.4em] block mb-4 text-slate-500 font-bold">{t.recommendation}</label>
                  <div className="flex items-start gap-4">
                    {(cause.recommendation.toLowerCase().includes('эвакуатор') || cause.recommendation.toLowerCase().includes('tow')) ? (
                      <AlertTriangle size={24} className="text-red-500 shrink-0 mt-1" />
                    ) : (
                      <CheckCircle2 size={24} className="text-emerald-500 shrink-0 mt-1" />
                    )}
                    <span className="font-display font-black text-xl text-white uppercase italic tracking-tight leading-tight">{cause.recommendation}</span>
                  </div>
                </div>

                {cause.videoSearchQuery && (
                  <div className="p-6 rounded-3xl bg-red-500/5 border border-red-500/10 group/video">
                    <label className="text-[10px] font-mono uppercase tracking-[0.3em] block mb-3 text-slate-500 font-bold">{t.visualDb}</label>
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(cause.videoSearchQuery)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 group-hover:neon-text-red transition-all"
                    >
                      <div className="w-12 h-12 rounded-xl bg-red-600 flex items-center justify-center text-black shadow-[0_0_15px_rgba(220,38,38,0.3)] group-hover:shadow-[0_0_25px_rgba(220,38,38,0.5)] transition-all">
                        <Youtube size={24} />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1 line-clamp-1">{cause.videoTitle}</p>
                        <span className="text-xs font-display font-black text-red-500 uppercase italic tracking-widest flex items-center gap-2">
                          Access YouTube.db <ExternalLink size={12} />
                        </span>
                      </div>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="p-6 glass-morphism rounded-2xl text-[10px] font-mono leading-relaxed text-slate-600 uppercase tracking-[0.2em] text-center">
        {t.notice}
      </div>
    </div>
  );
};
