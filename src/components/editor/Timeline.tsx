import React, { useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  Scissors,
  SkipBack,
  SkipForward,
  ZoomIn,
  ZoomOut,
  Maximize,
  Film,
  ZoomIn as SearchZoom,
  Sparkles,
} from 'lucide-react';
import { TrimConfig, ZoomConfig } from '../../types/editor';

interface TimelineProps {
  duration: number; // In seconds
  currentTime: number; // In seconds
  trim: TrimConfig;
  zoom?: ZoomConfig;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onTrimChange: (updated: Partial<TrimConfig>) => void;
  onSplit: () => void;
}

export const Timeline: React.FC<TimelineProps> = ({
  duration,
  currentTime,
  trim,
  zoom,
  isPlaying,
  onTogglePlay,
  onSeek,
  onTrimChange,
  onSplit,
}) => {
  const trackContainerRef = useRef<HTMLDivElement>(null);
  const [zoomLevel, setZoomLevel] = useState(1); // 1x to 3x
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [dragMode, setDragMode] = useState<'seek' | 'trim-start' | 'trim-end' | null>(null);

  const totalDuration = Math.max(1, duration);

  // Format time with tenths of seconds (e.g. 00:05.4)
  const formatTimecode = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const tenths = Math.floor((seconds % 1) * 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${tenths}`;
  };

  // Convert mouse position to timeline seconds
  const getSecondsFromPointer = useCallback(
    (clientX: number): number => {
      if (!trackContainerRef.current) return 0;
      const rect = trackContainerRef.current.getBoundingClientRect();
      const clickX = Math.max(0, Math.min(clientX - rect.left, rect.width));
      const pct = clickX / rect.width;
      return pct * totalDuration;
    },
    [totalDuration]
  );

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setIsScrubbing(true);
    setDragMode('seek');
    const newSec = getSecondsFromPointer(e.clientX);
    onSeek(newSec);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isScrubbing && !dragMode) return;
    const sec = getSecondsFromPointer(e.clientX);

    if (dragMode === 'seek') {
      onSeek(sec);
    } else if (dragMode === 'trim-start') {
      onTrimChange({ start: Math.min(sec, trim.end - 0.2) });
    } else if (dragMode === 'trim-end') {
      onTrimChange({ end: Math.max(sec, trim.start + 0.2) });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    try {
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch (_) {}
    setIsScrubbing(false);
    setDragMode(null);
  };

  // Skip forward / backward
  const handleSkip = (secondsDelta: number) => {
    onSeek(Math.max(0, Math.min(totalDuration, currentTime + secondsDelta)));
  };

  // Generate tick marks for the ruler
  const tickInterval = totalDuration > 60 ? 10 : totalDuration > 30 ? 5 : 2;
  const tickCount = Math.floor(totalDuration / tickInterval);
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * tickInterval);

  // Playhead position percentage
  const playheadPct = (currentTime / totalDuration) * 100;
  const trimStartPct = (trim.start / totalDuration) * 100;
  const trimEndPct = (trim.end / totalDuration) * 100;

  return (
    <div className="h-44 bg-[#12141c] border-t border-[#222634] flex flex-col select-none shrink-0 text-slate-200">
      {/* Top Timeline Controls Bar (matching screenshot) */}
      <div className="h-12 border-b border-[#202432] px-4 flex items-center justify-between">
        {/* Left: Split Button */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSplit}
            title="Split clip at playhead"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e2330] hover:bg-[#282f42] text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5 text-emerald-400" />
            <span>Split</span>
          </button>
        </div>

        {/* Center: Playback Controls & Timecode */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => handleSkip(-2)}
            title="Skip back 2 seconds"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e2330] transition"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Green Play/Pause button */}
          <button
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="w-8 h-8 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 transition active:scale-95 cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-white" />
            ) : (
              <Play className="w-4 h-4 fill-white ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSkip(2)}
            title="Skip forward 2 seconds"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e2330] transition"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Timecode: 00:00.0 / 00:21.0 */}
          <div className="font-mono text-xs font-bold text-slate-300 tracking-wider">
            <span className="text-white">{formatTimecode(currentTime)}</span>
            <span className="text-slate-500"> / </span>
            <span className="text-slate-400">{formatTimecode(totalDuration)}</span>
          </div>
        </div>

        {/* Right: Zoom controls & Fit button */}
        <div className="flex items-center gap-2">
          <ZoomOut className="w-3.5 h-3.5 text-slate-500" />
          <input
            type="range"
            min="1"
            max="3"
            step="0.25"
            value={zoomLevel}
            onChange={(e) => setZoomLevel(Number(e.target.value))}
            className="w-20 accent-emerald-500 bg-[#252a3a] h-1 rounded-lg appearance-none cursor-pointer"
          />
          <ZoomIn className="w-3.5 h-3.5 text-slate-500" />

          <button
            type="button"
            onClick={() => setZoomLevel(1)}
            title="Fit to window"
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-slate-400 hover:text-white hover:bg-[#1e2330] transition"
          >
            <Maximize className="w-3 h-3" />
            <span>Fit</span>
          </button>
        </div>
      </div>

      {/* Interactive Track Area */}
      <div
        ref={trackContainerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="flex-1 relative px-6 py-2 flex flex-col justify-center cursor-pointer overflow-hidden group select-none"
      >
        {/* Seconds Ruler */}
        <div className="h-5 relative w-full border-b border-[#202534] mb-1 pointer-events-none">
          {ticks.map((sec) => {
            const pct = (sec / totalDuration) * 100;
            return (
              <div
                key={sec}
                style={{ left: `${pct}%` }}
                className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
              >
                <span className="text-[10px] font-mono text-slate-500">{sec}s</span>
                <div className="w-[1px] h-1.5 bg-[#2a3044] mt-0.5" />
              </div>
            );
          })}
        </div>

        {/* Track 1: Green Video Clip Track (matching screenshot) */}
        <div className="relative h-10 w-full rounded-xl bg-[#181d2a] border border-[#23293c] flex items-center overflow-hidden mb-1.5">
          {/* Active trimmed region */}
          <div
            style={{
              left: `${trimStartPct}%`,
              width: `${Math.max(0, trimEndPct - trimStartPct)}%`,
            }}
            className="absolute top-0 bottom-0 bg-gradient-to-r from-emerald-600 via-emerald-500 to-green-500 rounded-lg flex items-center px-3 justify-between shadow-md"
          >
            {/* Left Trim Handle */}
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
                setDragMode('trim-start');
              }}
              className="absolute left-0 top-0 bottom-0 w-3.5 bg-emerald-700 hover:bg-emerald-400 rounded-l-lg cursor-ew-resize flex items-center justify-center transition-colors"
            >
              <div className="w-[1.5px] h-4 bg-white/80" />
            </div>

            {/* Clip Label */}
            <div className="flex items-center gap-2 pl-3 pointer-events-none">
              <Film className="w-3.5 h-3.5 text-white" />
              <span className="text-xs font-bold text-white tracking-wide">
                Clip • 1x • {Math.round(totalDuration)}s
              </span>
            </div>

            {/* Right Trim Handle */}
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
                setDragMode('trim-end');
              }}
              className="absolute right-0 top-0 bottom-0 w-3.5 bg-emerald-700 hover:bg-emerald-400 rounded-r-lg cursor-ew-resize flex items-center justify-center transition-colors"
            >
              <div className="w-[1.5px] h-4 bg-white/80" />
            </div>
          </div>
        </div>

        {/* Track 2: Smart Zoom Effects Track */}
        <div className="relative h-7 w-full rounded-lg bg-[#141824] border border-[#1f2434] flex items-center overflow-hidden">
          {zoom && zoom.enabled && zoom.clicks && zoom.clicks.length > 0 ? (
            zoom.clicks.map((click, idx) => {
              const hold = zoom.duration ?? 0.8;
              const leadIn = 0.65;
              const zoomOut = 0.65;
              const eventStart = Math.max(0, click.time - leadIn);
              const eventDuration = (click.time - eventStart) + hold + zoomOut;
              const startPct = Math.max(0, Math.min(100, (eventStart / totalDuration) * 100));
              const widthPct = Math.max(
                3,
                Math.min(100 - startPct, (eventDuration / totalDuration) * 100)
              );
              const isCurrent =
                currentTime >= eventStart &&
                currentTime <= click.time + hold + zoomOut;

              return (
                <div
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(eventStart);
                  }}
                  style={{
                    left: `${startPct}%`,
                    width: `${widthPct}%`,
                  }}
                  title={`Zoom ${(zoom.intensity || 1.6).toFixed(1)}x at ${click.time.toFixed(1)}s (pre-zoom starts at ${eventStart.toFixed(1)}s)`}
                  className={`absolute top-0.5 bottom-0.5 rounded-md flex items-center px-2 gap-1.5 shadow-xs cursor-pointer transition-all hover:brightness-110 ${
                    isCurrent
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 ring-1 ring-emerald-300'
                      : 'bg-gradient-to-r from-cyan-600 to-blue-600'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-white shrink-0" />
                  <span className="text-[10px] font-bold text-white tracking-wide truncate">
                    Zoom {(zoom.intensity || 1.6).toFixed(1)}x
                  </span>
                </div>
              );
            })
          ) : (
            <div className="w-full flex items-center justify-between px-3 text-[10px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <SearchZoom className="w-3 h-3 text-slate-600" />
                <span>Smart Zoom Track</span>
              </span>
              <span>{zoom?.enabled ? 'No click points' : 'Disabled'}</span>
            </div>
          )}
        </div>

        {/* Vertical Playhead (Scrubber with rounded top handle) */}
        <div
          style={{ left: `${Math.min(100, Math.max(0, playheadPct))}%` }}
          className="absolute top-0 bottom-0 w-[2px] bg-white pointer-events-none z-20 shadow-md transform -translate-x-1/2"
        >
          {/* Scrubber Handle Top */}
          <div className="w-3 h-4 bg-white rounded-b-md -translate-x-1 shadow-lg flex items-center justify-center" />
        </div>
      </div>
    </div>
  );
};
