import React from 'react';
import {
  Palette,
  Maximize2,
  Scissors,
  RotateCw,
  Sliders,
  Type,
  Smile,
  Volume2,
  Sparkles,
  Download,
} from 'lucide-react';
import { EditorTool } from '../../types/editor';

interface ToolRailProps {
  activeTool: EditorTool;
  onSelectTool: (tool: EditorTool) => void;
}

export const ToolRail: React.FC<ToolRailProps> = ({ activeTool, onSelectTool }) => {
  const tools: { id: EditorTool; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'background', label: 'Background & Frame', icon: Palette },
    { id: 'canvas', label: 'Aspect & Canvas', icon: Maximize2 },
    { id: 'trim', label: 'Trim, Cut & Speed', icon: Scissors },
    { id: 'transform', label: 'Crop, Rotate & Scale', icon: RotateCw },
    { id: 'filters', label: 'Color & Video Filters', icon: Sliders },
    { id: 'text', label: 'Text & Subtitles', icon: Type },
    { id: 'stickers', label: 'Stickers & Redaction', icon: Smile },
    { id: 'audio', label: 'Audio & Music', icon: Volume2 },
    { id: 'effects', label: 'Transitions & Vignette', icon: Sparkles },
    { id: 'export', label: 'Export & Snapshot', icon: Download },
  ];

  return (
    <aside className="w-16 bg-[#12141c] border-r border-[#222634] flex flex-col items-center py-3 space-y-1.5 select-none shrink-0 overflow-y-auto">
      {tools.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;

        return (
          <button
            key={tool.id}
            type="button"
            onClick={() => onSelectTool(tool.id)}
            title={tool.label}
            className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center transition-all group relative cursor-pointer ${
              isActive
                ? 'bg-[#222736] text-emerald-400 shadow-md border border-emerald-500/40 ring-1 ring-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-[#1a1e2b]'
            }`}
          >
            <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
            <span className="text-[9px] font-medium leading-none mt-1 opacity-80 truncate max-w-[42px]">
              {tool.label.split(' ')[0]}
            </span>
          </button>
        );
      })}
    </aside>
  );
};
