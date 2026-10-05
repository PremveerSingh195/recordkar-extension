export type RecordingMode = 'screen' | 'screen-camera' | 'camera';

export type AudioMode = 'none' | 'microphone' | 'system-microphone' | 'system';

export type RecordingStatus = 'idle' | 'preparing' | 'countdown' | 'recording' | 'stopped' | 'error';

export type ExportFormat = 'mp4' | 'webm' | 'mkv' | 'mov' | 'avi';

export type ZoomRecordingStyle = 'normal' | 'zoom';

export interface ClickEvent {
  time: number; // in seconds relative to recording start
  x: number;    // normalized 0..1 relative to screen width
  y: number;    // normalized 0..1 relative to screen height
}

export interface SaveOptions {
  filename: string;
  format: ExportFormat;
  folder: string;
  promptFolder: boolean;
  directoryHandle?: FileSystemDirectoryHandle | null;
}

export interface RecordingPreferences {
  recordingMode: RecordingMode;
  audioMode: AudioMode;
  zoomStyle?: ZoomRecordingStyle;
  dontAskZoomAgain?: boolean;
  preferredFormat?: ExportFormat;
  defaultFolder?: string;
  alwaysPromptFolder?: boolean;
}

export interface RecordingResult {
  blob: Blob;
  url: string;
  durationSeconds: number;
  mimeType: string;
  timestamp: Date;
}

export interface CameraOverlayConfig {
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  sizeRatio: number; // e.g. 0.22 = 22% of screen width
  shape: 'circle' | 'rounded-rect';
  enabled?: boolean;
}

export interface RecorderError {
  title: string;
  message: string;
  details?: string;
}
