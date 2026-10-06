import React from 'react';
import {
  Sliders,
  Sparkles,
  RotateCcw,
  Sun,
  Contrast,
  Palette,
  Droplet,
} from 'lucide-react';
import {
  FilterConfig,
  FILTER_PRESETS,
  DEFAULT_FILTERS,
} from '../../types/editor';

interface FilterPanelProps {
  filters: FilterConfig;
  onChange: (updated: Partial<FilterConfig>) => void;
  onReset: () => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  onChange,
  onReset,
}) => {
  const applyPreset = (presetFilters: Partial<FilterConfig>) => {
    onChange({
      ...DEFAULT_FILTERS,
      ...presetFilters,
    });
  };

  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-5 overflow-y-auto select-none shrink-0 text-slate-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Color & Filters
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Cinematic color grading & visual filters
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          title="Reset filters to original"
          className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-[#202535] transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Preset Gallery */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Cinematic Presets</span>
        </h4>
        <div className="grid grid-cols-2 gap-2">
          {FILTER_PRESETS.map((preset) => {
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.filters)}
                className="p-2.5 rounded-xl bg-[#1c202d] hover:bg-[#252b3d] border border-[#272d3f] hover:border-emerald-500/50 text-left transition group cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-200 group-hover:text-emerald-400 transition-colors">
                  {preset.name}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {preset.id === 'normal' ? 'Natural look' : 'Color tuned'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
          <Sliders className="w-3.5 h-3.5 text-emerald-400" />
          <span>Color Adjustments</span>
        </h4>

        {/* Brightness */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Sun className="w-3 h-3 text-amber-400" />
              <span>Brightness</span>
            </span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {filters.brightness}%
            </span>
          </div>
          <input
            type="range"
            min="50"
            max="150"
            step="1"
            value={filters.brightness}
            onChange={(e) => onChange({ brightness: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Contrast */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Contrast className="w-3 h-3 text-cyan-400" />
              <span>Contrast</span>
            </span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {filters.contrast}%
            </span>
          </div>
          <input
            type="range"
            min="50"
            max="150"
            step="1"
            value={filters.contrast}
            onChange={(e) => onChange({ contrast: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Saturation */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Palette className="w-3 h-3 text-pink-400" />
              <span>Saturation</span>
            </span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {filters.saturate}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="200"
            step="2"
            value={filters.saturate}
            onChange={(e) => onChange({ saturate: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Hue Rotate */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Droplet className="w-3 h-3 text-indigo-400" />
              <span>Hue Rotation</span>
            </span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {filters.hueRotate}°
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="360"
            step="5"
            value={filters.hueRotate}
            onChange={(e) => onChange({ hueRotate: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Blur */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Soft Blur</span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {filters.blur}px
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="15"
            step="0.5"
            value={filters.blur}
            onChange={(e) => onChange({ blur: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Sepia & Grayscale */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Sepia Vintage</span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {filters.sepia}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={filters.sepia}
            onChange={(e) => onChange({ sepia: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Grayscale</span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {filters.grayscale}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={filters.grayscale}
            onChange={(e) => onChange({ grayscale: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Invert Colors</span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {filters.invert}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={filters.invert}
            onChange={(e) => onChange({ invert: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
