import React, { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: (pin: string) => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  isOpen,
  onClose,
  onVerified,
}) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setDigits('');
      setError(null);
      setIsVerifying(false);
    }
  }, [isOpen]);

  const verifyPin = async (candidate: string) => {
    if (candidate.length !== 4 || isVerifying) return;
    setIsVerifying(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: candidate }),
      });
      if (res.ok) {
        onVerified(candidate);
      } else {
        setError('არასწორი პინ კოდი');
        setDigits('');
      }
    } catch {
      setError('კავშირის შეცდომა');
      setDigits('');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDigit = (d: string) => {
    if (isVerifying) return;
    setError(null);
    setDigits((prev) => {
      if (prev.length >= 4) return prev;
      const next = prev + d;
      if (next.length === 4) {
        void verifyPin(next);
      }
      return next;
    });
  };

  const handleBackspace = () => {
    if (isVerifying) return;
    setError(null);
    setDigits((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isVerifying]);

  if (!isOpen) return null;

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="w-full max-w-xs rounded-3xl border border-white/15 bg-[#111526] p-6 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              <Lock className="w-4 h-4 text-indigo-300" />
            </div>
            <div>
              <h2
                id="pin-modal-title"
                className="font-display text-base font-bold text-white"
              >
                პინ კოდი
              </h2>
              <p className="text-xs text-slate-400">ადმინ პანელში შესვლა</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="დახურვა"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-digit indicator */}
        <div className="flex items-center justify-center gap-3 py-1">
          {[0, 1, 2, 3].map((slot) => {
            const filled = slot < digits.length;
            return (
              <div
                key={slot}
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-display text-xl font-bold transition-colors ${
                  error
                    ? 'border-rose-400/60 bg-rose-500/10 text-rose-200'
                    : filled
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-white'
                      : 'border-white/12 bg-white/[0.03] text-slate-500'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="text-center text-xs font-medium text-rose-300 -mt-2">
            {error}
          </p>
        )}

        {/* Touch Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleDigit(k)}
              disabled={isVerifying}
              className="min-h-[52px] rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] active:scale-95 font-display text-lg font-semibold text-white transition-all"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setDigits('');
              setError(null);
            }}
            className="min-h-[52px] rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.08] text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            გასუფთავება
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            disabled={isVerifying}
            className="min-h-[52px] rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] active:scale-95 font-display text-lg font-semibold text-white transition-all"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="წაშლა"
            className="min-h-[52px] rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
