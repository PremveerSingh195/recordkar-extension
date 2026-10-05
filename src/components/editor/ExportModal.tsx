import React, { useState } from 'react';
import { Download, Sparkles, X, Loader2 } from 'lucide-react';
import { BackgroundConfig, TrimConfig, ZoomConfig } from '../../types/editor';
import { renderVideoWithBackground } from '../../services/videoRenderer';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  originalBlob: Blob | null;
  background: BackgroundConfig;
  trim: TrimConfig;
  zoom?: ZoomConfig;
  title: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  videoUrl,
  originalBlob,
  background,
  trim,
  zoom,
  title,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);

  if (!isOpen) return null;

  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  };

  const handleInstantDownload = () => {
    if (originalBlob) {
      downloadFile(originalBlob, `${title || 'recording'}.mp4`);
      onClose();
    }
  };

  const handleStudioExport = async () => {
    try {
      setIsExporting(true);
      setProgress(0);

      const renderedBlob = await renderVideoWithBackground({
        sourceUrl: videoUrl,
        background,
        trim,
        zoom,
        onProgress: (p) => setProgress(p),
      });

      downloadFile(renderedBlob, `${title || 'edited_recording'}.mp4`);
      setIsExporting(false);
      onClose();
    } catch (err) {
      console.error('Failed to export video:', err);
      setIsExporting(false);
      // Fallback to original download
      if (originalBlob) {
        handleInstantDownload();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 select-none animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-[#161922] border border-[#2a3042] rounded-2xl p-6 shadow-2xl space-y-5 text-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Download className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-white">Export Video</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#202534] transition disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Export Options */}
        {isExporting ? (
          <div className="py-8 flex flex-col items-center justify-center space-y-4 text-center">
            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
            <div>
              <div className="text-sm font-semibold text-white">Rendering Studio Video...</div>
              <div className="text-xs text-slate-400 mt-1">Applying background gradient & trims</div>
            </div>
            {/* Progress Bar */}
            <div className="w-full bg-[#202534] h-2 rounded-full overflow-hidden">
              <div
                style={{ width: `${progress}%` }}
                className="bg-emerald-500 h-full transition-all duration-200 rounded-full"
              />
            </div>
            <span className="font-mono text-xs text-emerald-400 font-bold">{progress}%</span>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Option 1: Render with Custom Background */}
            <button
              type="button"
              onClick={handleStudioExport}
              className="w-full flex items-start gap-3 p-3.5 rounded-xl bg-gradient-to-r from-emerald-500/15 via-emerald-500/10 to-transparent hover:from-emerald-500/25 border border-emerald-500/40 text-left transition group cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>Export with Background Frame</span>
                  <span className="text-[10px] bg-emerald-500/30 text-emerald-300 px-1.5 py-0.2 rounded font-semibold">
                    Recommended
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  Renders your video centered over the custom gradient canvas with rounded corners and shadow.
                </div>
              </div>
            </button>

            {/* Option 2: Instant Raw Download */}
            <button
              type="button"
              onClick={handleInstantDownload}
              className="w-full flex items-start gap-3 p-3.5 rounded-xl bg-[#1d212d] hover:bg-[#242938] border border-[#2c3345] text-left transition cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#2a3044] text-slate-300 flex items-center justify-center shrink-0">
                <Download className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold text-white">Instant Raw Download</div>
                <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  Fast lossless export of your original screen recording file without background framing.
                </div>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
