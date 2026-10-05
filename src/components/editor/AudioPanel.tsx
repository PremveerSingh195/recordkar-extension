import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { CanvasConfig } from '../../types/editor';

interface AudioPanelProps {
  config: CanvasConfig;
  onChange: (updated: Partial<CanvasConfig>) => void;
}

export const AudioPanel: React.FC<AudioPanelProps> = ({ config, onChange }) => {
  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-5 overflow-y-auto select-none shrink-0 text-slate-200">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Audio Controls
        </h3>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Adjust video audio volume or mute audio track
        </p>
      </div>

      <div className="space-y-4 p-4 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">Mute Audio</span>
          <button
            type="button"
            onClick={() => onChange({ isMuted: !config.isMuted })}
            className={`p-2 rounded-lg transition ${
              config.isMuted
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                : 'bg-[#252a3a] text-slate-300 hover:text-white'
            }`}
          >
            {config.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Volume</span>
            <span className="font-mono text-emerald-400 font-semibold">
              {config.isMuted ? 'Muted' : `${Math.round(config.volume * 100)}%`}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            disabled={config.isMuted}
            value={config.volume}
            onChange={(e) => onChange({ volume: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer disabled:opacity-30"
          />
        </div>
      </div>
    </div>
  );
};
