import React, { useState } from 'react';
import { ZoomRecordingStyle } from '../types/recording';
import { Monitor, Sparkles, Check, ArrowRight, X } from 'lucide-react';

interface ZoomStyleModalProps {
  initialStyle: ZoomRecordingStyle;
  onConfirm: (style: ZoomRecordingStyle, remember: boolean) => void;
  onClose: () => void;
}

export const ZoomStyleModal: React.FC<ZoomStyleModalProps> = ({
  initialStyle,
  onConfirm,
  onClose,
}) => {
  const [selectedStyle, setSelectedStyle] = useState<ZoomRecordingStyle>(initialStyle);
  const [rememberPreference, setRememberPreference] = useState(false);

  const handleStart = () => {
    onConfirm(selectedStyle, rememberPreference);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-[390px] bg-[#161922] border border-[#2a2f42] rounded-2xl shadow-2xl p-5 text-white space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-1 border-b border-[#252a3a]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Choose Recording Style</h3>
              <p className="text-[11px] text-slate-400">Select how your video should capture the screen</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-[#252a3a] text-slate-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Options */}
        <div className="space-y-3">
          {/* Normal Recording Option */}
          <div
            onClick={() => setSelectedStyle('normal')}
            className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 relative ${
              selectedStyle === 'normal'
                ? 'bg-emerald-500/10 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                : 'bg-[#1e2230] border-[#2c3245] text-slate-300 hover:border-slate-500 hover:bg-[#23283a]'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                selectedStyle === 'normal'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-[#2a3044] text-slate-400'
              }`}
            >
              <Monitor className="w-5 h-5" />
            </div>
            <div className="flex-1 pr-6">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold text-white">Normal Screen Recording</h4>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Standard full-screen video with a steady, static view throughout. No auto-zooming.
              </p>
            </div>
            {selectedStyle === 'normal' && (
              <div className="absolute right-3.5 top-3.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
            )}
          </div>

          {/* Zoom-in Screen Recording Option */}
          <div
            onClick={() => setSelectedStyle('zoom')}
            className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 relative ${
              selectedStyle === 'zoom'
                ? 'bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-indigo-500/15 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                : 'bg-[#1e2230] border-[#2c3245] text-slate-300 hover:border-slate-500 hover:bg-[#23283a]'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                selectedStyle === 'zoom'
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md'
                  : 'bg-[#2a3044] text-slate-400'
              }`}
            >
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 pr-6">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold text-white">Zoom-in Screen Recording</h4>
                <span className="px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Screen Studio Style
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                When you click somewhere on the display, the camera smoothly zooms in with cinematic animations like Recordly & Better Shot.
              </p>
            </div>
            {selectedStyle === 'zoom' && (
              <div className="absolute right-3.5 top-3.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
            )}
          </div>
        </div>

        {/* Remember choice toggle */}
        <label className="flex items-center gap-2 cursor-pointer pt-1 text-xs text-slate-400 select-none">
          <input
            type="checkbox"
            checked={rememberPreference}
            onChange={(e) => setRememberPreference(e.target.checked)}
            className="w-3.5 h-3.5 rounded accent-emerald-500 cursor-pointer"
          />
          <span>Remember my choice (don&apos;t ask every time)</span>
        </label>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-xl bg-[#232838] hover:bg-[#2c3347] text-slate-300 text-xs font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleStart}
            className="flex-1 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-semibold shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 transition-all transform active:scale-95"
          >
            <span>Start Recording</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
