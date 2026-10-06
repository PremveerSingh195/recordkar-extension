import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import {
  BackgroundConfig,
  CanvasConfig,
  TransformConfig,
  FilterConfig,
  TextOverlay,
  RedactionBox,
  StickerOverlay,
  WatermarkConfig,
  TransitionConfig,
  AudioEffectConfig,
  TrimConfig,
} from '../../types/editor';

interface VideoCanvasProps {
  videoUrl: string;
  background: BackgroundConfig;
  canvas: CanvasConfig;
  transform: TransformConfig;
  filters: FilterConfig;
  textOverlays: TextOverlay[];
  redactions: RedactionBox[];
  stickers: StickerOverlay[];
  watermark: WatermarkConfig;
  transitions: TransitionConfig;
  audioEffects: AudioEffectConfig;
  trim: TrimConfig;
  currentTime: number;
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
  transform,
  filters,
  textOverlays,
  redactions,
  stickers,
  watermark,
  transitions,
  audioEffects,
  trim,
  currentTime,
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
  const bgmAudioRef = useRef<HTMLAudioElement>(null);
  const [videoAspect, setVideoAspect] = useState<number>(16 / 9);

  // Sync playback speed and volume
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = canvas.playbackSpeed;
    }
  }, [canvas.playbackSpeed, videoRef]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = Math.min(1, Math.max(0, canvas.volume));
      videoRef.current.muted = canvas.isMuted || audioEffects.isMuted;
    }
  }, [canvas.volume, canvas.isMuted, audioEffects.isMuted, videoRef]);

  // Sync BGM with video playback
  useEffect(() => {
    const bgm = bgmAudioRef.current;
    if (!bgm || !audioEffects.bgm?.url) return;

    bgm.volume = Math.min(
      1,
      Math.max(
        0,
        audioEffects.bgm.volume * (audioEffects.audioDucking ? 0.4 : 1)
      )
    );
    bgm.loop = audioEffects.bgm.loop ?? true;

    if (isPlaying && bgm.paused) {
      bgm.play().catch(() => {});
    } else if (!isPlaying && !bgm.paused) {
      bgm.pause();
    }
  }, [isPlaying, audioEffects.bgm, audioEffects.audioDucking]);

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

  // CSS Filter string for real-time video color grading
  const cssFilter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) blur(${filters.blur}px) hue-rotate(${filters.hueRotate}deg) sepia(${filters.sepia}%) grayscale(${filters.grayscale}%) invert(${filters.invert}%)`;

  // Crop scale and offset to zoom cropped region into frame (matching export drawImage behavior)
  const cropW = Math.max(0.1, 1 - (transform.crop.left + transform.crop.right) / 100);
  const cropH = Math.max(0.1, 1 - (transform.crop.top + transform.crop.bottom) / 100);
  const cropScaleX = 1 / cropW;
  const cropScaleY = 1 / cropH;
  const cropOffsetX = ((transform.crop.right - transform.crop.left) / 2) * cropScaleX;
  const cropOffsetY = ((transform.crop.bottom - transform.crop.top) / 2) * cropScaleY;

  // CSS Transform string for video rotation, flips, scale & pan + crop zoom
  const cssTransform = `translate(${transform.panX + cropOffsetX}%, ${transform.panY + cropOffsetY}%) rotate(${transform.rotation}deg) scale(${transform.scale * cropScaleX}, ${transform.scale * cropScaleY}) scaleX(${transform.flipHorizontal ? -1 : 1}) scaleY(${transform.flipVertical ? -1 : 1})`;

  // Compute black fade overlay opacity
  let blackFadeOpacity = 0;
  if (transitions.fadeInBlack > 0 && currentTime < trim.start + transitions.fadeInBlack) {
    const elapsed = Math.max(0, currentTime - trim.start);
    blackFadeOpacity = Math.max(0, Math.min(1, 1 - elapsed / transitions.fadeInBlack));
  } else if (
    transitions.fadeOutBlack > 0 &&
    trim.end > trim.start &&
    currentTime > trim.end - transitions.fadeOutBlack
  ) {
    const remaining = Math.max(0, trim.end - currentTime);
    blackFadeOpacity = Math.max(0, Math.min(1, 1 - remaining / transitions.fadeOutBlack));
  }

  // Watermark alignment helper
  const getWatermarkPositionClasses = () => {
    switch (watermark.position) {
      case 'top-left':
        return 'top-4 left-4';
      case 'bottom-left':
        return 'bottom-4 left-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      case 'center':
        return 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2';
      case 'top-right':
      default:
        return 'top-4 right-4';
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 bg-[#0c0e14] flex items-center justify-center p-6 relative overflow-hidden select-none"
    >
      {/* Hidden BGM audio element for real-time audio playback */}
      {audioEffects.bgm?.url && (
        <audio
          ref={bgmAudioRef}
          src={audioEffects.bgm.url}
          preload="auto"
          className="hidden"
        />
      )}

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
            {/* The Actual Video Element with CSS filters & transforms */}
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
                filter: cssFilter,
                transform: cssTransform,
              }}
              className="w-full h-full object-contain block pointer-events-none transition-transform duration-75"
            />

            {/* Cinematic Vignette Overlay */}
            {transitions.vignette > 0 && (
              <div
                className="pointer-events-none absolute inset-0 z-10 transition-opacity"
                style={{
                  background: `radial-gradient(ellipse at center, transparent 35%, rgba(0, 0, 0, ${
                    transitions.vignette / 100
                  }) 100%)`,
                }}
              />
            )}

            {/* Black Fade In / Out Transition Overlay */}
            {blackFadeOpacity > 0 && (
              <div
                className="pointer-events-none absolute inset-0 bg-black z-20 transition-opacity duration-100"
                style={{ opacity: blackFadeOpacity }}
              />
            )}

            {/* Redaction / Privacy Blur Boxes */}
            {redactions.map((box) => {
              const isVisible =
                currentTime >= box.startTime && currentTime <= box.endTime;
              if (!isVisible) return null;

              return (
                <div
                  key={box.id}
                  style={{
                    left: `${box.x}%`,
                    top: `${box.y}%`,
                    width: `${box.width}%`,
                    height: `${box.height}%`,
                    backdropFilter:
                      box.type === 'blur' ? `blur(${box.blurAmount}px)` : 'none',
                    backgroundColor:
                      box.type === 'blackout'
                        ? '#000000'
                        : 'rgba(255, 255, 255, 0.08)',
                  }}
                  className="absolute z-15 pointer-events-none rounded-md border border-white/20"
                />
              );
            })}

            {/* Brand Logo Watermark */}
            {watermark.enabled && watermark.imageUrl && (
              <div
                className={`absolute z-15 pointer-events-none ${getWatermarkPositionClasses()}`}
                style={{
                  width: `${watermark.size}%`,
                  opacity: watermark.opacity,
                }}
              >
                <img
                  src={watermark.imageUrl}
                  alt="Watermark"
                  className="w-full h-auto object-contain drop-shadow-md"
                />
              </div>
            )}

            {/* Sticker / Emoji Overlays */}
            {stickers.map((s) => {
              const isVisible = currentTime >= s.startTime && currentTime <= s.endTime;
              if (!isVisible) return null;

              return (
                <div
                  key={s.id}
                  style={{
                    left: `${s.x}%`,
                    top: `${s.y}%`,
                    fontSize: `${s.size}px`,
                    transform: `translate(-50%, -50%) rotate(${s.rotation}deg)`,
                  }}
                  className="absolute z-15 pointer-events-none drop-shadow-lg leading-none select-none"
                >
                  {s.content}
                </div>
              );
            })}

            {/* Text & Subtitle Overlays */}
            {textOverlays.map((t) => {
              const isVisible = currentTime >= t.startTime && currentTime <= t.endTime;
              if (!isVisible) return null;

              return (
                <div
                  key={t.id}
                  style={{
                    left: `${t.x}%`,
                    top: `${t.y}%`,
                    transform: 'translate(-50%, -50%)',
                    fontFamily: t.fontFamily,
                    fontSize: `${t.fontSize}px`,
                    fontWeight: t.fontWeight,
                    fontStyle: t.fontStyle,
                    color: t.color,
                    backgroundColor: t.backgroundColor,
                    padding: `${t.paddingY}px ${t.paddingX}px`,
                    borderRadius: `${t.borderRadius}px`,
                    textShadow: t.shadow ? '0 2px 8px rgba(0, 0, 0, 0.8)' : 'none',
                    textAlign: t.align,
                  }}
                  className="absolute z-20 pointer-events-none max-w-[85%] whitespace-pre-wrap leading-tight select-none border border-white/10"
                >
                  {t.text}
                </div>
              );
            })}

            {/* Hover Play / Pause Overlay Icon */}
            <div
              className={`absolute inset-0 bg-black/30 z-30 flex items-center justify-center transition-opacity duration-200 ${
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
