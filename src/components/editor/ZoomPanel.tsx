import React from 'react';
import { ZoomConfig, ClickEvent } from '../../types/editor';
import { Sparkles, Plus, Trash2, Clock, Crosshair, Play } from 'lucide-react';

interface ZoomPanelProps {
  config: ZoomConfig;
  currentTime: number;
  duration: number;
  onChange: (updated: Partial<ZoomConfig>) => void;
  onSeek: (time: number) => void;
  onAutoGenerateZooms?: () => void;
}

export const ZoomPanel: React.FC<ZoomPanelProps> = ({
  config,
  currentTime,
  duration,
  onChange,
  onSeek,
  onAutoGenerateZooms,
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const tenths = Math.floor((seconds % 1) * 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${tenths}`;
  };

  const handleAddZoomAtCurrent = () => {
    const validTime = Math.min(Math.max(0, duration), Math.max(0, Number(currentTime.toFixed(2))));
    const newClick: ClickEvent = {
      time: validTime,
      x: 0.5,
      y: 0.5,
    };
    const updatedClicks = [...config.clicks, newClick].sort((a, b) => a.time - b.time);
    onChange({
      enabled: true,
      clicks: updatedClicks,
    });
  };

  const handleRemoveClick = (index: number) => {
    const updated = config.clicks.filter((_, i) => i !== index);
    onChange({ clicks: updated });
  };

  const handleClearAll = () => {
    onChange({ clicks: [] });
  };

  return (
    <div className="w-80 bg-[#161822] border-r border-[#222634] flex flex-col h-full overflow-y-auto select-none p-5 space-y-6">
      {/* Header with Master Toggle */}
      <div className="flex items-center justify-between pb-3 border-b border-[#222634]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Smart Auto-Zoom</h3>
            <p className="text-[11px] text-slate-400">Screen Studio style animations</p>
          </div>
        </div>

        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => onChange({ enabled: e.target.checked })}
            className="sr-only peer"
          />
          <div className="w-10 h-5 bg-[#252a3a] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500" />
        </label>
      </div>

      {config.enabled ? (
        <div className="space-y-5">
          {/* Sliders */}
          <div className="space-y-4">
            {/* Zoom Intensity Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Zoom Scale</span>
                <span className="font-mono text-emerald-400 font-bold">{config.intensity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="1.2"
                max="2.4"
                step="0.1"
                value={config.intensity}
                onChange={(e) => onChange({ intensity: Number(e.target.value) })}
                className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>1.2x (Subtle)</span>
                <span>1.6x (Default)</span>
                <span>2.4x (Close)</span>
              </div>
            </div>

            {/* Hold Duration Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Zoom Hold Duration</span>
                <span className="font-mono text-emerald-400 font-bold">{(config.duration ?? 0.8).toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min="0.3"
                max="2.5"
                step="0.1"
                value={config.duration ?? 0.8}
                onChange={(e) => onChange({ duration: Number(e.target.value) })}
                className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>0.4s (Quick)</span>
                <span>0.8s (Balanced)</span>
                <span>2.5s (Long)</span>
              </div>
            </div>
          </div>

          <div className="h-[1px] bg-[#222634]" />

          {/* Quick Actions */}
          <div className="space-y-2">
            {onAutoGenerateZooms && (
              <button
                type="button"
                onClick={onAutoGenerateZooms}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-cyan-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2 transition-all transform active:scale-95 shadow-sm"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>✨ Auto-Generate Smart Zooms</span>
              </button>
            )}

            {/* Add Zoom Point Button */}
            <button
              type="button"
              onClick={handleAddZoomAtCurrent}
              className="w-full py-2 px-3 rounded-xl bg-[#202534] hover:bg-[#282f42] border border-[#2d3448] text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all transform active:scale-95"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>Add Zoom at Playhead ({formatTime(currentTime)})</span>
            </button>
          </div>

          {/* Canvas click tip */}
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-slate-300 space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-xs">
              <Crosshair className="w-3.5 h-3.5" />
              <span>Interactive Focus Point</span>
            </div>
            <p className="text-slate-400 leading-snug">
              Click anywhere on the video preview above to place a zoom point right on that area at the current time.
            </p>
          </div>

          {/* Recorded & Custom Clicks List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zoom Events ({config.clicks.length})</span>
              </span>
              {config.clicks.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-[11px] text-rose-400 hover:text-rose-300 transition-colors"
                >
                  Clear all
                </button>
              )}
            </div>

            {config.clicks.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#1d212e] border border-dashed border-[#2f3547] text-center space-y-1.5">
                <Clock className="w-5 h-5 text-slate-500 mx-auto" />
                <p className="text-xs text-slate-400 font-medium">No zoom events</p>
                <p className="text-[10px] text-slate-500 leading-normal">
                  Click the &quot;Auto-Generate&quot; button above, or click on the video preview to add a zoom point.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {config.clicks.map((click, idx) => {
                  const hold = config.duration ?? 0.8;
                  const isCurrent =
                    currentTime >= click.time - 0.65 &&
                    currentTime <= click.time + hold + 0.65;

                  return (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
                        isCurrent
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-white shadow-sm'
                          : 'bg-[#1b1e2b] border-[#272c3d] text-slate-300 hover:border-[#383f56]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSeek(click.time)}
                        className="flex items-center gap-2 text-left hover:text-white group flex-1"
                        title="Jump to this zoom event"
                      >
                        <div
                          className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold ${
                            isCurrent
                              ? 'bg-emerald-500 text-white'
                              : 'bg-[#272d3f] text-slate-400 group-hover:bg-[#343c53]'
                          }`}
                        >
                          #{idx + 1}
                        </div>
                        <div>
                          <p className="font-mono font-medium text-emerald-400 text-xs">
                            {formatTime(click.time)}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            X: {Math.round(click.x * 100)}% · Y: {Math.round(click.y * 100)}%
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSeek(click.time)}
                          title="Preview"
                          className="w-6 h-6 rounded hover:bg-[#2a3044] text-slate-400 hover:text-emerald-400 flex items-center justify-center transition-colors"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveClick(idx)}
                          title="Delete zoom point"
                          className="w-6 h-6 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-[#1a1d29] border border-[#262a3a] text-center space-y-2">
          <Sparkles className="w-6 h-6 text-slate-500 mx-auto" />
          <p className="text-xs text-slate-300 font-semibold">Smart Zoom is turned off</p>
          <p className="text-[11px] text-slate-400 leading-normal">
            Turn on Smart Auto-Zoom above to enable cinematic Screen Studio style zooms on clicks.
          </p>
        </div>
      )}
    </div>
  );
};
