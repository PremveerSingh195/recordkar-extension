import type { ClickEvent } from './recording';
export type { ClickEvent };

export type EditorTool = 'background' | 'trim' | 'canvas' | 'audio' | 'zoom' | 'effects' | 'export';

export interface BackgroundConfig {
  type: 'gradient' | 'color' | 'image';
  value: string; // CSS gradient string, hex color, or image data URL
  padding: number; // Inset padding in px (e.g. 0-60)
  borderRadius: number; // Border radius in px (e.g. 0-32)
  shadow: 'none' | 'soft' | 'heavy' | 'glow';
}

export interface TrimConfig {
  start: number; // In seconds
  end: number; // In seconds
}

export interface CanvasConfig {
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:3' | 'fill';
  playbackSpeed: number; // 0.5, 1, 1.25, 1.5, 2
  volume: number; // 0 to 1
  isMuted: boolean;
}

export interface ZoomConfig {
  enabled: boolean;
  intensity: number; // 1.2 to 2.5 (e.g. 1.6)
  duration: number; // hold duration in seconds, e.g. 0.8
  clicks: ClickEvent[];
}

export interface EditorProject {
  title: string;
  durationSeconds: number;
  background: BackgroundConfig;
  trim: TrimConfig;
  canvas: CanvasConfig;
  zoom: ZoomConfig;
}

export interface GradientPreset {
  id: string;
  name: string;
  gradient: string;
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'sunset-blaze',
    name: 'Sunset Blaze',
    gradient: 'linear-gradient(135deg, #f97316 0%, #ec4899 50%, #8b5cf6 100%)',
  },
  {
    id: 'emerald-aurora',
    name: 'Emerald Aurora',
    gradient: 'linear-gradient(135deg, #10b981 0%, #06b6d4 50%, #3b82f6 100%)',
  },
  {
    id: 'cosmic-purple',
    name: 'Cosmic Purple',
    gradient: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)',
  },
  {
    id: 'peach-glow',
    name: 'Peach Glow',
    gradient: 'linear-gradient(135deg, #fb7185 0%, #f43f5e 50%, #fda4af 100%)',
  },
  {
    id: 'tropical-neon',
    name: 'Tropical Neon',
    gradient: 'linear-gradient(135deg, #059669 0%, #10b981 40%, #eab308 100%)',
  },
  {
    id: 'warm-fire',
    name: 'Warm Fire',
    gradient: 'linear-gradient(135deg, #ef4444 0%, #f97316 50%, #eab308 100%)',
  },
  {
    id: 'pastel-dream',
    name: 'Pastel Dream',
    gradient: 'linear-gradient(135deg, #c084fc 0%, #f472b6 50%, #fde047 100%)',
  },
  {
    id: 'deep-space',
    name: 'Deep Space',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%)',
  },
  {
    id: 'ocean-wave',
    name: 'Ocean Wave',
    gradient: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 50%, #38bdf8 100%)',
  },
  {
    id: 'berry-punch',
    name: 'Berry Punch',
    gradient: 'linear-gradient(135deg, #e11d48 0%, #be123c 50%, #fda4af 100%)',
  },
  {
    id: 'cyber-dark',
    name: 'Cyber Dark',
    gradient: 'linear-gradient(135deg, #18181b 0%, #27272a 50%, #3f3f46 100%)',
  },
  {
    id: 'electric-blue',
    name: 'Electric Blue',
    gradient: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 50%, #7c3aed 100%)',
  },
];
