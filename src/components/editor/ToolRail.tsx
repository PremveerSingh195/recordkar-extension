import {
  Image as ImageIcon,
  Scissors,
  Maximize2,
  Volume2,
  Sparkles,
  Settings,
  Download,
} from 'lucide-react';
import { EditorTool } from '../../types/editor';

interface ToolRailProps {
  activeTool: EditorTool;
  onSelectTool: (tool: EditorTool) => void;
}

export const ToolRail: React.FC<ToolRailProps> = ({ activeTool, onSelectTool }) => {
  const tools: { id: EditorTool; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'background', label: 'Background', icon: ImageIcon },
    { id: 'zoom', label: 'Smart Zoom', icon: Sparkles },
    { id: 'trim', label: 'Trim & Cut', icon: Scissors },
    { id: 'canvas', label: 'Canvas', icon: Maximize2 },
    { id: 'audio', label: 'Audio', icon: Volume2 },
    { id: 'effects', label: 'Settings', icon: Settings },
    { id: 'export', label: 'Export', icon: Download },
  ];

  return (
    <aside className="w-14 bg-[#12141c] border-r border-[#222634] flex flex-col items-center py-3 space-y-2 select-none shrink-0">
      {tools.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;

        return (
          <button
            key={tool.id}
            type="button"
            onClick={() => onSelectTool(tool.id)}
            title={tool.label}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              isActive
                ? 'bg-[#222736] text-emerald-400 shadow-sm border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-[#1a1e2b]'
            }`}
          >
            <Icon className="w-5 h-5" />
          </button>
        );
      })}
    </aside>
  );
};
