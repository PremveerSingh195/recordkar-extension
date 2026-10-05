import React from 'react';
import { Maximize2, Smartphone, Square, Monitor } from 'lucide-react';
import { CanvasConfig } from '../../types/editor';

interface CanvasPanelProps {
  config: CanvasConfig;
  onChange: (updated: Partial<CanvasConfig>) => void;
}

export const CanvasPanel: React.FC<CanvasPanelProps> = ({ config, onChange }) => {
  const ratios: { id: CanvasConfig['aspectRatio']; label: string; sub: string; icon: React.FC<{ className?: string }> }[] = [
    { id: '16:9', label: '16:9 Landscape', sub: 'YouTube, Desktop', icon: Monitor },
    { id: '9:16', label: '9:16 Vertical', sub: 'TikTok, Reels, Shorts', icon: Smartphone },
    { id: '1:1', label: '1:1 Square', sub: 'Instagram, Feed', icon: Square },
    { id: '4:3', label: '4:3 Classic', sub: 'Presentations', icon: Maximize2 },
    { id: 'fill', label: 'Fit to Window', sub: 'Original Aspect', icon: Maximize2 },
  ];

  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-5 overflow-y-auto select-none shrink-0 text-slate-200">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Canvas & Format
        </h3>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Select target social media format or custom aspect ratio
        </p>
      </div>

      <div className="space-y-2">
        {ratios.map((r) => {
          const Icon = r.icon;
          const isSelected = config.aspectRatio === r.id;

          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onChange({ aspectRatio: r.id })}
              className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition ${
                isSelected
                  ? 'bg-[#222736] border-emerald-500/60 shadow-sm text-white'
                  : 'bg-[#1b1f2b] border-[#292e40] text-slate-300 hover:text-white hover:bg-[#202534]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    isSelected ? 'bg-emerald-500 text-white' : 'bg-[#262c3e] text-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold">{r.label}</div>
                  <div className="text-[10px] text-slate-400">{r.sub}</div>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isSelected ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-500'
                }`}
              >
                {r.id}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
