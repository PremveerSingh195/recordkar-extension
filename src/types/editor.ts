export type EditorTool =
  | 'background'
  | 'canvas'
  | 'trim'
  | 'transform'
  | 'filters'
  | 'text'
  | 'stickers'
  | 'audio'
  | 'effects'
  | 'export';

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
  playbackSpeed: number; // 0.25 to 4
  volume: number; // 0 to 1
  isMuted: boolean;
}

export interface TransformConfig {
  rotation: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  flipVertical: boolean;
  scale: number; // 1.0 to 2.0 (100% to 200%)
  panX: number; // -50 to 50 (%)
  panY: number; // -50 to 50 (%)
  crop: {
    top: number; // 0 to 40 (%)
    bottom: number; // 0 to 40 (%)
    left: number; // 0 to 40 (%)
    right: number; // 0 to 40 (%)
  };
}

export interface FilterConfig {
  brightness: number; // 50 to 150 (%)
  contrast: number; // 50 to 150 (%)
  saturate: number; // 0 to 200 (%)
  blur: number; // 0 to 20 (px)
  hueRotate: number; // 0 to 360 (deg)
  sepia: number; // 0 to 100 (%)
  grayscale: number; // 0 to 100 (%)
  invert: number; // 0 to 100 (%)
}

export interface FilterPreset {
  id: string;
  name: string;
  filters: Partial<FilterConfig>;
}

export interface TextOverlay {
  id: string;
  text: string;
  fontSize: number; // 12 to 72
  fontFamily: string;
  fontWeight: 'normal' | 'bold' | 'black';
  fontStyle: 'normal' | 'italic';
  color: string;
  backgroundColor: string;
  paddingX: number;
  paddingY: number;
  borderRadius: number;
  shadow: boolean;
  x: number; // 0 to 100 (%)
  y: number; // 0 to 100 (%)
  align: 'left' | 'center' | 'right';
  startTime: number;
  endTime: number;
}

export interface RedactionBox {
  id: string;
  type: 'blur' | 'blackout';
  x: number; // 0 to 100 (%)
  y: number; // 0 to 100 (%)
  width: number; // 5 to 100 (%)
  height: number; // 5 to 100 (%)
  blurAmount: number; // px e.g. 15
  startTime: number;
  endTime: number;
}

export interface StickerOverlay {
  id: string;
  content: string; // Emoji
  size: number; // px, 24 to 120
  x: number; // 0 to 100 (%)
  y: number; // 0 to 100 (%)
  rotation: number; // deg
  startTime: number;
  endTime: number;
}

export interface WatermarkConfig {
  enabled: boolean;
  imageUrl: string;
  opacity: number; // 0 to 1
  size: number; // 5 to 40 (%)
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  margin: number; // px
}

export interface BgmTrack {
  id: string;
  name: string;
  url: string;
  volume: number; // 0 to 1
  loop: boolean;
}

export interface AudioEffectConfig {
  volumeBoost: number; // 0 to 2 (1 = 100%, 2 = 200%)
  isMuted: boolean;
  fadeInSeconds: number; // 0 to 5
  fadeOutSeconds: number; // 0 to 5
  bgm?: BgmTrack | null;
  audioDucking: boolean;
}

export interface TransitionConfig {
  fadeInBlack: number; // 0 to 3 seconds
  fadeOutBlack: number; // 0 to 3 seconds
  vignette: number; // 0 to 100 (%)
}

export interface EditorProject {
  title: string;
  durationSeconds: number;
  background: BackgroundConfig;
  trim: TrimConfig;
  canvas: CanvasConfig;
  transform: TransformConfig;
  filters: FilterConfig;
  textOverlays: TextOverlay[];
  redactions: RedactionBox[];
  stickers: StickerOverlay[];
  watermark: WatermarkConfig;
  audioEffects: AudioEffectConfig;
  transitions: TransitionConfig;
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

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'normal',
    name: 'Original',
    filters: {
      brightness: 100,
      contrast: 100,
      saturate: 100,
      blur: 0,
      hueRotate: 0,
      sepia: 0,
      grayscale: 0,
      invert: 0,
    },
  },
  {
    id: 'cinematic',
    name: 'Cinematic Teal',
    filters: {
      brightness: 98,
      contrast: 125,
      saturate: 115,
      hueRotate: 350,
      sepia: 10,
    },
  },
  {
    id: 'vivid',
    name: 'Vivid Pop',
    filters: {
      brightness: 106,
      contrast: 122,
      saturate: 145,
    },
  },
  {
    id: 'vintage',
    name: 'Vintage 70s',
    filters: {
      sepia: 45,
      contrast: 95,
      brightness: 105,
      saturate: 85,
    },
  },
  {
    id: 'noir',
    name: 'Crisp Noir B&W',
    filters: {
      grayscale: 100,
      contrast: 155,
      brightness: 95,
    },
  },
  {
    id: 'warm',
    name: 'Golden Glow',
    filters: {
      sepia: 25,
      brightness: 108,
      saturate: 125,
      hueRotate: 12,
    },
  },
  {
    id: 'cool',
    name: 'Cool Twilight',
    filters: {
      hueRotate: 190,
      contrast: 110,
      saturate: 115,
    },
  },
  {
    id: 'cyberpunk',
    name: 'Cyber Neon',
    filters: {
      hueRotate: 280,
      contrast: 135,
      saturate: 165,
    },
  },
  {
    id: 'soft',
    name: 'Pastel Soft',
    filters: {
      brightness: 112,
      contrast: 88,
      saturate: 92,
      blur: 0.5,
    },
  },
  {
    id: 'dramatic',
    name: 'Dramatic Moody',
    filters: {
      brightness: 85,
      contrast: 145,
      saturate: 120,
    },
  },
];

export const DEFAULT_TRANSFORM: TransformConfig = {
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  scale: 1,
  panX: 0,
  panY: 0,
  crop: { top: 0, bottom: 0, left: 0, right: 0 },
};

export const DEFAULT_FILTERS: FilterConfig = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  blur: 0,
  hueRotate: 0,
  sepia: 0,
  grayscale: 0,
  invert: 0,
};

export const DEFAULT_TRANSITIONS: TransitionConfig = {
  fadeInBlack: 0,
  fadeOutBlack: 0,
  vignette: 0,
};

export const DEFAULT_AUDIO_EFFECTS: AudioEffectConfig = {
  volumeBoost: 1,
  isMuted: false,
  fadeInSeconds: 0,
  fadeOutSeconds: 0,
  bgm: null,
  audioDucking: false,
};

export const DEFAULT_WATERMARK: WatermarkConfig = {
  enabled: false,
  imageUrl: '',
  opacity: 0.8,
  size: 15,
  position: 'bottom-right',
  margin: 16,
};
