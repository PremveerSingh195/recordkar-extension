import React, { useState } from 'react';
import {
  Video,
  Undo2,
  Redo2,
  Check,
  HelpCircle,
  Edit2,
  Crown,
  Sparkles,
  AlertCircle,
  Camera,
  Upload,
} from 'lucide-react';
import { LicenseStatus } from '../../services/license';

interface EditorHeaderProps {
  title: string;
  onTitleChange: (newTitle: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onExport: () => void;
  onHelp: () => void;
  onSnapshot?: () => void;
  onImportVideo?: () => void;
  licenseStatus?: LicenseStatus | null;
  onOpenLicense?: () => void;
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
  onSnapshot,
  onImportVideo,
  licenseStatus,
  onOpenLicense,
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
            RecordKar
          </span>

          {licenseStatus?.isLifetime && (
            <button
              type="button"
              onClick={onOpenLicense}
              title="Lifetime Pro Active"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold hover:bg-emerald-500/25 transition cursor-pointer"
            >
              <Crown className="w-2.5 h-2.5 text-emerald-400 fill-emerald-400" />
              <span>Pro</span>
            </button>
          )}
          {licenseStatus && !licenseStatus.isLifetime && licenseStatus.isTrial && (
            <button
              type="button"
              onClick={onOpenLicense}
              title="Trial active — click to upgrade"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-medium hover:bg-indigo-500/30 transition cursor-pointer"
            >
              <Sparkles className="w-2.5 h-2.5 text-indigo-400" />
              <span>{licenseStatus.formattedTimeLeft} trial</span>
            </button>
          )}
          {licenseStatus && licenseStatus.isExpired && (
            <button
              type="button"
              onClick={onOpenLicense}
              title="Trial expired — click to activate"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-semibold hover:bg-rose-500/30 transition cursor-pointer animate-pulse"
            >
              <AlertCircle className="w-2.5 h-2.5 text-rose-400" />
              <span>Expired</span>
            </button>
          )}
        </div>

        <div className="h-4 w-[1px] bg-[#2a2f40]" />

        {/* Undo / Redo */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z / ⌘Z)"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e2230] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y / ⌘⇧Z)"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e2230] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition cursor-pointer"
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
            className="group flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-[#1c202d] text-xs text-slate-300 hover:text-white transition cursor-pointer"
          >
            <span className="font-medium max-w-[200px] truncate">{title}</span>
            <Edit2 className="w-3 h-3 text-slate-500 group-hover:text-slate-300" />
          </button>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2.5">
        {onImportVideo && (
          <button
            type="button"
            onClick={onImportVideo}
            title="Open and edit a video from your computer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-[#1c202d] hover:bg-[#252b3d] border border-[#2b3348] hover:border-indigo-500/50 transition cursor-pointer shadow-xs"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-400" />
            <span>Open Video</span>
          </button>
        )}

        {onSnapshot && (
          <button
            type="button"
            onClick={onSnapshot}
            title="Capture current video frame snapshot (C)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-[#1c202d] hover:bg-[#252b3d] border border-[#2b3348] transition cursor-pointer shadow-xs"
          >
            <Camera className="w-3.5 h-3.5 text-emerald-400" />
            <span>Snapshot</span>
          </button>
        )}

        <button
          type="button"
          onClick={onHelp}
          title="Keyboard shortcuts & help"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-[#1c202d] transition cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Help</span>
        </button>

        {/* Done / Export Video Button */}
        <button
          type="button"
          onClick={onExport}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-500/25 transition active:scale-[0.98] cursor-pointer"
        >
          <Check className="w-4 h-4 stroke-[3]" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
