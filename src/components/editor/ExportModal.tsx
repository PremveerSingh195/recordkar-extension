import React, { useState, useRef } from 'react';
import {
  Download,
  Sparkles,
  X,
  FolderOpen,
  Film,
  Check,
  FileVideo,
  Camera,
  Layers,
} from 'lucide-react';
import {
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
} from '../../types/editor';
import {
  renderVideoWithBackground,
  captureVideoSnapshot,
  ExportFormat,
  ExportResolution,
  ExportQuality,
  ExportFps,
} from '../../services/videoRenderer';
import { saveVideoFile } from '../../utils/fileSaver';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  originalBlob: Blob | null;
  background: BackgroundConfig;
  trim: TrimConfig;
  canvas?: CanvasConfig;
  transform?: TransformConfig;
  filters?: FilterConfig;
  textOverlays?: TextOverlay[];
  redactions?: RedactionBox[];
  stickers?: StickerOverlay[];
  watermark?: WatermarkConfig;
  transitions?: TransitionConfig;
  audioEffects?: AudioEffectConfig;
  currentTime?: number;
  title: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  videoUrl,
  originalBlob,
  background,
  trim,
  canvas,
  transform,
  filters,
  textOverlays = [],
  redactions = [],
  stickers = [],
  watermark,
  transitions,
  audioEffects,
  currentTime = 0,
  title,
}) => {
  const [exportType, setExportType] = useState<'studio' | 'raw'>('studio');
  const [format, setFormat] = useState<ExportFormat>('mp4');
  const [resolution, setResolution] = useState<ExportResolution>('1080p');
  const [fps, setFps] = useState<ExportFps>(60);
  const [quality, setQuality] = useState<ExportQuality>('standard');
  const [customTitle, setCustomTitle] = useState(
    title ? title.replace(/[^a-zA-Z0-9_-]/g, '_') : 'recordkar_recording'
  );
  const [askWhereToSave, setAskWhereToSave] = useState(true);

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  if (!isOpen) return null;

  const getExtension = () => {
    if (exportType === 'raw' && originalBlob) {
      return originalBlob.type.includes('webm') ? 'webm' : 'mp4';
    }
    return format.startsWith('webm') ? 'webm' : 'mp4';
  };

  const getFinalFilename = () => {
    const cleanName = (customTitle.trim() || 'recording').replace(/[\\/:*?"<>|]/g, '_');
    return `${cleanName}.${getExtension()}`;
  };

  const handleCancelRender = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsExporting(false);
    setProgress(0);
  };

  const handleExport = async () => {
    const filename = getFinalFilename();

    if (exportType === 'raw') {
      if (originalBlob) {
        await saveVideoFile(originalBlob, filename, askWhereToSave);
        onClose();
      }
      return;
    }

    try {
      setIsExporting(true);
      setProgress(0);
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      const renderedBlob = await renderVideoWithBackground({
        sourceUrl: videoUrl,
        background,
        trim,
        canvasConfig: canvas,
        transform,
        filters,
        textOverlays,
        redactions,
        stickers,
        watermark,
        transitions,
        audioEffects,
        format,
        resolution,
        fps,
        quality,
        onProgress: (p) => setProgress(p),
        signal: abortController.signal,
      });

      abortControllerRef.current = null;
      setIsExporting(false);

      const saved = await saveVideoFile(renderedBlob, filename, askWhereToSave);
      if (saved) {
        onClose();
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setIsExporting(false);
        return;
      }
      console.error('Failed to export video:', err);
      setIsExporting(false);
      if (originalBlob) {
        await saveVideoFile(originalBlob, filename, askWhereToSave);
        onClose();
      }
    }
  };

  // Instant Snapshot Frame Capture
  const handleCaptureSnapshot = async () => {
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
      const cleanName = (customTitle.trim() || 'recording').replace(/[\\/:*?"<>|]/g, '_');
      await saveVideoFile(snapBlob, `${cleanName}_frame.png`, askWhereToSave);
    } catch (e) {
      console.error('Snapshot failed:', e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 select-none animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-[#141722] border border-[#262c3e] rounded-2xl p-6 shadow-2xl space-y-4 text-slate-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#212738]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shadow-xs">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Export Video & Frames</h3>
              <p className="text-[11px] text-slate-400">Choose formats, quality & destination</p>
            </div>
          </div>
          <button
            type="button"
            onClick={isExporting ? handleCancelRender : onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e2333] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content body */}
        {isExporting ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-5 text-center flex-1">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-emerald-500/20 border-t-emerald-400 animate-spin" />
              <Sparkles className="w-6 h-6 text-emerald-400 absolute" />
            </div>

            <div className="space-y-1">
              <div className="text-sm font-semibold text-white">
                Rendering Video ({resolution.toUpperCase()} • {fps}fps)...
              </div>
              <div className="text-xs text-slate-400">
                Compositing transforms, color filters, overlays & multi-track audio
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full max-w-xs space-y-1.5">
              <div className="w-full bg-[#1e2436] h-2.5 rounded-full overflow-hidden p-0.5">
                <div
                  style={{ width: `${progress}%` }}
                  className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-200 rounded-full"
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono font-bold text-emerald-400">
                <span>Progress</span>
                <span>{progress}%</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCancelRender}
              className="px-4 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold transition"
            >
              Cancel Render
            </button>
          </div>
        ) : (
          <div className="space-y-3.5 overflow-y-auto pr-1 flex-1">
            {/* Active Studio Effects Badges */}
            <div className="p-2.5 rounded-xl bg-[#181c28] border border-[#23293a] flex flex-wrap gap-1.5 items-center text-[10px]">
              <span className="text-slate-400 flex items-center gap-1 font-semibold pr-1">
                <Layers className="w-3 h-3 text-emerald-400" />
                <span>Layers Active:</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#22293d] text-emerald-400 font-mono">
                {background.type.toUpperCase()} BG
              </span>
              {textOverlays.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#22293d] text-cyan-400 font-mono">
                  {textOverlays.length} Text
                </span>
              )}
              {redactions.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#22293d] text-amber-400 font-mono">
                  {redactions.length} Privacy Masks
                </span>
              )}
              {stickers.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#22293d] text-pink-400 font-mono">
                  {stickers.length} Stickers
                </span>
              )}
              {watermark?.enabled && (
                <span className="px-2 py-0.5 rounded-full bg-[#22293d] text-indigo-400 font-mono">
                  Logo Active
                </span>
              )}
              {audioEffects?.bgm && (
                <span className="px-2 py-0.5 rounded-full bg-[#22293d] text-teal-400 font-mono">
                  ♫ BGM Audio
                </span>
              )}
            </div>

            {/* File Name & Extension Input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <FileVideo className="w-3.5 h-3.5 text-emerald-400" />
                <span>File Name</span>
              </label>
              <div className="flex items-center rounded-xl bg-[#1b202e] border border-[#2b3348] overflow-hidden focus-within:border-emerald-500 transition">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="recording-name"
                  className="w-full bg-transparent px-3 py-2 text-xs text-white focus:outline-none placeholder-slate-500 font-medium"
                />
                <span className="px-3 py-2 bg-[#23293c] text-slate-400 text-xs font-mono font-bold border-l border-[#2b3348]">
                  .{getExtension()}
                </span>
              </div>
            </div>

            {/* Export Mode Cards */}
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-300">Export Type</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExportType('studio')}
                  className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                    exportType === 'studio'
                      ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-sm'
                      : 'bg-[#181c28] border-[#252c3e] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-0.5">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      Studio Composite
                    </span>
                    {exportType === 'studio' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">
                    Bakes all frames, filters, overlays, redactions & audio tracks.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setExportType('raw')}
                  className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                    exportType === 'raw'
                      ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-sm'
                      : 'bg-[#181c28] border-[#252c3e] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-0.5">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-slate-400" />
                      Raw Source
                    </span>
                    {exportType === 'raw' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">
                    Direct lossless export of your original screen recording file.
                  </p>
                </button>
              </div>
            </div>

            {/* Video Formats, Resolution & FPS */}
            {exportType === 'studio' && (
              <div className="space-y-2.5 pt-1">
                {/* Format selection */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-300">Video Format</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'mp4', label: 'MP4 (H.264)', note: 'Universal' },
                      { id: 'webm', label: 'WebM (VP9)', note: 'Web & Discord' },
                      { id: 'webm-vp8', label: 'WebM (VP8)', note: 'Legacy' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFormat(f.id as ExportFormat)}
                        className={`p-1.5 rounded-xl border text-center transition ${
                          format === f.id
                            ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold'
                            : 'bg-[#1a1e2b] border-[#262c3e] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="text-xs">{f.label}</div>
                        <div className="text-[9px] text-slate-500">{f.note}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Resolution selection */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-300">Resolution</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: '1080p', label: '1080p FHD' },
                      { id: '4k', label: '4K UHD' },
                      { id: '720p', label: '720p HD' },
                      { id: 'original', label: 'Original' },
                    ].map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setResolution(r.id as ExportResolution)}
                        className={`p-1.5 rounded-xl border text-center transition ${
                          resolution === r.id
                            ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold'
                            : 'bg-[#1a1e2b] border-[#262c3e] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="text-xs">{r.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Frame Rate & Quality Bitrate */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-300">Frame Rate</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 60, label: '60 FPS' },
                        { id: 30, label: '30 FPS' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setFps(item.id as ExportFps)}
                          className={`p-1.5 rounded-lg border text-center transition ${
                            fps === item.id
                              ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold'
                              : 'bg-[#1a1e2b] border-[#262c3e] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <div className="text-xs">{item.label}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-300">Quality Bitrate</span>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'high', label: 'High' },
                        { id: 'standard', label: 'Med' },
                        { id: 'low', label: 'Comp' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setQuality(item.id as ExportQuality)}
                          className={`p-1.5 rounded-lg border text-center transition ${
                            quality === item.id
                              ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold'
                              : 'bg-[#1a1e2b] border-[#262c3e] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <div className="text-[11px] font-semibold">{item.label}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Folder Destination checkbox */}
            <div className="pt-1 border-t border-[#212738]">
              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#191d2b] border border-[#272e42] cursor-pointer hover:border-[#38415c] transition">
                <input
                  type="checkbox"
                  checked={askWhereToSave}
                  onChange={(e) => setAskWhereToSave(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-500 accent-emerald-500"
                />
                <div className="flex-1 text-xs">
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Choose folder before saving (Save As...)</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Opens native file picker to choose destination folder.
                  </p>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        {!isExporting && (
          <div className="pt-2 border-t border-[#212738] flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleCaptureSnapshot}
              title="Capture current video frame as PNG image"
              className="py-2.5 px-3 rounded-xl bg-[#1e2332] hover:bg-[#282f42] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 cursor-pointer border border-[#2b3346]"
            >
              <Camera className="w-3.5 h-3.5 text-emerald-400" />
              <span>Save Frame (PNG)</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition transform active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {exportType === 'studio'
                  ? `Export Studio Video (${resolution.toUpperCase()})`
                  : `Download Raw Video`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
