import React, { useRef, useEffect, useState } from 'react';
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
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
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
  onPlay,
  onPause,
  onEnded,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoCardRef = useRef<HTMLDivElement>(null);
  const [videoAspect, setVideoAspect] = useState<number>(16 / 9);

  // Sync playback speed and mute
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = canvas.playbackSpeed;
    }
  }, [canvas.playbackSpeed, videoRef]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = canvas.volume;
      videoRef.current.muted = canvas.isMuted;
    }
  }, [canvas.volume, canvas.isMuted, videoRef]);

  // Read natural aspect ratio from video metadata
  const handleMetadata = () => {
    if (videoRef.current) {
      const vw = videoRef.current.videoWidth;
      const vh = videoRef.current.videoHeight;
      if (vw > 0 && vh > 0) {
        setVideoAspect(vw / vh);
      }
    }
    onLoadedMetadata();
  };

  const getAspectClass = () => {
    switch (canvas.aspectRatio) {
      case '9:16':
        return 'aspect-[9/16]';
      case '1:1':
        return 'aspect-square';
      case '4:3':
        return 'aspect-[4/3]';
      case 'fill':
        return 'w-full h-full';
      case '16:9':
      default:
        return 'aspect-video';
    }
  };

  const getBackgroundStyle = () => {
    if (background.type === 'color') {
      return { backgroundColor: background.value };
    }
    if (background.type === 'image') {
      return {
        backgroundImage: `url(${background.value})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }
    return { backgroundImage: background.value };
  };

  const getShadowStyle = () => {
    switch (background.shadow) {
      case 'soft':
        return '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)';
      case 'heavy':
        return '0 25px 50px -12px rgba(0, 0, 0, 0.6), 0 12px 24px -8px rgba(0, 0, 0, 0.4)';
      case 'glow':
        return '0 0 40px rgba(16, 185, 129, 0.35), 0 20px 25px -5px rgba(0, 0, 0, 0.4)';
      case 'none':
      default:
        return 'none';
    }
  };

  const getCanvasNumericAspect = () => {
    switch (canvas.aspectRatio) {
      case '9:16':
        return 9 / 16;
      case '1:1':
        return 1;
      case '4:3':
        return 4 / 3;
      case '16:9':
      default:
        return 16 / 9;
    }
  };

  const canvasAspect = getCanvasNumericAspect();
  const isWidthConstrained = videoAspect >= canvasAspect;
  const paddingPx = background.padding ?? 32;
  const maxRefDimension = 720;
  const viewScale = Math.max(0.1, 1 - (paddingPx * 2) / maxRefDimension);

  return (
    <div
      ref={containerRef}
      className="flex-1 bg-[#0c0e14] flex items-center justify-center p-6 relative overflow-hidden select-none"
    >
      {/* Background Frame Container */}
      <div
        style={getBackgroundStyle()}
        className={`relative ${getAspectClass()} max-w-[95%] max-h-[90%] rounded-2xl shadow-2xl flex items-center justify-center overflow-hidden transition-all duration-200 border border-white/10`}
      >
        {/* Clickable stage area */}
        <div
          onClick={onTogglePlay}
          className="w-full h-full flex items-center justify-center group relative overflow-hidden p-0 cursor-pointer"
        >
          {/* Inner Video Card that scales smoothly without cropping */}
          <div
            ref={videoCardRef}
            style={{
              width: isWidthConstrained ? '100%' : 'auto',
              height: !isWidthConstrained ? '100%' : 'auto',
              maxWidth: '100%',
              maxHeight: '100%',
              aspectRatio: `${videoAspect}`,
              transform: `scale(${viewScale})`,
              transformOrigin: 'center center',
              borderRadius: `${background.borderRadius}px`,
              boxShadow: getShadowStyle(),
            }}
            className="relative overflow-hidden bg-black flex items-center justify-center transition-transform duration-150 ease-out shrink-0"
          >
            <video
              ref={videoRef}
              src={videoUrl}
              playsInline
              preload="auto"
              onPlay={onPlay}
              onPause={onPause}
              onEnded={onEnded}
              onTimeUpdate={onTimeUpdate}
              onLoadedMetadata={handleMetadata}
              onLoadedData={handleMetadata}
              className="w-full h-full object-contain block pointer-events-none"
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
