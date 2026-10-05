import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, Sparkles, Crosshair } from 'lucide-react';
import { BackgroundConfig, CanvasConfig, ZoomConfig } from '../../types/editor';
import { calculateZoomAtTime } from '../../services/zoomEngine';

interface VideoCanvasProps {
  videoUrl: string;
  background: BackgroundConfig;
  canvas: CanvasConfig;
  zoom: ZoomConfig;
  currentTime: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  videoRef: React.RefObject<HTMLVideoElement>;
  onTimeUpdate: () => void;
  onLoadedMetadata: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  isZoomToolActive?: boolean;
  onAddZoomAtPoint?: (time: number, x: number, y: number) => void;
}

export const VideoCanvas: React.FC<VideoCanvasProps> = ({
  videoUrl,
  background,
  canvas,
  zoom,
  currentTime,
  isPlaying,
  onTogglePlay,
  videoRef,
  onTimeUpdate,
  onLoadedMetadata,
  onPlay,
  onPause,
  onEnded,
  isZoomToolActive = false,
  onAddZoomAtPoint,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoCardRef = useRef<HTMLDivElement>(null);
  const [videoAspect, setVideoAspect] = useState<number>(16 / 9);
  const [clickRipple, setClickRipple] = useState<{ x: number; y: number } | null>(null);
  const [currentZoom, setCurrentZoom] = useState(() =>
    calculateZoomAtTime(currentTime, zoom.clicks, zoom)
  );

  // Update zoom transform when paused and seeking/scrubbing
  useEffect(() => {
    if (!isPlaying) {
      const z = calculateZoomAtTime(currentTime, zoom.clicks, zoom);
      setCurrentZoom(z);
    }
  }, [isPlaying, currentTime, zoom]);

  // 60fps continuous RAF loop when video is playing
  useEffect(() => {
    if (!isPlaying) return;
    let animId: number;

    const tick = () => {
      if (videoRef.current && zoom.enabled) {
        const time = videoRef.current.currentTime;
        const z = calculateZoomAtTime(time, zoom.clicks, zoom);
        setCurrentZoom(z);
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isPlaying, zoom, videoRef]);

  // Sync playback speed and mute
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = canvas.playbackSpeed;
      videoRef.current.muted = canvas.isMuted;
      videoRef.current.volume = canvas.volume;
      if (videoRef.current.videoWidth && videoRef.current.videoHeight) {
        setVideoAspect(videoRef.current.videoWidth / videoRef.current.videoHeight);
      }
    }
  }, [canvas, videoRef, videoUrl]);

  const handleMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    if (v.videoWidth && v.videoHeight) {
      setVideoAspect(v.videoWidth / v.videoHeight);
    }
    onLoadedMetadata();
  };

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

  const getCanvasAspect = () => {
    switch (canvas.aspectRatio) {
      case '16:9':
        return 16 / 9;
      case '9:16':
        return 9 / 16;
      case '1:1':
        return 1;
      case '4:3':
        return 4 / 3;
      case 'fill':
      default:
        return videoAspect;
    }
  };

  const canvasAspect = getCanvasAspect();
  const isWidthConstrained = videoAspect >= canvasAspect;

  // Smooth view area scaling:
  // When padding is 0px -> scale = 1.0 (video fills 100% of the canvas frame)
  // When padding increases -> scale smoothly decreases down to 0.50 (showing background around it)
  const viewScale = Math.max(0.5, 1 - (background.padding / 60) * 0.45);

  // Exact cinematic centering & panning calculations matching videoRenderer export
  const scale = currentZoom.scale;
  const maxShiftX = ((scale - 1) / 2) * 100;
  const rawShiftX = (0.5 - currentZoom.originX) * scale * 100;
  const clampedShiftX = Math.max(-maxShiftX, Math.min(maxShiftX, rawShiftX));

  const maxShiftY = ((scale - 1) / 2) * 100;
  const rawShiftY = (0.5 - currentZoom.originY) * scale * 100;
  const clampedShiftY = Math.max(-maxShiftY, Math.min(maxShiftY, rawShiftY));

  // Handle click on the video card: if Zoom tool is active, place a zoom point at click position!
  const handleVideoCardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();

    if (isZoomToolActive && onAddZoomAtPoint) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      const normX = Math.max(0.05, Math.min(0.95, clickX / rect.width));
      const normY = Math.max(0.05, Math.min(0.95, clickY / rect.height));

      // Show focus ripple animation
      setClickRipple({ x: normX, y: normY });
      setTimeout(() => setClickRipple(null), 900);

      onAddZoomAtPoint(currentTime, normX, normY);
      return;
    }

    onTogglePlay();
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 bg-[#0c0e14] flex items-center justify-center p-6 relative overflow-hidden select-none"
    >
      {/* Zoom Mode Guidance Banner */}
      {isZoomToolActive && (
        <div className="absolute top-4 z-30 px-3.5 py-1.5 rounded-full bg-[#181c28]/90 border border-emerald-500/40 text-emerald-300 text-xs font-medium flex items-center gap-2 shadow-lg backdrop-blur-md animate-in fade-in duration-200">
          <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
          <span>Click anywhere on the video to set zoom focal point at {currentTime.toFixed(1)}s</span>
        </div>
      )}

      {/* Background Frame Container (mimicking Loom / Zumie canvas) */}
      <div
        style={getBackgroundStyle()}
        className={`relative ${getAspectClass()} max-w-[95%] max-h-[90%] rounded-2xl shadow-2xl flex items-center justify-center overflow-hidden transition-all duration-200 border border-white/10`}
      >
        {/* Clickable stage area */}
        <div
          onClick={!isZoomToolActive ? onTogglePlay : undefined}
          className="w-full h-full flex items-center justify-center group relative overflow-hidden p-0"
        >
          {/* Inner Video Card that scales smoothly without cropping */}
          <div
            ref={videoCardRef}
            onClick={handleVideoCardClick}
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
              cursor: isZoomToolActive ? 'crosshair' : 'pointer',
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
              style={{
                transform: `translate(${clampedShiftX}%, ${clampedShiftY}%) scale(${scale})`,
                transformOrigin: '50% 50%',
                transition: isPlaying
                  ? 'none'
                  : 'transform 0.25s cubic-bezier(0.25, 1, 0.5, 1)',
              }}
              className="w-full h-full object-contain block pointer-events-none will-change-transform"
            />

            {/* Click Ripple Indicator when adding zoom */}
            {clickRipple && (
              <div
                style={{
                  left: `${clickRipple.x * 100}%`,
                  top: `${clickRipple.y * 100}%`,
                }}
                className="absolute pointer-events-none z-30 transform -translate-x-1/2 -translate-y-1/2"
              >
                <div className="w-12 h-12 rounded-full border-2 border-emerald-400 bg-emerald-500/30 animate-ping" />
                <div className="w-3 h-3 rounded-full bg-emerald-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-lg shadow-emerald-400" />
              </div>
            )}

            {/* Live Zoom Level Indicator Badge */}
            {currentZoom.isZoomed && (
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-md border border-emerald-500/50 text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1.5 shadow-lg pointer-events-none animate-in fade-in duration-200">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>{currentZoom.scale.toFixed(1)}x ZOOM</span>
              </div>
            )}

            {/* Hover Play / Pause Overlay Icon (only when not in crosshair zoom mode) */}
            {!isZoomToolActive && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePlay();
                }}
                className={`absolute inset-0 bg-black/30 flex items-center justify-center transition-opacity duration-200 cursor-pointer ${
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
