import React from 'react';
import { User, LogIn, Phone, Mail, X } from 'lucide-react';

interface Props {
  onLogin: (user: any) => void;
}

export const AuthModal: React.FC<Props> = ({ onLogin }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [mode, setMode] = React.useState<'choice' | 'phone'>('choice');
  const [phone, setPhone] = React.useState('');
  const [otp, setOtp] = React.useState('');
  const [step, setStep] = React.useState<'phone' | 'otp'>('phone');

  const handleGoogleLogin = async () => {
    const res = await fetch('/api/auth/google/url');
    const { url } = await res.json();
    const popup = window.open(url, 'google_auth', 'width=600,height=700');
    
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        window.removeEventListener('message', handleMessage);
        checkUser();
      }
    };
    window.addEventListener('message', handleMessage);
  };

  const checkUser = async () => {
    const res = await fetch('/api/auth/me');
    const { user } = await res.json();
    if (user) {
      onLogin(user);
      setIsOpen(false);
    }
  };

  const handleSendOtp = async () => {
    await fetch('/api/auth/phone/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    setStep('otp');
  };

  const handleVerifyOtp = async () => {
    const res = await fetch('/api/auth/phone/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, otp })
    });
    if (res.ok) {
      checkUser();
    } else {
      alert("Неверный код");
    }
  };

  if (!isOpen) return (
    <button onClick={() => setIsOpen(true)} className="flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-white transition-colors">
      <LogIn size={14} /> ВХОД / РЕГИСТРАЦИЯ
    </button>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-card w-full max-w-md rounded-2xl p-8 relative">
        <button onClick={() => setIsOpen(false)} className="absolute top-4 right-4 text-slate-500 hover:text-white">
          <X size={20} />
        </button>

        <h2 className="text-2xl font-bold text-white mb-6 text-center">Вход в систему</h2>

        {mode === 'choice' ? (
          <div className="space-y-4">
            <button 
              onClick={handleGoogleLogin}
              className="w-full bg-white text-black font-bold py-3 rounded-lg flex items-center justify-center gap-3 hover:bg-slate-200 transition-colors"
            >
              <Mail size={18} /> Войти через Google
            </button>
            <button 
              onClick={() => setMode('phone')}
              className="w-full bg-slate-800 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-3 hover:bg-slate-700 transition-colors"
            >
              <Phone size={18} /> Войти по номеру телефона
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {step === 'phone' ? (
              <>
                <input 
                  type="tel" 
                  placeholder="+7 (999) 000-00-00" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white outline-none focus:border-sky-500"
                />
                <button 
                  onClick={handleSendOtp}
                  className="w-full bg-sky-600 text-white font-bold py-3 rounded-lg hover:bg-sky-500 transition-colors"
                >
                  Отправить код
                </button>
              </>
            ) : (
              <>
                <input 
                  type="text" 
                  placeholder="Код из SMS (123456)" 
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white outline-none focus:border-sky-500 text-center tracking-widest font-bold"
                />
                <button 
                  onClick={handleVerifyOtp}
                  className="w-full bg-sky-600 text-white font-bold py-3 rounded-lg hover:bg-sky-500 transition-colors"
                >
                  Подтвердить
                </button>
              </>
            )}
            <button onClick={() => setMode('choice')} className="w-full text-slate-500 text-sm hover:text-slate-300">Назад</button>
          </div>
        )}
      </div>
    </div>
  );
};
