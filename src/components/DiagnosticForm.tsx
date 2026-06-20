import React from 'react';
import { VehicleData } from '../types';
import { Car, Settings, Activity, Hash, Send, Loader2, Mic, MicOff, Camera, Image as ImageIcon, Sparkles } from 'lucide-react';
import { parseVoiceInput, analyzeDashboardImage } from '../services/gemini';
import { motion } from 'motion/react';
import { translations, Language } from '../translations';

interface Props {
  onSubmit: (data: VehicleData) => void;
  isLoading: boolean;
  lang: Language;
}

export const DiagnosticForm: React.FC<Props> = ({ onSubmit, isLoading, lang }) => {
  const t = translations[lang];
  const [isListening, setIsListening] = React.useState(false);
  const [isAnalyzingImage, setIsAnalyzingImage] = React.useState(false);
  const [voiceStatus, setVoiceStatus] = React.useState('');
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [formData, setFormData] = React.useState<VehicleData>({
    brand: '',
    model: '',
    year: '',
    engineType: lang === 'ru' ? 'Бензин' : 'Gasoline',
    volume: '',
    symptoms: '',
    obdCode: ''
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzingImage(true);
    setVoiceStatus(lang === 'ru' ? 'Анализирую фото приборной панели...' : 'Analyzing dashboard photo...');

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        try {
          const analysis = await analyzeDashboardImage(base64, lang);
          setFormData(prev => ({
            ...prev,
            symptoms: prev.symptoms 
              ? `${prev.symptoms}\n\n[${lang === 'ru' ? 'Анализ панели' : 'Panel Analysis'}]: ${analysis}` 
              : `[${lang === 'ru' ? 'Анализ панели' : 'Panel Analysis'}]: ${analysis}`
          }));
          setVoiceStatus(lang === 'ru' ? 'Индикаторы считаны!' : 'Indicators detected!');
        } catch (err) {
          console.error(err);
          setVoiceStatus(lang === 'ru' ? 'Ошибка анализа.' : 'Analysis error.');
        } finally {
          setIsAnalyzingImage(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      setVoiceStatus('Error reading file.');
      setIsAnalyzingImage(false);
    }
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Browser does not support speech recognition.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'ru' ? 'ru-RU' : lang === 'de' ? 'de-DE' : lang === 'fr' ? 'fr-FR' : lang === 'es' ? 'es-ES' : lang === 'zh' ? 'zh-CN' : 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceStatus(t.listening + '...');
    };

    recognition.onresult = async (event: any) => {
      const transcript = event.results[0][0].transcript;
      setVoiceStatus(lang === 'ru' ? 'Обработка голоса...' : 'Processing voice...');
      try {
        const parsedData = await parseVoiceInput(transcript, lang);
        setFormData(prev => ({
          ...prev,
          ...Object.fromEntries(Object.entries(parsedData).filter(([_, v]) => v !== ''))
        }));
        setVoiceStatus(lang === 'ru' ? 'Готово!' : 'Done!');
      } catch (err) {
        console.error(err);
        setVoiceStatus('Error.');
      }
      setIsListening(false);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <h3 className="text-[10px] font-display font-bold text-white uppercase tracking-[0.2em] italic">
          <span className="neon-text-blue">{t.neuralInput.split(' ')[0]}</span> {t.neuralInput.split(' ').slice(1).join(' ')}
        </h3>
        <div className="flex flex-wrap gap-3">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleImageUpload}
          />
          <button
            type="button"
            disabled={isAnalyzingImage}
            onClick={() => fileInputRef.current?.click()}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-mono font-bold tracking-widest transition-all ${
              isAnalyzingImage 
                ? 'bg-slate-900 text-slate-600 cursor-not-allowed' 
                : 'neon-button-blue'
            }`}
          >
            {isAnalyzingImage ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
            {isAnalyzingImage ? t.analyzing.split(' ')[0] : t.photoScan}
          </button>
          <button
            type="button"
            onClick={startListening}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-mono font-bold tracking-widest transition-all ${
              isListening 
                ? 'bg-red-600 text-black shadow-[0_0_20px_#ff4b2b] animate-pulse' 
                : 'neon-button-blue'
            }`}
          >
            {isListening ? <MicOff size={14} /> : <Mic size={14} />}
            {isListening ? t.listening : t.voiceCommand}
          </button>
        </div>
      </div>

      {voiceStatus && (
        <motion.div 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3 text-[10px] font-mono neon-text-blue uppercase bg-cyan-500/5 p-3 rounded-xl border border-cyan-500/20 mb-8"
        >
          <Sparkles size={14} className="shrink-0 animate-pulse" />
          {voiceStatus}
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          <label className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-2 tracking-widest">
            <Car size={14} className="neon-text-blue" /> {t.brand}
          </label>
          <input
            required
            name="brand"
            value={formData.brand}
            onChange={handleChange}
            placeholder="MERCEDES-BENZ"
            className="w-full bg-slate-950/50 border border-white/5 rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-slate-800 focus:outline-none neon-border-blue transition-all"
          />
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-2 tracking-widest">
            <Car size={14} className="neon-text-blue" /> {t.model}
          </label>
          <input
            required
            name="model"
            value={formData.model}
            onChange={handleChange}
            placeholder="W124"
            className="w-full bg-slate-950/50 border border-white/5 rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-slate-800 focus:outline-none neon-border-blue transition-all"
          />
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-2 tracking-widest">
            <Activity size={14} className="neon-text-blue" /> {t.year}
          </label>
          <input
            required
            name="year"
            value={formData.year}
            onChange={handleChange}
            placeholder="1994"
            className="w-full bg-slate-950/50 border border-white/5 rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-slate-800 focus:outline-none neon-border-blue transition-all"
          />
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-2 tracking-widest">
            <Settings size={14} className="neon-text-blue" /> {t.engineType}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'gasoline', label: lang === 'ru' ? 'БЕНЗИН' : 'GASOLINE' },
              { id: 'diesel', label: lang === 'ru' ? 'ДИЗЕЛЬ' : 'DIESEL' },
              { id: 'hybrid', label: lang === 'ru' ? 'ГИБРИД' : 'HYBRID' },
              { id: 'electric', label: lang === 'ru' ? 'ЭЛЕКТРО' : 'ELECTRIC' }
            ].map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => setFormData({ ...formData, engineType: type.label })}
                className={`py-3 px-2 rounded-xl border font-mono text-[9px] uppercase tracking-widest transition-all duration-300 ${
                  formData.engineType === type.label 
                    ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400 shadow-[0_0_15px_rgba(0,242,255,0.2)]' 
                    : 'bg-white/5 border-white/5 text-slate-500 hover:border-white/20'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-2 tracking-widest">
            <Settings size={14} className="neon-text-blue" /> {t.volume}
          </label>
          <input
            required
            name="volume"
            value={formData.volume}
            onChange={handleChange}
            placeholder="2.2L"
            className="w-full bg-slate-950/50 border border-white/5 rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-slate-800 focus:outline-none neon-border-blue transition-all"
          />
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-2 tracking-widest">
            <Hash size={14} className="neon-text-blue" /> {t.obdCode}
          </label>
          <input
            name="obdCode"
            value={formData.obdCode}
            onChange={handleChange}
            placeholder="P0300"
            className="w-full bg-slate-950/50 border border-white/5 rounded-xl px-4 py-3.5 text-sm text-white font-mono placeholder:text-slate-800 focus:outline-none neon-border-blue transition-all"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-2 tracking-widest">
          <Activity size={14} className="neon-text-blue" /> {t.symptoms}
        </label>
        <textarea
          required
          name="symptoms"
          value={formData.symptoms}
          onChange={handleChange}
          rows={4}
          placeholder={t.describeSymptoms}
          className="w-full bg-slate-950/50 border border-white/5 rounded-2xl px-5 py-4 text-sm text-white placeholder:text-slate-800 focus:outline-none neon-border-blue transition-all resize-none"
        />
      </div>

      <button
        disabled={isLoading}
        type="submit"
        className="w-full neon-button-blue py-5 rounded-2xl font-display font-black uppercase tracking-[0.3em] flex items-center justify-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed group relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" size={24} />
            {t.scanning}
          </>
        ) : (
          <>
            <Send size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            {t.diagnose}
          </>
        )}
      </button>
    </form>
  );
};
