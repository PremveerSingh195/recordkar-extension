import React from 'react';
import { X, Sparkles } from 'lucide-react';

interface CountdownViewProps {
  countdown: number; // 3, 2, 1
  onCancel: () => void;
}

export const CountdownView: React.FC<CountdownViewProps> = ({ countdown, onCancel }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center min-h-[440px] space-y-6 animate-in fade-in zoom-in-95 duration-200">
      {/* Pulse ring wrapper */}
      <div className="relative flex items-center justify-center">
        {/* Outer glowing rings */}
        <div className="absolute w-44 h-44 rounded-full bg-rose-500/15 animate-ping duration-1000 pointer-events-none" />
        <div className="absolute w-36 h-36 rounded-full bg-rose-500/25 animate-pulse pointer-events-none" />

        {/* Center Countdown Circle */}
        <div
          key={countdown}
          className="relative w-28 h-28 rounded-full bg-gradient-to-tr from-rose-600 via-rose-500 to-pink-500 shadow-2xl shadow-rose-600/40 flex items-center justify-center text-white border-4 border-white/90 transform transition-all duration-300 scale-100 animate-in zoom-in-75"
        >
          <span className="text-6xl font-black tracking-tight font-mono select-none drop-shadow-md">
            {countdown}
          </span>
        </div>
      </div>

      {/* Title & subtitle */}
      <div className="space-y-1.5 max-w-[280px]">
        <div className="flex items-center justify-center gap-1.5 text-slate-800 font-bold text-base">
          <span>Starting Recording</span>
          <Sparkles className="w-4 h-4 text-rose-500" />
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Get ready! This window will minimize automatically when recording begins.
        </p>
      </div>

      {/* Cancel button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200/80 active:scale-95 transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Cancel</span>
        </button>
      </div>
    </div>
  );
};
