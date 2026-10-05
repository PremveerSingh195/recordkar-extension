import React, { useState } from 'react';
import {
  Video,
  Undo2,
  Redo2,
  Check,
  HelpCircle,
  Edit2,
} from 'lucide-react';

interface EditorHeaderProps {
  title: string;
  onTitleChange: (newTitle: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onExport: () => void;
  onHelp: () => void;
}

export const EditorHeader: React.FC<EditorHeaderProps> = ({
  title,
  onTitleChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onExport,
  onHelp,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (tempTitle.trim()) {
      onTitleChange(tempTitle.trim());
    } else {
      setTempTitle(title);
    }
  };

  return (
    <header className="h-14 bg-[#12141c] border-b border-[#222634] px-4 flex items-center justify-between select-none">
      {/* Left: Brand + Undo / Redo */}
      <div className="flex items-center gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Video className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sm tracking-tight text-white">
            OpenRecord
          </span>
        </div>

        <div className="h-4 w-[1px] bg-[#2a2f40]" />

        {/* Undo / Redo */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z / ⌘Z)"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e2230] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y / ⌘⇧Z)"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e2230] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center: Editable Project Title */}
      <div className="flex items-center gap-2">
        {isEditingTitle ? (
          <input
            type="text"
            value={tempTitle}
            onChange={(e) => setTempTitle(e.target.value)}
            onBlur={handleTitleSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleTitleSubmit();
              if (e.key === 'Escape') {
                setTempTitle(title);
                setIsEditingTitle(false);
              }
            }}
            autoFocus
            className="bg-[#1c202d] text-white text-xs px-2.5 py-1 rounded-md border border-emerald-500/50 outline-none w-48 text-center"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsEditingTitle(true)}
            className="group flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-[#1c202d] text-xs text-slate-300 hover:text-white transition"
          >
            <span className="font-medium max-w-[200px] truncate">{title}</span>
            <Edit2 className="w-3 h-3 text-slate-500 group-hover:text-slate-300" />
          </button>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onHelp}
          title="Keyboard shortcuts & help"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-[#1c202d] transition"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Help</span>
        </button>

        {/* Done / Export Video Button (matching screenshot) */}
        <button
          type="button"
          onClick={onExport}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-500/25 transition active:scale-[0.98] cursor-pointer"
        >
          <Check className="w-4 h-4 stroke-[3]" />
          <span>Done</span>
        </button>
      </div>
    </header>
  );
};
