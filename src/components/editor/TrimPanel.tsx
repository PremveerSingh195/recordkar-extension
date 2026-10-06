import React from 'react';
import {
  Scissors,
  FastForward,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { TrimConfig } from '../../types/editor';
import { formatDuration } from '../../utils/formatTime';

interface TrimPanelProps {
  trim: TrimConfig;
  durationSeconds: number;
  currentTime: number;
  onTrimChange: (updated: Partial<TrimConfig>) => void;
  onSplitAtPlayhead: () => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
  onStepFrame?: (deltaSeconds: number) => void;
}

export const TrimPanel: React.FC<TrimPanelProps> = ({
  trim,
  durationSeconds,
  currentTime,
  onTrimChange,
  onSplitAtPlayhead,
  playbackSpeed,
  onSpeedChange,
  onStepFrame,
}) => {
  const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-4 overflow-y-auto select-none shrink-0 text-slate-200">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Trim, Cut & Speed
        </h3>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Trim duration, split at playhead & adjust video speed
        </p>
      </div>

      {/* Split at Playhead Button */}
      <button
        type="button"
        onClick={onSplitAtPlayhead}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#222736] hover:bg-[#2c3345] border border-[#32394d] text-xs font-semibold text-white shadow-sm transition active:scale-[0.98] cursor-pointer"
      >
        <Scissors className="w-4 h-4 text-emerald-400" />
        <span>Split Clip at Playhead ({currentTime.toFixed(1)}s)</span>
      </button>

      {/* Frame Step Navigation */}
      {onStepFrame && (
        <div className="space-y-1.5 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Frame-by-Frame Precision</span>
          </span>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onStepFrame(-1 / 30)}
              className="py-1.5 px-2 rounded-lg bg-[#252a3a] hover:bg-[#2f354a] text-xs font-medium text-slate-300 flex items-center justify-center gap-1 transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>-1 Frame</span>
            </button>
            <button
              type="button"
              onClick={() => onStepFrame(1 / 30)}
              className="py-1.5 px-2 rounded-lg bg-[#252a3a] hover:bg-[#2f354a] text-xs font-medium text-slate-300 flex items-center justify-center gap-1 transition"
            >
              <span>+1 Frame</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Trim Start / End Range Sliders */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Trim Start:</span>
          <span className="font-mono text-emerald-400 font-semibold">
            {formatDuration(Math.round(trim.start))} ({trim.start.toFixed(1)}s)
          </span>
        </div>
        <input
          type="range"
          min="0"
          max={Math.max(0, trim.end - 0.5)}
          step="0.1"
          value={trim.start}
          onChange={(e) => onTrimChange({ start: Number(e.target.value) })}
          className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
        />

        <div className="flex items-center justify-between text-xs pt-1">
          <span className="text-slate-400">Trim End:</span>
          <span className="font-mono text-emerald-400 font-semibold">
            {formatDuration(Math.round(trim.end))} ({trim.end.toFixed(1)}s)
          </span>
        </div>
        <input
          type="range"
          min={Math.min(durationSeconds, trim.start + 0.5)}
          max={durationSeconds || 1}
          step="0.1"
          value={trim.end}
          onChange={(e) => onTrimChange({ end: Number(e.target.value) })}
          className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
        />

        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
          <span>Active Duration:</span>
          <span className="font-mono text-white font-semibold">
            {Math.max(0, trim.end - trim.start).toFixed(1)}s
          </span>
        </div>

        <button
          type="button"
          onClick={() => onTrimChange({ start: 0, end: durationSeconds })}
          className="w-full text-center text-[10px] text-slate-400 hover:text-white pt-1 flex items-center justify-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Trim to Full Length</span>
        </button>
      </div>

      {/* Playback Speed */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          <FastForward className="w-3.5 h-3.5 text-emerald-400" />
          <span>Playback Speed</span>
        </h4>
        <div className="grid grid-cols-3 gap-1.5">
          {speeds.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSpeedChange(s)}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition ${
                playbackSpeed === s
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'bg-[#222736] text-slate-300 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
