import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  EditorTool,
  BackgroundConfig,
  TrimConfig,
  CanvasConfig,
  GRADIENT_PRESETS,
} from '../types/editor';
import { getLatestRecording, StoredRecording } from '../services/recordingStorage';
import { EditorHeader } from '../components/editor/EditorHeader';
import { ToolRail } from '../components/editor/ToolRail';
import { BackgroundPanel } from '../components/editor/BackgroundPanel';
import { TrimPanel } from '../components/editor/TrimPanel';
import { CanvasPanel } from '../components/editor/CanvasPanel';
import { AudioPanel } from '../components/editor/AudioPanel';
import { VideoCanvas } from '../components/editor/VideoCanvas';
import { Timeline } from '../components/editor/Timeline';
import { ExportModal } from '../components/editor/ExportModal';
import { LicenseModal } from '../components/LicenseModal';
import { useLicense } from '../hooks/useLicense';
import { TRIAL_LABEL } from '../services/license';
import { Upload, Video, Loader2, X, AlertCircle } from 'lucide-react';

export const VideoEditor: React.FC = () => {
  const [recording, setRecording] = useState<StoredRecording | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLicenseModalOpen, setIsLicenseModalOpen] = useState(false);

  const {
    status: licenseStatus,
    activate,
    deactivate,
    simulateExpired,
    resetTrial,
  } = useLicense();

  // Editor states
  const [activeTool, setActiveTool] = useState<EditorTool>('background');
  const [title, setTitle] = useState('Untitled project');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // Background styling
  const [background, setBackground] = useState<BackgroundConfig>({
    type: 'gradient',
    value: GRADIENT_PRESETS[0].gradient,
    padding: 24,
    borderRadius: 16,
    shadow: 'soft',
  });

  // Trim settings
  const [trim, setTrim] = useState<TrimConfig>({
    start: 0,
    end: 0,
  });

  // Canvas settings
  const [canvas, setCanvas] = useState<CanvasConfig>({
    aspectRatio: '16:9',
    playbackSpeed: 1,
    volume: 1,
    isMuted: false,
  });

  // History for Undo / Redo
  const [history, setHistory] = useState<BackgroundConfig[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load recording from IndexedDB on mount
  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    getLatestRecording().then((rec) => {
      if (active) {
        if (rec) {
          setRecording(rec);
          setTitle(rec.title || 'Untitled project');
          createdUrl = URL.createObjectURL(rec.blob);
          setVideoUrl(createdUrl);
          const dur = (rec.durationSeconds && rec.durationSeconds > 0) ? rec.durationSeconds : 5;
          setDuration(dur);
          setTrim({ start: 0, end: dur });
        }
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, []);

  // Update background with undo history tracking
  const handleBackgroundChange = (updated: Partial<BackgroundConfig>) => {
    setBackground((prev) => {
      const next = { ...prev, ...updated };
      setHistory((h) => [...h.slice(0, historyIndex + 1), prev]);
      setHistoryIndex((i) => i + 1);
      return next;
    });
  };

  const handleUndo = useCallback(() => {
    if (historyIndex >= 0) {
      setBackground((current) => {
        // Save current state for redo
        setHistory((h) => {
          const newHistory = [...h];
          newHistory[historyIndex + 1] = current;
          return newHistory;
        });
        return history[historyIndex];
      });
      setHistoryIndex((i) => i - 1);
    }
  }, [historyIndex, history]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const target = history[historyIndex + 1];
      if (target) {
        setBackground(target);
        setHistoryIndex((i) => i + 1);
      }
    }
  }, [historyIndex, history]);

  // Video playback management
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      const effectiveEnd =
        trim.end > trim.start + 0.1
          ? trim.end
          : duration > 0
          ? duration
          : video.duration > 0 && isFinite(video.duration)
          ? video.duration
          : 0;

      if (effectiveEnd > 0 && video.currentTime >= effectiveEnd - 0.1) {
        video.currentTime = trim.start;
      }

      video
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.warn('Playback error:', err);
        });
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [trim, duration]);

  const handleSeek = useCallback(
    (seconds: number) => {
      const video = videoRef.current;
      if (!video) return;
      const maxSec =
        duration > 0
          ? duration
          : video.duration > 0 && isFinite(video.duration)
          ? video.duration
          : 1000;
      const target = Math.max(0, Math.min(maxSec, seconds));
      video.currentTime = target;
      setCurrentTime(target);
    },
    [duration]
  );

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const time = video.currentTime;
    setCurrentTime(time);

    // Loop within trim range only if user set a valid trim
    if (trim.end > trim.start + 0.1 && time >= trim.end && !video.paused) {
      video.currentTime = trim.start;
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    let dur = video.duration;
    if (!dur || isNaN(dur) || !isFinite(dur)) {
      dur = recording?.durationSeconds || duration || 5;
    }
    setDuration(dur);
    setTrim((prev) => ({
      start: prev.start,
      end: prev.end > prev.start ? prev.end : dur,
    }));
  };

  const handleSplit = useCallback(() => {
    // Splits at current playhead: updates trim start to current playhead
    setTrim((prev) => ({
      ...prev,
      start: currentTime,
    }));
  }, [currentTime]);

  // Keyboard shortcut listener (Space = Play/Pause, S = Split)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'KeyS') {
        e.preventDefault();
        handleSplit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, handleSplit]);

  // Handle manual video file upload if no recording present
  const handleManualVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVideoUrl(url);
      setRecording({
        id: 'uploaded',
        blob: file,
        durationSeconds: 10,
        mode: 'uploaded',
        timestamp: Date.now(),
        title: file.name.replace(/\.[^/.]+$/, ''),
      });
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-[#0f1117] flex flex-col items-center justify-center text-slate-400 space-y-3">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
        <span className="text-xs font-medium">Loading recording into editor...</span>
      </div>
    );
  }

  // Empty state if no video found
  if (!videoUrl) {
    return (
      <div className="h-screen w-screen bg-[#0f1117] flex flex-col items-center justify-center p-6 text-slate-200">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#161922] border border-[#23293c] text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 mx-auto flex items-center justify-center">
            <Video className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">No Active Recording Found</h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Start a new screen or camera recording using the extension, or upload an existing video file to edit.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs transition cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Video to Edit</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleManualVideoUpload}
              className="hidden"
            />
          </div>
        </div>
      </div>
    );
  }

  const handleExportClick = () => {
    if (licenseStatus && licenseStatus.isExpired) {
      setIsLicenseModalOpen(true);
      return;
    }
    setIsExportOpen(true);
  };

  return (
    <div className="h-screen w-screen bg-[#0f1117] flex flex-col overflow-hidden text-slate-100 font-sans">
      {/* 1. Top Header */}
      <EditorHeader
        title={title}
        onTitleChange={setTitle}
        canUndo={historyIndex >= 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onExport={handleExportClick}
        onHelp={() => setIsHelpOpen(true)}
        licenseStatus={licenseStatus}
        onOpenLicense={() => setIsLicenseModalOpen(true)}
      />

      {/* Trial Expired Alert Banner */}
      {licenseStatus?.isExpired && (
        <div className="bg-rose-500/15 border-b border-rose-500/30 px-4 py-2 flex items-center justify-between text-xs text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Your {licenseStatus?.trialLabel || TRIAL_LABEL} free trial has expired. Activate a lifetime license key to export your videos.</span>
          </div>
          <button
            type="button"
            onClick={() => setIsLicenseModalOpen(true)}
            className="px-3 py-1 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white rounded-md font-semibold text-xs transition cursor-pointer"
          >
            Activate License
          </button>
        </div>
      )}

      {/* 2. Main Studio Area: ToolRail + Active Panel + VideoCanvas */}
      <div className="flex-1 flex overflow-hidden">
        {/* Tool Rail (far left icons) */}
        <ToolRail activeTool={activeTool} onSelectTool={setActiveTool} />

        {/* Selected Tool Panel */}
        {activeTool === 'background' && (
          <BackgroundPanel config={background} onChange={handleBackgroundChange} />
        )}
        {activeTool === 'trim' && (
          <TrimPanel
            trim={trim}
            durationSeconds={duration}
            currentTime={currentTime}
            onTrimChange={(u) => setTrim((prev) => ({ ...prev, ...u }))}
            onSplitAtPlayhead={handleSplit}
            playbackSpeed={canvas.playbackSpeed}
            onSpeedChange={(s) => setCanvas((prev) => ({ ...prev, playbackSpeed: s }))}
          />
        )}
        {activeTool === 'canvas' && (
          <CanvasPanel
            config={canvas}
            onChange={(u) => setCanvas((prev) => ({ ...prev, ...u }))}
          />
        )}
        {activeTool === 'audio' && (
          <AudioPanel
            config={canvas}
            onChange={(u) => setCanvas((prev) => ({ ...prev, ...u }))}
          />
        )}
        {activeTool === 'effects' && (
          <BackgroundPanel config={background} onChange={handleBackgroundChange} />
        )}
        {activeTool === 'export' && (
          <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-4 text-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Export Settings
            </h3>
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs shadow-md transition"
            >
              Export Video Now
            </button>
          </div>
        )}

        {/* Center Video Stage Canvas */}
        <VideoCanvas
          videoUrl={videoUrl}
          background={background}
          canvas={canvas}
          isPlaying={isPlaying}
          onTogglePlay={togglePlay}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          videoRef={videoRef}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
        />
      </div>

      {/* 3. Bottom Interactive Timeline */}
      <Timeline
        duration={duration}
        currentTime={currentTime}
        trim={trim}
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onSeek={handleSeek}
        onTrimChange={(u) => setTrim((prev) => ({ ...prev, ...u }))}
        onSplit={handleSplit}
      />

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        videoUrl={videoUrl}
        originalBlob={recording?.blob || null}
        background={background}
        trim={trim}
        canvas={canvas}
        title={title}
      />

      {/* Help / Shortcuts Modal */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#161922] border border-[#2a3042] rounded-2xl p-5 space-y-4 text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-white">Keyboard Shortcuts</h4>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="p-1 rounded-lg hover:bg-[#202534] text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#222634]">
                <span className="text-slate-400">Play / Pause</span>
                <kbd className="px-2 py-0.5 rounded bg-[#252b3b] font-mono text-emerald-400">
                  Space
                </kbd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#222634]">
                <span className="text-slate-400">Split at Playhead</span>
                <kbd className="px-2 py-0.5 rounded bg-[#252b3b] font-mono text-emerald-400">
                  S
                </kbd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#222634]">
                <span className="text-slate-400">Undo / Redo</span>
                <kbd className="px-2 py-0.5 rounded bg-[#252b3b] font-mono text-emerald-400">
                  ⌘Z / ⌘Y
                </kbd>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* License Modal */}
      <LicenseModal
        isOpen={isLicenseModalOpen}
        onClose={() => setIsLicenseModalOpen(false)}
        status={licenseStatus}
        onActivate={activate}
        onDeactivate={deactivate}
        onSimulateExpired={simulateExpired}
        onResetTrial={resetTrial}
      />
    </div>
  );
};
