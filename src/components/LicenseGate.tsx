import React, { useState } from 'react';
import {
  Crown,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { openBuyLicensePage, TRIAL_LABEL } from '../services/license';

interface LicenseGateProps {
  onActivate: (key: string) => Promise<{ success: boolean; message: string }>;
  onResetTrialForTesting?: () => Promise<void>;
}

export const LicenseGate: React.FC<LicenseGateProps> = ({
  onActivate,
  onResetTrialForTesting,
}) => {
  const [keyInput, setKeyInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showTesterTools, setShowTesterTools] = useState(false);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) {
      setErrorMessage('Please enter your license key.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const result = await onActivate(keyInput);
      if (result.success) {
        setSuccessMessage(result.message);
      } else {
        setErrorMessage(result.message);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to activate. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 flex flex-col justify-between min-h-[490px] bg-gradient-to-b from-white via-slate-50 to-slate-100/90 text-slate-800">
      {/* Top Section */}
      <div className="space-y-4">
        {/* Crown & Badge */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-rose-500/20 text-white">
              <Crown className="w-7 h-7 stroke-[2.2]" />
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500 items-center justify-center text-[9px] text-white font-bold">
                ★
              </span>
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-semibold mb-1.5">
            <Sparkles className="w-3 h-3 text-amber-500" />
            {TRIAL_LABEL} Free Trial Ended
          </div>

          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Unlock RecordKar Lifetime
          </h2>
          <p className="text-xs text-slate-500 max-w-[320px] mt-1">
            Your {TRIAL_LABEL.toLowerCase()} free trial has completed. Get unlimited studio recording and editing forever.
          </p>
        </div>

        {/* Feature List */}
        <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center gap-2.5 text-xs text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Unlimited HD, 2K & 4K video recording</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Studio backgrounds, padding & canvas styles</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Built-in timeline editor with split & trim</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>100% private & local — zero server upload</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-700 font-medium text-slate-900">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>One-time purchase • Lifetime updates</span>
          </div>
        </div>

        {/* Purchase Button */}
        <div>
          <button
            type="button"
            onClick={openBuyLicensePage}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-500 via-rose-600 to-indigo-600 hover:from-rose-600 hover:to-indigo-700 active:scale-[0.98] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-md shadow-rose-500/20 transition cursor-pointer"
          >
            <span>Buy Activation License Key</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <p className="text-[10px] text-center text-slate-400 mt-1">
            Instant delivery via email through Dodo Payments
          </p>
        </div>

        {/* Enter Key Form */}
        <form onSubmit={handleActivate} className="space-y-2 pt-1 border-t border-slate-200">
          <label className="block text-[11px] font-medium text-slate-600 flex items-center gap-1">
            <KeyRound className="w-3 h-3 text-slate-400" />
            Already have a license key?
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value);
                setErrorMessage(null);
              }}
              placeholder="Paste license key here..."
              disabled={isSubmitting}
              className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isSubmitting || !keyInput.trim()}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] disabled:opacity-40 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                'Activate'
              )}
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
      </div>

      {/* Footer / Testing Tools Helper */}
      <div className="mt-4 pt-3 border-t border-slate-200/80 text-center">
        {onResetTrialForTesting && (
          <div className="text-[10px] text-slate-400">
            <button
              type="button"
              onClick={() => setShowTesterTools(!showTesterTools)}
              className="hover:text-slate-600 underline"
            >
              {showTesterTools ? 'Hide Developer Options' : 'Testing options'}
            </button>
            {showTesterTools && (
              <div className="mt-2 p-2 bg-slate-100 rounded-lg border border-slate-200 flex flex-col gap-1.5 text-left">
                <p className="text-[10px] text-slate-600 font-medium">Developer Quick Testing:</p>
                <button
                  type="button"
                  onClick={onResetTrialForTesting}
                  className="inline-flex items-center gap-1 text-slate-700 hover:text-indigo-600 text-[10px]"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset {TRIAL_LABEL} Free Trial
                </button>
                <button
                  type="button"
                  onClick={() => setKeyInput('RECORDKAR-PRO-TEST')}
                  className="inline-flex items-center gap-1 text-slate-700 hover:text-indigo-600 text-[10px]"
                >
                  <KeyRound className="w-3 h-3" />
                  Fill test bypass key (RECORDKAR-PRO-TEST)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
