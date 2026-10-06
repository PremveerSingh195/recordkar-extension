import React from 'react';
import {
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  ZoomIn,
  Move,
  Crop,
  RotateCcw as ResetIcon,
} from 'lucide-react';
import { TransformConfig } from '../../types/editor';

interface TransformPanelProps {
  config: TransformConfig;
  onChange: (updated: Partial<TransformConfig>) => void;
  onReset: () => void;
}

export const TransformPanel: React.FC<TransformPanelProps> = ({
  config,
  onChange,
  onReset,
}) => {
  const handleRotateCw = () => {
    const nextRot = ((config.rotation + 90) % 360) as 0 | 90 | 180 | 270;
    onChange({ rotation: nextRot });
  };

  const handleRotateCcw = () => {
    const nextRot = ((config.rotation + 270) % 360) as 0 | 90 | 180 | 270;
    onChange({ rotation: nextRot });
  };

  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-5 overflow-y-auto select-none shrink-0 text-slate-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Transform & Crop
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Rotate, flip, zoom, pan & crop video frame
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          title="Reset transforms"
          className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-[#202535] transition"
        >
          <ResetIcon className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Rotation & Flip Controls */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <div className="text-xs font-semibold text-slate-300">Orientation & Flip</div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleRotateCcw}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#252a3a] hover:bg-[#2e3448] text-xs font-medium text-slate-200 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
            <span>-90° Left</span>
          </button>
          <button
            type="button"
            onClick={handleRotateCw}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#252a3a] hover:bg-[#2e3448] text-xs font-medium text-slate-200 transition"
          >
            <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
            <span>+90° Right</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onChange({ flipHorizontal: !config.flipHorizontal })}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs font-medium transition ${
              config.flipHorizontal
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-[#252a3a] border-transparent text-slate-300 hover:bg-[#2e3448]'
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5 text-emerald-400" />
            <span>Flip Horizontal</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ flipVertical: !config.flipVertical })}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs font-medium transition ${
              config.flipVertical
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-[#252a3a] border-transparent text-slate-300 hover:bg-[#2e3448]'
            }`}
          >
            <FlipVertical className="w-3.5 h-3.5 text-emerald-400" />
            <span>Flip Vertical</span>
          </button>
        </div>

        <div className="flex justify-between items-center text-[11px] text-slate-400 pt-1">
          <span>Current Rotation:</span>
          <span className="font-mono text-emerald-400 font-semibold">{config.rotation}°</span>
        </div>
      </div>

      {/* Scale & Zoom Slider */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <ZoomIn className="w-3.5 h-3.5 text-emerald-400" />
            <span>Zoom / Scale</span>
          </span>
          <span className="font-mono text-emerald-400 font-semibold">
            {Math.round(config.scale * 100)}%
          </span>
        </div>
        <input
          type="range"
          min="1"
          max="2"
          step="0.05"
          value={config.scale}
          onChange={(e) => onChange({ scale: Number(e.target.value) })}
          className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
        />

        {/* Pan X and Pan Y */}
        <div className="space-y-2 pt-2 border-t border-[#272d3e]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Move className="w-3 h-3 text-slate-400" />
              <span>Pan X (Horizontal)</span>
            </span>
            <span className="font-mono text-slate-300 text-[11px]">{config.panX}%</span>
          </div>
          <input
            type="range"
            min="-50"
            max="50"
            step="1"
            value={config.panX}
            onChange={(e) => onChange({ panX: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-slate-400 flex items-center gap-1">
              <Move className="w-3 h-3 text-slate-400" />
              <span>Pan Y (Vertical)</span>
            </span>
            <span className="font-mono text-slate-300 text-[11px]">{config.panY}%</span>
          </div>
          <input
            type="range"
            min="-50"
            max="50"
            step="1"
            value={config.panY}
            onChange={(e) => onChange({ panY: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>

      {/* Crop Inset Sliders */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Crop className="w-3.5 h-3.5 text-emerald-400" />
            <span>Crop Video Bounds</span>
          </span>
          <button
            type="button"
            onClick={() =>
              onChange({
                crop: { top: 0, bottom: 0, left: 0, right: 0 },
              })
            }
            className="text-[10px] text-slate-400 hover:text-white"
          >
            Reset Crop
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Crop Top:</span>
            <span className="font-mono text-emerald-400">{config.crop.top}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            step="1"
            value={config.crop.top}
            onChange={(e) =>
              onChange({
                crop: { ...config.crop, top: Number(e.target.value) },
              })
            }
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />

          <div className="flex justify-between text-[11px] text-slate-400 pt-1">
            <span>Crop Bottom:</span>
            <span className="font-mono text-emerald-400">{config.crop.bottom}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            step="1"
            value={config.crop.bottom}
            onChange={(e) =>
              onChange({
                crop: { ...config.crop, bottom: Number(e.target.value) },
              })
            }
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />

          <div className="flex justify-between text-[11px] text-slate-400 pt-1">
            <span>Crop Left:</span>
            <span className="font-mono text-emerald-400">{config.crop.left}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            step="1"
            value={config.crop.left}
            onChange={(e) =>
              onChange({
                crop: { ...config.crop, left: Number(e.target.value) },
              })
            }
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />

          <div className="flex justify-between text-[11px] text-slate-400 pt-1">
            <span>Crop Right:</span>
            <span className="font-mono text-emerald-400">{config.crop.right}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            step="1"
            value={config.crop.right}
            onChange={(e) =>
              onChange({
                crop: { ...config.crop, right: Number(e.target.value) },
              })
            }
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
