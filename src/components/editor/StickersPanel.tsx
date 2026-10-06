import React, { useState, useRef } from 'react';
import {
  Smile,
  Shield,
  EyeOff,
  Trash2,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import {
  RedactionBox,
  StickerOverlay,
  WatermarkConfig,
} from '../../types/editor';

interface StickersPanelProps {
  redactions: RedactionBox[];
  stickers: StickerOverlay[];
  watermark: WatermarkConfig;
  durationSeconds: number;
  onRedactionsChange: (redactions: RedactionBox[]) => void;
  onStickersChange: (stickers: StickerOverlay[]) => void;
  onWatermarkChange: (watermark: Partial<WatermarkConfig>) => void;
}

const EMOJI_PRESETS = [
  '🔥', '🚀', '👍', '💡', '⚠️', '🎯', '⭐', '💻',
  '⚡', '🔔', '❤️', '🎉', '💯', '👏', '👀', '✨'
];

export const StickersPanel: React.FC<StickersPanelProps> = ({
  redactions,
  stickers,
  watermark,
  durationSeconds,
  onRedactionsChange,
  onStickersChange,
  onWatermarkChange,
}) => {
  const [activeTab, setActiveTab] = useState<'redact' | 'stickers' | 'watermark'>('redact');
  const watermarkInputRef = useRef<HTMLInputElement>(null);

  // Redaction handlers
  const handleAddRedaction = (type: 'blur' | 'blackout') => {
    const newBox: RedactionBox = {
      id: `redact-${Date.now()}`,
      type,
      x: 35,
      y: 40,
      width: 30,
      height: 15,
      blurAmount: 16,
      startTime: 0,
      endTime: durationSeconds > 0 ? durationSeconds : 10,
    };
    onRedactionsChange([...redactions, newBox]);
  };

  const handleUpdateRedaction = (id: string, updated: Partial<RedactionBox>) => {
    onRedactionsChange(
      redactions.map((r) => (r.id === id ? { ...r, ...updated } : r))
    );
  };

  const handleDeleteRedaction = (id: string) => {
    onRedactionsChange(redactions.filter((r) => r.id !== id));
  };

  // Sticker handlers
  const handleAddSticker = (emoji: string) => {
    const newSticker: StickerOverlay = {
      id: `sticker-${Date.now()}`,
      content: emoji,
      size: 54,
      x: 50,
      y: 50,
      rotation: 0,
      startTime: 0,
      endTime: durationSeconds > 0 ? durationSeconds : 10,
    };
    onStickersChange([...stickers, newSticker]);
  };

  const handleUpdateSticker = (id: string, updated: Partial<StickerOverlay>) => {
    onStickersChange(
      stickers.map((s) => (s.id === id ? { ...s, ...updated } : s))
    );
  };

  const handleDeleteSticker = (id: string) => {
    onStickersChange(stickers.filter((s) => s.id !== id));
  };

  // Watermark file upload
  const handleWatermarkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        onWatermarkChange({
          enabled: true,
          imageUrl: reader.result as string,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-4 overflow-y-auto select-none shrink-0 text-slate-200">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Stickers & Privacy
        </h3>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Blur passwords, add emojis & brand watermarks
        </p>
      </div>

      {/* Mode Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1 bg-[#181d29] p-1 rounded-xl border border-[#252b3d] shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('redact')}
          className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition ${
            activeTab === 'redact'
              ? 'bg-[#252b3d] text-emerald-400 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Blur Mask</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('stickers')}
          className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition ${
            activeTab === 'stickers'
              ? 'bg-[#252b3d] text-emerald-400 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Smile className="w-3.5 h-3.5" />
          <span>Stickers</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('watermark')}
          className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition ${
            activeTab === 'watermark'
              ? 'bg-[#252b3d] text-emerald-400 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Logo</span>
        </button>
      </div>

      {/* TAB 1: Privacy Blur & Redaction */}
      {activeTab === 'redact' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleAddRedaction('blur')}
              className="py-2 px-3 rounded-xl bg-[#202636] hover:bg-[#293145] border border-[#2c344a] text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition"
            >
              <EyeOff className="w-3.5 h-3.5 text-emerald-400" />
              <span>+ Blur Box</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddRedaction('blackout')}
              className="py-2 px-3 rounded-xl bg-[#202636] hover:bg-[#293145] border border-[#2c344a] text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition"
            >
              <Shield className="w-3.5 h-3.5 text-rose-400" />
              <span>+ Blackout</span>
            </button>
          </div>

          {redactions.length === 0 ? (
            <div className="p-5 text-center bg-[#1c202d] rounded-xl border border-[#262c3e] space-y-2">
              <Shield className="w-6 h-6 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">
                Hide sensitive credentials, passwords or emails by placing a blur or blackout box.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {redactions.map((box, idx) => (
                <div
                  key={box.id}
                  className="p-3 rounded-xl bg-[#1c202d] border border-[#262c3e] space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">
                      Mask {idx + 1} ({box.type === 'blur' ? 'Privacy Blur' : 'Blackout'})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteRedaction(box.id)}
                      className="text-rose-400 hover:text-rose-300 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Position X and Y */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Horizontal (X)</span>
                      <span className="font-mono text-emerald-400">{box.x}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="90"
                      step="1"
                      value={box.x}
                      onChange={(e) =>
                        handleUpdateRedaction(box.id, { x: Number(e.target.value) })
                      }
                      className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Vertical (Y)</span>
                      <span className="font-mono text-emerald-400">{box.y}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="90"
                      step="1"
                      value={box.y}
                      onChange={(e) =>
                        handleUpdateRedaction(box.id, { y: Number(e.target.value) })
                      }
                      className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Width & Height */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">
                        Width ({box.width}%)
                      </span>
                      <input
                        type="range"
                        min="5"
                        max="80"
                        step="1"
                        value={box.width}
                        onChange={(e) =>
                          handleUpdateRedaction(box.id, { width: Number(e.target.value) })
                        }
                        className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">
                        Height ({box.height}%)
                      </span>
                      <input
                        type="range"
                        min="5"
                        max="80"
                        step="1"
                        value={box.height}
                        onChange={(e) =>
                          handleUpdateRedaction(box.id, { height: Number(e.target.value) })
                        }
                        className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Stickers & Emojis */}
      {activeTab === 'stickers' && (
        <div className="space-y-4">
          <div>
            <span className="text-xs font-semibold text-slate-300 block mb-2">
              Click Emoji to Add to Video
            </span>
            <div className="grid grid-cols-4 gap-2">
              {EMOJI_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleAddSticker(emoji)}
                  className="h-11 rounded-xl bg-[#1c202d] hover:bg-[#262c3e] border border-[#272d3f] text-2xl flex items-center justify-center transition active:scale-95 cursor-pointer shadow-sm"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {stickers.length > 0 && (
            <div className="space-y-3 pt-2">
              <span className="text-xs font-semibold text-slate-300 block">
                Active Stickers ({stickers.length})
              </span>
              {stickers.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-[#1c202d] border border-[#262c3e] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-xl">{s.content}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSticker(s.id)}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Size</span>
                      <span className="font-mono text-emerald-400">{s.size}px</span>
                    </div>
                    <input
                      type="range"
                      min="24"
                      max="120"
                      step="2"
                      value={s.size}
                      onChange={(e) =>
                        handleUpdateSticker(s.id, { size: Number(e.target.value) })
                      }
                      className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 block">X ({s.x}%)</span>
                      <input
                        type="range"
                        min="5"
                        max="95"
                        step="1"
                        value={s.x}
                        onChange={(e) =>
                          handleUpdateSticker(s.id, { x: Number(e.target.value) })
                        }
                        className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Y ({s.y}%)</span>
                      <input
                        type="range"
                        min="5"
                        max="95"
                        step="1"
                        value={s.y}
                        onChange={(e) =>
                          handleUpdateSticker(s.id, { y: Number(e.target.value) })
                        }
                        className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Logo Watermark */}
      {activeTab === 'watermark' && (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-[#1c202d] border border-[#262c3e] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Show Logo Watermark</span>
              <button
                type="button"
                onClick={() => onWatermarkChange({ enabled: !watermark.enabled })}
                className={`w-10 h-5 rounded-full transition relative ${
                  watermark.enabled ? 'bg-emerald-500' : 'bg-[#293043]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                    watermark.enabled ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Upload Logo button */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => watermarkInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#23293c] hover:bg-[#2c334b] text-xs font-medium text-slate-200 transition"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                <span>{watermark.imageUrl ? 'Change Logo Image' : 'Upload Logo PNG'}</span>
              </button>
              <input
                ref={watermarkInputRef}
                type="file"
                accept="image/*"
                onChange={handleWatermarkUpload}
                className="hidden"
              />
            </div>

            {watermark.imageUrl && (
              <div className="flex items-center gap-3 p-2 rounded-lg bg-[#252b3c]">
                <img
                  src={watermark.imageUrl}
                  alt="Watermark preview"
                  className="w-10 h-10 object-contain rounded bg-black/40 p-1"
                />
                <span className="text-[11px] text-emerald-400 font-medium">Logo active</span>
              </div>
            )}
          </div>

          {watermark.enabled && (
            <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
              {/* Corner Placement */}
              <div>
                <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Position
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['top-left', 'Top Left'],
                      ['top-right', 'Top Right'],
                      ['bottom-left', 'Bottom Left'],
                      ['bottom-right', 'Bottom Right'],
                    ] as const
                  ).map(([pos, label]) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => onWatermarkChange({ position: pos })}
                      className={`py-1.5 px-2 text-[11px] rounded-lg border transition ${
                        watermark.position === pos
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                          : 'bg-[#252a3a] border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opacity slider */}
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Opacity</span>
                  <span className="font-mono text-emerald-400">
                    {Math.round(watermark.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={watermark.opacity}
                  onChange={(e) =>
                    onWatermarkChange({ opacity: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* Size slider */}
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Size (% width)</span>
                  <span className="font-mono text-emerald-400">{watermark.size}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="35"
                  step="1"
                  value={watermark.size}
                  onChange={(e) =>
                    onWatermarkChange({ size: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
