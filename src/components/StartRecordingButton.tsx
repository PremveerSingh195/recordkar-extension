import React from 'react';
import { Loader2 } from 'lucide-react';

interface StartRecordingButtonProps {
  onClick: () => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export const StartRecordingButton: React.FC<StartRecordingButtonProps> = ({
  onClick,
  isLoading = false,
  disabled = false,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`group relative w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-white font-semibold text-sm tracking-wide transition-all duration-200 overflow-hidden select-none ${
        disabled || isLoading
          ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none border border-slate-200'
          : 'bg-gradient-to-r from-rose-500 via-rose-600 to-red-600 hover:from-rose-600 hover:via-rose-600 hover:to-red-700 active:from-rose-700 active:to-red-800 shadow-[0_4px_14px_rgba(225,29,72,0.35),inset_0_1px_0_rgba(255,255,255,0.3)] hover:shadow-[0_6px_20px_rgba(225,29,72,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] border border-rose-400/30 cursor-pointer'
      }`}
    >
      {/* Top specular highlight edge for modern glass/depth look */}
      {!disabled && !isLoading && (
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />
      )}

      {/* Subtle diagonal shine sweep on hover */}
      {!disabled && !isLoading && (
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-out pointer-events-none" />
      )}

      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-white" />
          <span className="font-medium">Preparing capture...</span>
        </>
      ) : (
        <>
          {/* Professional camera record indicator */}
          <div className="relative flex items-center justify-center w-5 h-5 rounded-full bg-white/20 border border-white/30 backdrop-blur-xs">
            <span className="absolute w-2 h-2 rounded-full bg-white animate-ping opacity-60" />
            <span className="relative w-2 h-2 rounded-full bg-white shadow-xs" />
          </div>
          <span>Start Recording</span>
        </>
      )}
    </button>
  );
};
