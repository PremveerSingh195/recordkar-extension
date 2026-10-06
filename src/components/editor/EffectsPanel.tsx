import React from 'react';
import { Sparkles, Moon, Sun, Film, RotateCcw } from 'lucide-react';
import { TransitionConfig } from '../../types/editor';

interface EffectsPanelProps {
  transitions: TransitionConfig;
  onChange: (updated: Partial<TransitionConfig>) => void;
  onReset: () => void;
}

export const EffectsPanel: React.FC<EffectsPanelProps> = ({
  transitions,
  onChange,
  onReset,
}) => {
  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-5 overflow-y-auto select-none shrink-0 text-slate-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Transitions & FX
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Fade transitions and cinematic vignette
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          title="Reset effects"
          className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-[#202535] transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Video Black Fades */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-1">
          <Film className="w-3.5 h-3.5 text-emerald-400" />
          <span>Cinematic Video Fades</span>
        </h4>

        {/* Fade In from Black */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Sun className="w-3 h-3 text-amber-400" />
              <span>Fade In from Black</span>
            </span>
            <span className="font-mono text-emerald-400 font-semibold text-[11px]">
              {transitions.fadeInBlack > 0 ? `${transitions.fadeInBlack.toFixed(1)}s` : 'Off'}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="3"
            step="0.2"
            value={transitions.fadeInBlack}
            onChange={(e) => onChange({ fadeInBlack: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Fade Out to Black */}
        <div className="space-y-1 pt-2 border-t border-[#262c3e]">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Moon className="w-3 h-3 text-indigo-400" />
              <span>Fade Out to Black</span>
            </span>
            <span className="font-mono text-emerald-400 font-semibold text-[11px]">
              {transitions.fadeOutBlack > 0 ? `${transitions.fadeOutBlack.toFixed(1)}s` : 'Off'}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="3"
            step="0.2"
            value={transitions.fadeOutBlack}
            onChange={(e) => onChange({ fadeOutBlack: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>

      {/* Cinematic Vignette */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <div className="flex justify-between text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Vignette Edge Shading</span>
          </span>
          <span className="font-mono text-emerald-400 font-semibold text-[11px]">
            {transitions.vignette}%
          </span>
        </div>
        <p className="text-[10px] text-slate-400">
          Softly darkens corners of video to draw attention to central content.
        </p>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={transitions.vignette}
          onChange={(e) => onChange({ vignette: Number(e.target.value) })}
          className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
        />
      </div>
    </div>
  );
};
