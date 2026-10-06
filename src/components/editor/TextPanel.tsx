import React, { useState } from 'react';
import {
  Type,
  Plus,
  Trash2,
  Bold,
  Italic,
  Clock,
  Sparkles,
} from 'lucide-react';
import { TextOverlay } from '../../types/editor';

interface TextPanelProps {
  overlays: TextOverlay[];
  durationSeconds: number;
  currentTime: number;
  onChange: (overlays: TextOverlay[]) => void;
}

export const TextPanel: React.FC<TextPanelProps> = ({
  overlays,
  durationSeconds,
  currentTime,
  onChange,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(
    overlays[0]?.id || null
  );

  const activeOverlay = overlays.find((o) => o.id === selectedId) || overlays[0] || null;

  const handleAddOverlay = () => {
    const newId = `text-${Date.now()}`;
    const newOverlay: TextOverlay = {
      id: newId,
      text: 'Add your title or subtitle',
      fontSize: 28,
      fontFamily: 'Inter',
      fontWeight: 'bold',
      fontStyle: 'normal',
      color: '#ffffff',
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      paddingX: 16,
      paddingY: 8,
      borderRadius: 12,
      shadow: true,
      x: 50,
      y: 85,
      align: 'center',
      startTime: 0,
      endTime: durationSeconds > 0 ? durationSeconds : 10,
    };
    onChange([...overlays, newOverlay]);
    setSelectedId(newId);
  };

  const handleUpdate = (updated: Partial<TextOverlay>) => {
    if (!activeOverlay) return;
    onChange(
      overlays.map((o) => (o.id === activeOverlay.id ? { ...o, ...updated } : o))
    );
  };

  const handleDelete = (id: string) => {
    const remaining = overlays.filter((o) => o.id !== id);
    onChange(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id || null);
    }
  };

  const applyPresetPosition = (pos: 'top' | 'center' | 'lower' | 'bottom') => {
    if (!activeOverlay) return;
    switch (pos) {
      case 'top':
        handleUpdate({ x: 50, y: 12, align: 'center' });
        break;
      case 'center':
        handleUpdate({ x: 50, y: 50, align: 'center' });
        break;
      case 'lower':
        handleUpdate({ x: 50, y: 75, align: 'center' });
        break;
      case 'bottom':
        handleUpdate({ x: 50, y: 88, align: 'center' });
        break;
    }
  };

  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-4 overflow-y-auto select-none shrink-0 text-slate-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Text & Captions
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Add titles, lower-thirds & subtitles
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddOverlay}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-sm transition active:scale-95 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Text</span>
        </button>
      </div>

      {/* Layer selector tabs */}
      {overlays.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 shrink-0 min-h-[36px] items-center">
          {overlays.map((o, idx) => {
            const isSelected = activeOverlay?.id === o.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => setSelectedId(o.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#252b3d] text-emerald-400 border border-emerald-500/40 shadow-sm'
                    : 'bg-[#181d29] text-slate-400 hover:text-white hover:bg-[#202636]'
                }`}
              >
                <span>Layer {idx + 1}</span>
                <span className="text-[10px] opacity-60 truncate max-w-[80px]">
                  {o.text}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {activeOverlay ? (
        <div className="space-y-4">
          {/* Text Content Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Text Content</span>
              <button
                type="button"
                onClick={() => handleDelete(activeOverlay.id)}
                className="text-rose-400 hover:text-rose-300 text-[11px] flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={activeOverlay.text}
              onChange={(e) => handleUpdate({ text: e.target.value })}
              className="w-full bg-[#1c202d] border border-[#2a3044] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 resize-none font-medium"
              placeholder="Enter text here..."
            />
          </div>

          {/* Preset Positions */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              <span>Quick Layout</span>
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => applyPresetPosition('top')}
                className="py-1.5 px-2 rounded-lg bg-[#1c202d] hover:bg-[#252a3a] text-[10px] font-medium text-slate-300 hover:text-white text-center"
              >
                Top Banner
              </button>
              <button
                type="button"
                onClick={() => applyPresetPosition('center')}
                className="py-1.5 px-2 rounded-lg bg-[#1c202d] hover:bg-[#252a3a] text-[10px] font-medium text-slate-300 hover:text-white text-center"
              >
                Center
              </button>
              <button
                type="button"
                onClick={() => applyPresetPosition('lower')}
                className="py-1.5 px-2 rounded-lg bg-[#1c202d] hover:bg-[#252a3a] text-[10px] font-medium text-slate-300 hover:text-white text-center"
              >
                Lower-3rd
              </button>
              <button
                type="button"
                onClick={() => applyPresetPosition('bottom')}
                className="py-1.5 px-2 rounded-lg bg-[#1c202d] hover:bg-[#252a3a] text-[10px] font-medium text-slate-300 hover:text-white text-center"
              >
                Subtitle
              </button>
            </div>
          </div>

          {/* Typography: Font family & Size */}
          <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Font Size</span>
                <span className="font-mono text-emerald-400 font-semibold">
                  {activeOverlay.fontSize}px
                </span>
              </div>
              <input
                type="range"
                min="12"
                max="72"
                step="1"
                value={activeOverlay.fontSize}
                onChange={(e) => handleUpdate({ fontSize: Number(e.target.value) })}
                className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Font Family</label>
                <select
                  value={activeOverlay.fontFamily}
                  onChange={(e) => handleUpdate({ fontFamily: e.target.value })}
                  className="w-full bg-[#252a3a] border border-[#30374c] rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none"
                >
                  <option value="Inter">Inter</option>
                  <option value="Arial, sans-serif">Arial Sans</option>
                  <option value="Impact, sans-serif">Impact Bold</option>
                  <option value="Georgia, serif">Georgia Serif</option>
                  <option value="monospace">Monospace</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Style & Weight</label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdate({
                        fontWeight: activeOverlay.fontWeight === 'bold' ? 'normal' : 'bold',
                      })
                    }
                    className={`p-1.5 flex-1 rounded-lg border flex items-center justify-center ${
                      activeOverlay.fontWeight === 'bold'
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#252a3a] border-transparent text-slate-300'
                    }`}
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdate({
                        fontStyle:
                          activeOverlay.fontStyle === 'italic' ? 'normal' : 'italic',
                      })
                    }
                    className={`p-1.5 flex-1 rounded-lg border flex items-center justify-center ${
                      activeOverlay.fontStyle === 'italic'
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#252a3a] border-transparent text-slate-300'
                    }`}
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Colors */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#262c3e]">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Text Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={activeOverlay.color}
                    onChange={(e) => handleUpdate({ color: e.target.value })}
                    className="w-7 h-7 rounded-md cursor-pointer border border-[#30374c] bg-transparent"
                  />
                  <span className="font-mono text-xs text-slate-300">
                    {activeOverlay.color}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Background Pill</label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleUpdate({ backgroundColor: 'transparent' })}
                    className={`px-2 py-1 text-[10px] rounded border ${
                      activeOverlay.backgroundColor === 'transparent'
                        ? 'border-emerald-400 text-emerald-300'
                        : 'border-[#30374c] text-slate-400'
                    }`}
                  >
                    None
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdate({ backgroundColor: 'rgba(0, 0, 0, 0.75)' })
                    }
                    className={`px-2 py-1 text-[10px] rounded border ${
                      activeOverlay.backgroundColor.includes('0, 0, 0')
                        ? 'border-emerald-400 text-emerald-300'
                        : 'border-[#30374c] text-slate-400'
                    }`}
                  >
                    Dark
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdate({ backgroundColor: 'rgba(16, 185, 129, 0.85)' })
                    }
                    className={`px-2 py-1 text-[10px] rounded border ${
                      activeOverlay.backgroundColor.includes('16, 185, 129')
                        ? 'border-emerald-400 text-emerald-300'
                        : 'border-[#30374c] text-slate-400'
                    }`}
                  >
                    Green
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Position Coordinates */}
          <div className="space-y-2 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Vertical Position (Y)</span>
              <span className="font-mono text-emerald-400">{activeOverlay.y}%</span>
            </div>
            <input
              type="range"
              min="5"
              max="95"
              step="1"
              value={activeOverlay.y}
              onChange={(e) => handleUpdate({ y: Number(e.target.value) })}
              className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
            />

            <div className="flex justify-between text-xs pt-1">
              <span className="text-slate-400">Horizontal Position (X)</span>
              <span className="font-mono text-emerald-400">{activeOverlay.x}%</span>
            </div>
            <input
              type="range"
              min="5"
              max="95"
              step="1"
              value={activeOverlay.x}
              onChange={(e) => handleUpdate({ x: Number(e.target.value) })}
              className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Timing (In/Out) */}
          <div className="space-y-2 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Display Timing</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleUpdate({ startTime: currentTime })}
                  className="text-[10px] text-emerald-400 hover:text-emerald-300"
                >
                  Set to Now ({currentTime.toFixed(1)}s)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdate({
                      startTime: 0,
                      endTime: durationSeconds || 10,
                    })
                  }
                  className="text-[10px] text-slate-400 hover:text-white"
                >
                  Always
                </button>
              </div>
            </div>
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>
                Start: <strong className="text-emerald-400">{activeOverlay.startTime.toFixed(1)}s</strong>
              </span>
              <span>
                End: <strong className="text-emerald-400">{activeOverlay.endTime.toFixed(1)}s</strong>
              </span>
            </div>
            <input
              type="range"
              min="0"
              max={Math.max(0.1, durationSeconds)}
              step="0.1"
              value={activeOverlay.startTime}
              onChange={(e) => handleUpdate({ startTime: Number(e.target.value) })}
              className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
            />
            <input
              type="range"
              min="0"
              max={Math.max(0.1, durationSeconds)}
              step="0.1"
              value={activeOverlay.endTime}
              onChange={(e) => handleUpdate({ endTime: Number(e.target.value) })}
              className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-[#1c202d] rounded-2xl border border-[#262c3e] space-y-3">
          <Type className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-xs text-slate-400">
            No text overlays added yet. Click &quot;Add Text&quot; to place a title or subtitle over your video.
          </p>
        </div>
      )}
    </div>
  );
};
