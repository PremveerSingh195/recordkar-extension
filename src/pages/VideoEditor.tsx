import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  EditorTool,
  BackgroundConfig,
  TrimConfig,
  CanvasConfig,
  TransformConfig,
  FilterConfig,
  TextOverlay,
  RedactionBox,
  StickerOverlay,
  WatermarkConfig,
  TransitionConfig,
  AudioEffectConfig,
  GRADIENT_PRESETS,
  DEFAULT_TRANSFORM,
  DEFAULT_FILTERS,
  DEFAULT_TRANSITIONS,
  DEFAULT_AUDIO_EFFECTS,
  DEFAULT_WATERMARK,
} from '../types/editor';
import {
  getLatestRecording,
  saveLatestRecording,
  StoredRecording,
} from '../services/recordingStorage';
import { EditorHeader } from '../components/editor/EditorHeader';
import { ToolRail } from '../components/editor/ToolRail';
import { BackgroundPanel } from '../components/editor/BackgroundPanel';
import { TrimPanel } from '../components/editor/TrimPanel';
import { CanvasPanel } from '../components/editor/CanvasPanel';
import { AudioPanel } from '../components/editor/AudioPanel';
import { TransformPanel } from '../components/editor/TransformPanel';
import { FilterPanel } from '../components/editor/FilterPanel';
import { TextPanel } from '../components/editor/TextPanel';
import { StickersPanel } from '../components/editor/StickersPanel';
import { EffectsPanel } from '../components/editor/EffectsPanel';
import { VideoCanvas } from '../components/editor/VideoCanvas';
import { Timeline } from '../components/editor/Timeline';
import { ExportModal } from '../components/editor/ExportModal';
import { LicenseModal } from '../components/LicenseModal';
import { useLicense } from '../hooks/useLicense';
import { TRIAL_LABEL } from '../services/license';
import { captureVideoSnapshot } from '../services/videoRenderer';
import { saveVideoFile } from '../utils/fileSaver';
import { createDemoVideoBlob } from '../utils/demoVideo';
import { Upload, Loader2, X, AlertCircle, Sparkles, Camera } from 'lucide-react';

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
  const [isLooping, setIsLooping] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isGeneratingDemo, setIsGeneratingDemo] = useState(false);

  // 1. Background styling
  const [background, setBackground] = useState<BackgroundConfig>({
    type: 'gradient',
    value: GRADIENT_PRESETS[0].gradient,
    padding: 24,
    borderRadius: 16,
    shadow: 'soft',
  });

  // 2. Trim settings
  const [trim, setTrim] = useState<TrimConfig>({
    start: 0,
    end: 0,
  });

  // 3. Canvas aspect & speed
  const [canvas, setCanvas] = useState<CanvasConfig>({
    aspectRatio: '16:9',
    playbackSpeed: 1,
    volume: 1,
    isMuted: false,
  });

  // 4. Transform & Crop
  const [transform, setTransform] = useState<TransformConfig>(DEFAULT_TRANSFORM);

  // 5. Video Filters & Color Grading
  const [filters, setFilters] = useState<FilterConfig>(DEFAULT_FILTERS);

  // 6. Text & Subtitle Overlays
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);

  // 7. Redactions & Privacy Blur
  const [redactions, setRedactions] = useState<RedactionBox[]>([]);

  // 8. Stickers & Emojis
  const [stickers, setStickers] = useState<StickerOverlay[]>([]);

  // 9. Brand Logo Watermark
  const [watermark, setWatermark] = useState<WatermarkConfig>(DEFAULT_WATERMARK);

  // 10. Transitions & Vignette
  const [transitions, setTransitions] = useState<TransitionConfig>(DEFAULT_TRANSITIONS);

  // 11. Audio Studio & Background Music
  const [audioEffects, setAudioEffects] = useState<AudioEffectConfig>(DEFAULT_AUDIO_EFFECTS);

  // History for Undo / Redo
  const [history, setHistory] = useState<BackgroundConfig[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load recording from IndexedDB on mount
  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    // Safety guard: never leave editor stuck on loading screen
    const safetyTimer = setTimeout(() => {
      if (active) {
        setIsLoading(false);
      }
    }, 2500);

    getLatestRecording()
      .then((rec) => {
        if (active && rec) {
          try {
            if (rec.blob && rec.blob instanceof Blob && rec.blob.size > 0) {
              setRecording(rec);
              setTitle(rec.title || 'Untitled project');
              createdUrl = URL.createObjectURL(rec.blob);
              setVideoUrl(createdUrl);
              const dur =
                rec.durationSeconds && rec.durationSeconds > 0 ? rec.durationSeconds : 5;
              setDuration(dur);
              setTrim({ start: 0, end: dur });
            }
          } catch (blobErr) {
            console.error('Failed to create URL for recording blob:', blobErr);
          }
        }
      })
      .catch((err) => {
        console.warn('Failed to load recording from storage:', err);
      })
      .finally(() => {
        if (active) {
          clearTimeout(safetyTimer);
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      clearTimeout(safetyTimer);
      if (createdUrl) {
        try {
          URL.revokeObjectURL(createdUrl);
        } catch {
          // ignore
        }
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

  const handleStepFrame = useCallback(
    (deltaSeconds: number) => {
      const video = videoRef.current;
      if (!video) return;
      const maxSec = duration > 0 ? duration : 1000;
      const target = Math.max(0, Math.min(maxSec, currentTime + deltaSeconds));
      video.currentTime = target;
      setCurrentTime(target);
    },
    [duration, currentTime]
  );

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const time = video.currentTime;
    setCurrentTime(time);

    // Loop within trim range only if user set a valid trim
    if (trim.end > trim.start + 0.1 && time >= trim.end && !video.paused) {
      if (isLooping) {
        video.currentTime = trim.start;
      } else {
        video.pause();
        setIsPlaying(false);
      }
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
    setTrim((prev) => ({
      ...prev,
      start: currentTime,
    }));
  }, [currentTime]);

  // Frame snapshot capture handler
  const handleSnapshot = useCallback(async () => {
    if (!videoUrl) return;
    try {
      const snapBlob = await captureVideoSnapshot({
        sourceUrl: videoUrl,
        background,
        trim: { start: currentTime, end: currentTime },
        canvasConfig: canvas,
        transform,
        filters,
        textOverlays,
        redactions,
        stickers,
        watermark,
        transitions,
        imageFormat: 'png',
      });
      const cleanName = (title.trim() || 'recording').replace(/[\\/:*?"<>|]/g, '_');
      await saveVideoFile(snapBlob, `${cleanName}_frame_${Math.round(currentTime)}s.png`, true);
    } catch (err) {
      console.error('Failed to capture snapshot:', err);
    }
  }, [
    videoUrl,
    background,
    currentTime,
    canvas,
    transform,
    filters,
    textOverlays,
    redactions,
    stickers,
    watermark,
    transitions,
    title,
  ]);

  // Keyboard shortcut listener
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
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        handleSnapshot();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleStepFrame(e.shiftKey ? -1 : -1 / 30);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleStepFrame(e.shiftKey ? 1 : 1 / 30);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, handleSplit, handleSnapshot, handleStepFrame]);

  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Load and configure any video file from user device storage
  const loadVideoFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov|mkv|avi|m4v|ogv)$/i.test(file.name)) {
        alert('Please select a valid video file (.mp4, .webm, .mov, .mkv, etc.).');
        return;
      }

      try {
        setIsLoading(true);
        if (videoUrl && videoUrl.startsWith('blob:')) {
          try {
            URL.revokeObjectURL(videoUrl);
          } catch {}
        }

        const newUrl = URL.createObjectURL(file);
        setVideoUrl(newUrl);

        const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
        setTitle(cleanTitle);

        // Probe duration accurately
        const tempVideo = document.createElement('video');
        tempVideo.preload = 'metadata';
        tempVideo.src = newUrl;

        const dur = await new Promise<number>((resolve) => {
          tempVideo.onloadedmetadata = () => {
            const d = tempVideo.duration;
            resolve(d && isFinite(d) ? d : 10);
          };
          tempVideo.onerror = () => resolve(10);
          setTimeout(() => resolve(10), 3000);
        });

        setDuration(dur);
        setTrim({ start: 0, end: dur });
        setCurrentTime(0);
        setIsPlaying(false);

        const stored: StoredRecording = {
          id: `uploaded_${Date.now()}`,
          blob: file,
          durationSeconds: Math.round(dur),
          mode: 'uploaded',
          timestamp: Date.now(),
          title: cleanTitle,
        };

        setRecording(stored);

        // Save to IndexedDB so page reload preserves the imported video
        saveLatestRecording(file, {
          durationSeconds: Math.round(dur),
          mode: 'uploaded',
          timestamp: Date.now(),
          title: cleanTitle,
        }).catch((err: any) => console.warn('Could not save uploaded video to IndexedDB:', err));
      } catch (err) {
        console.error('Failed to load video file:', err);
        alert('Failed to load the selected video file.');
      } finally {
        setIsLoading(false);
      }
    },
    [videoUrl]
  );

  const handleManualVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      loadVideoFile(file);
      e.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);

    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      loadVideoFile(files[0]);
    }
  };

  const handleLoadDemo = async () => {
    setIsGeneratingDemo(true);
    try {
      const demoBlob = await createDemoVideoBlob();
      const url = URL.createObjectURL(demoBlob);
      setVideoUrl(url);
      setRecording({
        id: 'demo-sample',
        blob: demoBlob,
        durationSeconds: 6,
        mode: 'screen',
        timestamp: Date.now(),
        title: 'Demo Recording',
      });
      setTitle('Demo Recording');
      setDuration(6);
      setTrim({ start: 0, end: 6 });
    } catch (err) {
      console.error('Failed to generate demo video:', err);
    } finally {
      setIsGeneratingDemo(false);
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
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative h-screen w-screen bg-[#0f1117] flex flex-col items-center justify-center p-6 text-slate-200"
      >
        {isDraggingOver && (
          <div className="absolute inset-0 z-50 bg-[#0c1020]/90 backdrop-blur-md border-3 border-dashed border-indigo-500/80 m-4 rounded-3xl flex flex-col items-center justify-center text-white pointer-events-none animate-in fade-in zoom-in-95 duration-150">
            <div className="w-20 h-20 rounded-3xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-4 shadow-xl shadow-indigo-500/20 border border-indigo-500/30">
              <Upload className="w-10 h-10 animate-bounce" />
            </div>
            <p className="text-xl font-bold tracking-tight text-white">Drop video file here to edit</p>
            <p className="text-xs text-indigo-300 mt-1.5 font-medium">
              Supports MP4, WebM, MOV, MKV, AVI from your device
            </p>
          </div>
        )}

        <div className="max-w-md w-full p-8 rounded-2xl bg-[#161922] border border-[#23293c] text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 text-indigo-400 mx-auto flex items-center justify-center">
            <Upload className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Edit Video from Device</h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Upload any existing video from your computer or test with sample media to add custom backgrounds, captions, stickers, and export.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white font-semibold text-xs transition cursor-pointer shadow-lg shadow-indigo-600/25"
            >
              <Upload className="w-4 h-4" />
              <span>Select Video from Computer</span>
            </button>

            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={isGeneratingDemo}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#222736] hover:bg-[#2c3345] border border-[#32394d] text-slate-300 font-semibold text-xs transition cursor-pointer disabled:opacity-50"
            >
              {isGeneratingDemo ? (
                <Loader2 className="w-4 h-4 text-white animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 text-amber-400" />
              )}
              <span>{isGeneratingDemo ? 'Generating Demo Video...' : 'Load Sample Demo Video'}</span>
            </button>

            <div className="pt-2 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
              <span>💡 Tip: You can also drag & drop video files directly here</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v"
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
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative h-screen w-screen bg-[#0f1117] flex flex-col overflow-hidden text-slate-100 font-sans"
    >
      {/* Drag & Drop Visual Overlay */}
      {isDraggingOver && (
        <div className="absolute inset-0 z-50 bg-[#0c1020]/90 backdrop-blur-md border-3 border-dashed border-indigo-500/80 m-4 rounded-3xl flex flex-col items-center justify-center text-white pointer-events-none animate-in fade-in zoom-in-95 duration-150">
          <div className="w-20 h-20 rounded-3xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-4 shadow-xl shadow-indigo-500/20 border border-indigo-500/30">
            <Upload className="w-10 h-10 animate-bounce" />
          </div>
          <p className="text-xl font-bold tracking-tight text-white">Drop video file here to edit</p>
          <p className="text-xs text-indigo-300 mt-1.5 font-medium">
            Instantly loads your local MP4, WebM, MOV, or MKV file into RecordKar Studio
          </p>
        </div>
      )}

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
        onSnapshot={handleSnapshot}
        onImportVideo={() => fileInputRef.current?.click()}
        licenseStatus={licenseStatus}
        onOpenLicense={() => setIsLicenseModalOpen(true)}
      />

      {/* Trial Expired Alert Banner */}
      {licenseStatus?.isExpired && (
        <div className="bg-rose-500/15 border-b border-rose-500/30 px-4 py-2 flex items-center justify-between text-xs text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              Your {licenseStatus?.trialLabel || TRIAL_LABEL} free trial has expired. Activate a lifetime license key to export your videos.
            </span>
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
        {/* Tool Rail (Left icons) */}
        <ToolRail activeTool={activeTool} onSelectTool={setActiveTool} />

        {/* Selected Tool Panel */}
        {activeTool === 'background' && (
          <BackgroundPanel config={background} onChange={handleBackgroundChange} />
        )}
        {activeTool === 'canvas' && (
          <CanvasPanel
            config={canvas}
            onChange={(u) => setCanvas((prev) => ({ ...prev, ...u }))}
          />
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
            onStepFrame={handleStepFrame}
          />
        )}
        {activeTool === 'transform' && (
          <TransformPanel
            config={transform}
            onChange={(u) => setTransform((prev) => ({ ...prev, ...u }))}
            onReset={() => setTransform(DEFAULT_TRANSFORM)}
          />
        )}
        {activeTool === 'filters' && (
          <FilterPanel
            filters={filters}
            onChange={(u) => setFilters((prev) => ({ ...prev, ...u }))}
            onReset={() => setFilters(DEFAULT_FILTERS)}
          />
        )}
        {activeTool === 'text' && (
          <TextPanel
            overlays={textOverlays}
            durationSeconds={duration}
            currentTime={currentTime}
            onChange={setTextOverlays}
          />
        )}
        {activeTool === 'stickers' && (
          <StickersPanel
            redactions={redactions}
            stickers={stickers}
            watermark={watermark}
            durationSeconds={duration}
            onRedactionsChange={setRedactions}
            onStickersChange={setStickers}
            onWatermarkChange={(w) => setWatermark((prev) => ({ ...prev, ...w }))}
          />
        )}
        {activeTool === 'audio' && (
          <AudioPanel
            canvasConfig={canvas}
            audioEffects={audioEffects}
            onCanvasChange={(u) => setCanvas((prev) => ({ ...prev, ...u }))}
            onAudioEffectsChange={(u) => setAudioEffects((prev) => ({ ...prev, ...u }))}
          />
        )}
        {activeTool === 'effects' && (
          <EffectsPanel
            transitions={transitions}
            onChange={(u) => setTransitions((prev) => ({ ...prev, ...u }))}
            onReset={() => setTransitions(DEFAULT_TRANSITIONS)}
          />
        )}
        {activeTool === 'export' && (
          <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-4 text-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Export Video & Stills
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Export your fully rendered composite with all background framing, color filters, transformations, text overlays, privacy masks and audio mixing.
            </p>
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => setIsExportOpen(true)}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Open Export Studio</span>
              </button>
              <button
                type="button"
                onClick={handleSnapshot}
                className="w-full py-2.5 rounded-xl bg-[#202636] hover:bg-[#2a3246] border border-[#2b3346] text-slate-200 font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-emerald-400" />
                <span>Capture Frame Snapshot (PNG)</span>
              </button>
            </div>
          </div>
        )}

        {/* Center Video Stage Canvas */}
        <VideoCanvas
          videoUrl={videoUrl}
          background={background}
          canvas={canvas}
          transform={transform}
          filters={filters}
          textOverlays={textOverlays}
          redactions={redactions}
          stickers={stickers}
          watermark={watermark}
          transitions={transitions}
          audioEffects={audioEffects}
          trim={trim}
          currentTime={currentTime}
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
        isLooping={isLooping}
        onTogglePlay={togglePlay}
        onToggleLoop={() => setIsLooping((l) => !l)}
        onSeek={handleSeek}
        onTrimChange={(u) => setTrim((prev) => ({ ...prev, ...u }))}
        onSplit={handleSplit}
        onStepFrame={handleStepFrame}
        onSnapshot={handleSnapshot}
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
        transform={transform}
        filters={filters}
        textOverlays={textOverlays}
        redactions={redactions}
        stickers={stickers}
        watermark={watermark}
        transitions={transitions}
        audioEffects={audioEffects}
        currentTime={currentTime}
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
                <span className="text-slate-400">Frame Snapshot</span>
                <kbd className="px-2 py-0.5 rounded bg-[#252b3b] font-mono text-emerald-400">
                  C
                </kbd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#222634]">
                <span className="text-slate-400">Step 1 Frame Back / Fwd</span>
                <kbd className="px-2 py-0.5 rounded bg-[#252b3b] font-mono text-emerald-400">
                  ← / →
                </kbd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#222634]">
                <span className="text-slate-400">Skip 1 Second</span>
                <kbd className="px-2 py-0.5 rounded bg-[#252b3b] font-mono text-emerald-400">
                  Shift + ← / →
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

      {/* Hidden file input for importing videos from device storage */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v"
        onChange={handleManualVideoUpload}
        className="hidden"
      />
    </div>
  );
};
