import React, { useState } from 'react';
import {
  X,
  Crown,
  KeyRound,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Shield,
  RotateCcw,
  FastForward,
} from 'lucide-react';
import { LicenseStatus, openBuyLicensePage, TRIAL_LABEL } from '../services/license';

interface LicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: LicenseStatus | null;
  onActivate: (key: string) => Promise<{ success: boolean; message: string }>;
  onDeactivate: () => Promise<void>;
  onSimulateExpired?: () => Promise<void>;
  onResetTrial?: () => Promise<void>;
}

export const LicenseModal: React.FC<LicenseModalProps> = ({
  isOpen,
  onClose,
  status,
  onActivate,
  onDeactivate,
  onSimulateExpired,
  onResetTrial,
}) => {
  const [keyInput, setKeyInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showDevTools, setShowDevTools] = useState(false);

  if (!isOpen) return null;

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) {
      setErrorMessage('Please enter a license key.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const result = await onActivate(keyInput);
      if (result.success) {
        setSuccessMessage(result.message);
        setKeyInput('');
      } else {
        setErrorMessage(result.message);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Activation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeactivate = async () => {
    if (window.confirm('Are you sure you want to deactivate your license on this device?')) {
      setIsSubmitting(true);
      try {
        await onDeactivate();
        setSuccessMessage('License deactivated.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const maskKey = (key?: string) => {
    if (!key) return '';
    if (key.length <= 8) return '••••••••';
    return `${key.slice(0, 4)}-••••-••••-${key.slice(-4)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-[390px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-white shadow-sm">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                License & Subscription
              </h3>
              <p className="text-[10px] text-slate-400">RecordKar Pro Access</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Status Banner */}
          {status?.isLifetime ? (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-200/80">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs shadow-sm">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-emerald-950">Lifetime License Active</h4>
                    <p className="text-[10px] text-emerald-700">All features unlocked forever</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                  PRO
                </span>
              </div>
              <div className="mt-3 pt-2.5 border-t border-emerald-200/60 flex items-center justify-between text-[11px] text-slate-600">
                <span className="font-mono text-[10px] text-slate-500">
                  {maskKey(status.licenseKey)}
                </span>
                <button
                  type="button"
                  onClick={handleDeactivate}
                  disabled={isSubmitting}
                  className="text-[10px] text-rose-600 hover:underline cursor-pointer"
                >
                  Deactivate
                </button>
              </div>
            </div>
          ) : status?.isTrial ? (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 border border-indigo-200/80">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  Free {status.trialLabel} Trial Active
                </div>
                <span className="text-[10px] font-semibold text-indigo-600 bg-white px-2 py-0.5 rounded-full border border-indigo-100 shadow-2xs">
                  {status.formattedTimeLeft} left
                </span>
              </div>
              <p className="text-[11px] text-indigo-950/70 leading-relaxed">
                Enjoy full access to all studio recording and editing features during your {status.trialLabel.toLowerCase()} free trial.
              </p>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
              <div className="flex items-center gap-2 text-rose-800 text-xs font-bold mb-1">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                {status?.trialLabel || TRIAL_LABEL} Trial Has Expired
              </div>
              <p className="text-[11px] text-rose-700">
                Please purchase a lifetime key or enter your existing key to resume recording.
              </p>
            </div>
          )}

          {/* Buy Link CTA (if not lifetime) */}
          {!status?.isLifetime && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={openBuyLicensePage}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-500 via-rose-600 to-indigo-600 hover:from-rose-600 hover:to-indigo-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-md shadow-rose-500/20 active:scale-[0.98] transition cursor-pointer"
              >
                <span>Buy Lifetime License Key</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <p className="text-[10px] text-center text-slate-400">
                Secure checkout via Dodo Payments • One-time purchase
              </p>
            </div>
          )}

          {/* Activate Form (if not lifetime) */}
          {!status?.isLifetime && (
            <form onSubmit={handleActivate} className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-medium text-slate-600 flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-slate-400" />
                Enter Activation License Key:
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="Paste your key here..."
                  disabled={isSubmitting}
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition"
                />
                <button
                  type="submit"
                  disabled={isSubmitting || !keyInput.trim()}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] disabled:opacity-40 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Activate'}
                </button>
              </div>

              {errorMessage && (
                <div className="flex items-start gap-1.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                  <span>{successMessage}</span>
                </div>
              )}
            </form>
          )}

          {/* Developer / Testing Options Toggle */}
          <div className="pt-2 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => setShowDevTools(!showDevTools)}
              className="text-[10px] text-slate-400 hover:text-slate-600 underline"
            >
              {showDevTools ? 'Hide Testing Options' : 'Testing options'}
            </button>

            {showDevTools && (
              <div className="mt-2 p-2 bg-slate-50 rounded-lg border border-slate-200 text-left space-y-1.5 text-[10px]">
                <div className="font-semibold text-slate-600">Developer Testing Shortcuts:</div>
                {onSimulateExpired && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onSimulateExpired();
                      setSuccessMessage('Simulated trial expired.');
                    }}
                    className="flex items-center gap-1 text-slate-700 hover:text-rose-600"
                  >
                    <FastForward className="w-3 h-3 text-rose-500" />
                    Simulate {TRIAL_LABEL} Trial Expired
                  </button>
                )}
                {onResetTrial && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onResetTrial();
                      setSuccessMessage(`Reset to fresh ${TRIAL_LABEL.toLowerCase()} trial.`);
                    }}
                    className="flex items-center gap-1 text-slate-700 hover:text-indigo-600"
                  >
                    <RotateCcw className="w-3 h-3 text-indigo-500" />
                    Reset to {TRIAL_LABEL} Free Trial
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setKeyInput('RECORDKAR-PRO-TEST')}
                  className="flex items-center gap-1 text-slate-700 hover:text-emerald-600"
                >
                  <KeyRound className="w-3 h-3 text-emerald-500" />
                  Paste Test Bypass Key (RECORDKAR-PRO-TEST)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <Shield className="w-3 h-3" />
            100% Secure & Private
          </span>
          <span>RecordKar v1.0.3</span>
        </div>
      </div>
    </div>
  );
};
