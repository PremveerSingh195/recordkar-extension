import React, { useRef } from 'react';
import { Pipette, Upload, Sparkles } from 'lucide-react';
import { BackgroundConfig, GRADIENT_PRESETS } from '../../types/editor';

interface BackgroundPanelProps {
  config: BackgroundConfig;
  onChange: (updated: Partial<BackgroundConfig>) => void;
}

export const BackgroundPanel: React.FC<BackgroundPanelProps> = ({ config, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        onChange({
          type: 'image',
          value: dataUrl,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-5 overflow-y-auto select-none shrink-0 text-slate-200">
      {/* Header */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Background
        </h3>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Pick a gradient, solid color, or custom image
        </p>
      </div>

      {/* Preset Gradients Grid (matching screenshot 4x3) */}
      <div className="grid grid-cols-4 gap-2">
        {GRADIENT_PRESETS.map((preset) => {
          const isSelected =
            config.type === 'gradient' && config.value === preset.gradient;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                onChange({
                  type: 'gradient',
                  value: preset.gradient,
                })
              }
              title={preset.name}
              style={{ background: preset.gradient }}
              className={`aspect-square rounded-xl transition-all transform hover:scale-105 cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-white ring-offset-2 ring-offset-[#161922] shadow-lg scale-105'
                  : 'opacity-85 hover:opacity-100 border border-white/10'
              }`}
            />
          );
        })}

        {/* Solid Color Picker Button */}
        <label
          title="Pick solid color"
          className="relative aspect-square rounded-xl bg-[#222736] hover:bg-[#2a3042] border border-[#32394d] flex flex-col items-center justify-center cursor-pointer transition-all transform hover:scale-105 text-slate-300 hover:text-white"
        >
          <Pipette className="w-4 h-4" />
          <input
            type="color"
            value={config.type === 'color' ? config.value : '#0f172a'}
            onChange={(e) =>
              onChange({
                type: 'color',
                value: e.target.value,
              })
            }
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </label>

        {/* Upload Custom Image Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Upload custom background image"
          className="aspect-square rounded-xl bg-[#222736] hover:bg-[#2a3042] border border-[#32394d] flex flex-col items-center justify-center cursor-pointer transition-all transform hover:scale-105 text-slate-300 hover:text-white"
        >
          <Upload className="w-4 h-4" />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </button>
      </div>

      <div className="h-[1px] bg-[#222634]" />

      {/* Frame Styling Controls */}
      <div className="space-y-4">
        <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Frame & Layout</span>
        </h4>

        {/* Inset Padding Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Canvas Padding</span>
            <span className="font-mono text-slate-300">{config.padding}px</span>
          </div>
          <input
            type="range"
            min="0"
            max="60"
            step="4"
            value={config.padding}
            onChange={(e) => onChange({ padding: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Border Radius Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Border Radius</span>
            <span className="font-mono text-slate-300">{config.borderRadius}px</span>
          </div>
          <input
            type="range"
            min="0"
            max="32"
            step="2"
            value={config.borderRadius}
            onChange={(e) => onChange({ borderRadius: Number(e.target.value) })}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Shadow Selector */}
        <div className="space-y-1.5">
          <span className="text-xs text-slate-400">Shadow Style</span>
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {(['none', 'soft', 'heavy', 'glow'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChange({ shadow: s })}
                className={`py-1.5 px-2 rounded-lg text-[10px] font-semibold capitalize transition ${
                  config.shadow === s
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'bg-[#222736] text-slate-400 hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
