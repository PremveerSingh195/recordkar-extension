import React, { useRef } from 'react';
import {
  Volume2,
  VolumeX,
  Music,
  Upload,
} from 'lucide-react';
import { CanvasConfig, AudioEffectConfig } from '../../types/editor';
import { generateAmbientTrack } from '../../utils/audioGenerator';

interface AudioPanelProps {
  canvasConfig: CanvasConfig;
  audioEffects: AudioEffectConfig;
  onCanvasChange: (updated: Partial<CanvasConfig>) => void;
  onAudioEffectsChange: (updated: Partial<AudioEffectConfig>) => void;
}

export const AudioPanel: React.FC<AudioPanelProps> = ({
  canvasConfig,
  audioEffects,
  onCanvasChange,
  onAudioEffectsChange,
}) => {
  const bgmInputRef = useRef<HTMLInputElement>(null);

  const handleCustomAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onAudioEffectsChange({
        bgm: {
          id: `custom-${Date.now()}`,
          name: file.name.replace(/\.[^/.]+$/, ''),
          url,
          volume: 0.4,
          loop: true,
        },
      });
    }
  };

  const handlePresetMusic = (type: 'lofi' | 'ambient' | 'tech', label: string) => {
    const url = generateAmbientTrack(type);
    onAudioEffectsChange({
      bgm: {
        id: `preset-${type}`,
        name: label,
        url,
        volume: 0.35,
        loop: true,
      },
    });
  };

  return (
    <div className="w-80 bg-[#161922] border-r border-[#222634] p-4 flex flex-col space-y-4 overflow-y-auto select-none shrink-0 text-slate-200">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Audio & Music Studio
        </h3>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Volume boost, audio fades & background music
        </p>
      </div>

      {/* 1. Main Recording Audio Controls */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">Video Audio Track</span>
          <button
            type="button"
            onClick={() => {
              const nextMuted = !canvasConfig.isMuted;
              onCanvasChange({ isMuted: nextMuted });
              onAudioEffectsChange({ isMuted: nextMuted });
            }}
            className={`p-1.5 rounded-lg transition ${
              canvasConfig.isMuted
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                : 'bg-[#252a3a] text-slate-300 hover:text-white'
            }`}
          >
            {canvasConfig.isMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Volume Boost slider (0% to 200%) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Master Volume & Boost</span>
            <span className="font-mono text-emerald-400 font-semibold text-[11px]">
              {canvasConfig.isMuted ? 'Muted' : `${Math.round(audioEffects.volumeBoost * 100)}%`}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="2"
            step="0.05"
            disabled={canvasConfig.isMuted}
            value={audioEffects.volumeBoost}
            onChange={(e) => {
              const val = Number(e.target.value);
              onAudioEffectsChange({ volumeBoost: val });
              onCanvasChange({ volume: Math.min(1, val) });
            }}
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer disabled:opacity-30"
          />
          <div className="flex justify-between text-[10px] text-slate-500 pt-0.5">
            <span>0%</span>
            <span>100% (Norm)</span>
            <span>200% (Boost)</span>
          </div>
        </div>

        {/* Audio Fade In & Fade Out */}
        <div className="space-y-2 pt-2 border-t border-[#262c3e]">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Audio Fade In</span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {audioEffects.fadeInSeconds > 0
                ? `${audioEffects.fadeInSeconds.toFixed(1)}s`
                : 'Off'}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="5"
            step="0.5"
            value={audioEffects.fadeInSeconds}
            onChange={(e) =>
              onAudioEffectsChange({ fadeInSeconds: Number(e.target.value) })
            }
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />

          <div className="flex justify-between text-xs pt-1">
            <span className="text-slate-400">Audio Fade Out</span>
            <span className="font-mono text-emerald-400 text-[11px]">
              {audioEffects.fadeOutSeconds > 0
                ? `${audioEffects.fadeOutSeconds.toFixed(1)}s`
                : 'Off'}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="5"
            step="0.5"
            value={audioEffects.fadeOutSeconds}
            onChange={(e) =>
              onAudioEffectsChange({ fadeOutSeconds: Number(e.target.value) })
            }
            className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>

      {/* 2. Background Music (BGM) */}
      <div className="space-y-3 p-3 rounded-xl bg-[#1c202d] border border-[#262c3e]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-emerald-400" />
            <span>Background Music (BGM)</span>
          </span>
          {audioEffects.bgm && (
            <button
              type="button"
              onClick={() => onAudioEffectsChange({ bgm: null })}
              className="text-[10px] text-rose-400 hover:text-rose-300"
            >
              Remove
            </button>
          )}
        </div>

        {/* Ambient preset music generators */}
        <div className="space-y-1.5">
          <span className="text-[11px] text-slate-400 block">Royalty-Free Ambience</span>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => handlePresetMusic('lofi', 'Chill Lofi')}
              className={`py-1.5 px-2 text-[10px] font-semibold rounded-lg border transition ${
                audioEffects.bgm?.id === 'preset-lofi'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#252a3a] border-transparent text-slate-300 hover:bg-[#2d3448]'
              }`}
            >
              ☕ Lofi Chill
            </button>
            <button
              type="button"
              onClick={() => handlePresetMusic('ambient', 'Zen Ambient')}
              className={`py-1.5 px-2 text-[10px] font-semibold rounded-lg border transition ${
                audioEffects.bgm?.id === 'preset-ambient'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#252a3a] border-transparent text-slate-300 hover:bg-[#2d3448]'
              }`}
            >
              🌊 Zen Chords
            </button>
            <button
              type="button"
              onClick={() => handlePresetMusic('tech', 'Tech Synth')}
              className={`py-1.5 px-2 text-[10px] font-semibold rounded-lg border transition ${
                audioEffects.bgm?.id === 'preset-tech'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#252a3a] border-transparent text-slate-300 hover:bg-[#2d3448]'
              }`}
            >
              ⚡ Tech Pulse
            </button>
          </div>
        </div>

        {/* Custom Audio Upload */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => bgmInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#252a3a] hover:bg-[#2f354a] text-xs font-medium text-slate-200 transition"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>Upload Custom Audio (MP3/WAV)</span>
          </button>
          <input
            ref={bgmInputRef}
            type="file"
            accept="audio/*"
            onChange={handleCustomAudioUpload}
            className="hidden"
          />
        </div>

        {/* If BGM is active, show volume and settings */}
        {audioEffects.bgm && (
          <div className="space-y-2.5 pt-2 border-t border-[#262c3e]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-emerald-400 font-semibold truncate max-w-[170px]">
                ♫ {audioEffects.bgm.name}
              </span>
              <span className="font-mono text-slate-300 text-[11px]">
                {Math.round(audioEffects.bgm.volume * 100)}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audioEffects.bgm.volume}
              onChange={(e) =>
                onAudioEffectsChange({
                  bgm: { ...audioEffects.bgm!, volume: Number(e.target.value) },
                })
              }
              className="w-full accent-emerald-500 bg-[#252a3a] h-1.5 rounded-lg appearance-none cursor-pointer"
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-400">Audio Ducking</span>
              <button
                type="button"
                onClick={() =>
                  onAudioEffectsChange({
                    audioDucking: !audioEffects.audioDucking,
                  })
                }
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                  audioEffects.audioDucking
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#252a3a] border-transparent text-slate-400'
                }`}
              >
                {audioEffects.audioDucking ? 'Active' : 'Off'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
