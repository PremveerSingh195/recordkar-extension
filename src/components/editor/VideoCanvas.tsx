import React, { useRef, useEffect } from 'react';
import { Play, Pause } from 'lucide-react';
import { BackgroundConfig, CanvasConfig } from '../../types/editor';

interface VideoCanvasProps {
  videoUrl: string;
  background: BackgroundConfig;
  canvas: CanvasConfig;
  isPlaying: boolean;
  onTogglePlay: () => void;
  videoRef: React.RefObject<HTMLVideoElement>;
  onTimeUpdate: () => void;
  onLoadedMetadata: () => void;
}

export const VideoCanvas: React.FC<VideoCanvasProps> = ({
  videoUrl,
  background,
  canvas,
  isPlaying,
  onTogglePlay,
  videoRef,
  onTimeUpdate,
  onLoadedMetadata,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync playback speed and mute
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = canvas.playbackSpeed;
      videoRef.current.muted = canvas.isMuted;
      videoRef.current.volume = canvas.volume;
    }
  }, [canvas, videoRef]);

  // Compute Shadow CSS
  const getShadowStyle = () => {
    switch (background.shadow) {
      case 'soft':
        return '0 20px 45px rgba(0, 0, 0, 0.45)';
      case 'heavy':
        return '0 30px 70px rgba(0, 0, 0, 0.8)';
      case 'glow':
        return '0 0 50px rgba(244, 63, 94, 0.45)';
      default:
        return 'none';
    }
  };

  // Compute Background style
  const getBackgroundStyle = (): React.CSSProperties => {
    if (background.type === 'image' && background.value) {
      return {
        backgroundImage: `url(${background.value})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }
    if (background.type === 'color') {
      return { backgroundColor: background.value };
    }
    return { background: background.value };
  };

  // Aspect ratio classes for outer frame
  const getAspectClass = () => {
    switch (canvas.aspectRatio) {
      case '16:9':
        return 'aspect-video';
      case '9:16':
        return 'aspect-[9/16] max-h-[85%]';
      case '1:1':
        return 'aspect-square max-h-[85%]';
      case '4:3':
        return 'aspect-[4/3] max-h-[85%]';
      case 'fill':
      default:
        return 'w-full h-full';
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 bg-[#0c0e14] flex items-center justify-center p-6 relative overflow-hidden select-none"
    >
      {/* Background Frame Container (mimicking Loom / Zumie canvas) */}
      <div
        style={getBackgroundStyle()}
        className={`relative ${getAspectClass()} max-w-[95%] max-h-[90%] rounded-2xl shadow-2xl flex items-center justify-center overflow-hidden transition-all duration-300 border border-white/10`}
      >
        {/* Inner Video Card with padding, corner radius, and drop shadow */}
        <div
          onClick={onTogglePlay}
          style={{
            padding: `${background.padding}px`,
          }}
          className="w-full h-full flex items-center justify-center cursor-pointer group relative"
        >
          <div
            style={{
              borderRadius: `${background.borderRadius}px`,
              boxShadow: getShadowStyle(),
            }}
            className="relative overflow-hidden bg-black max-w-full max-h-full flex items-center justify-center transition-all duration-200"
          >
            <video
              ref={videoRef}
              src={videoUrl}
              playsInline
              onTimeUpdate={onTimeUpdate}
              onLoadedMetadata={onLoadedMetadata}
              className="w-full h-full object-contain pointer-events-none"
            />

            {/* Hover Play / Pause Overlay Icon */}
            <div
              className={`absolute inset-0 bg-black/30 flex items-center justify-center transition-opacity duration-200 ${
                isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
              }`}
            >
              <div className="w-14 h-14 rounded-full bg-emerald-500/90 text-white flex items-center justify-center shadow-xl transform group-hover:scale-110 transition-transform">
                {isPlaying ? (
                  <Pause className="w-6 h-6 fill-white" />
                ) : (
                  <Play className="w-6 h-6 fill-white ml-1" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
