/**
 * Client-side video compositor that renders the video over custom backgrounds,
 * applying padding, rounded corners, drop shadows, timeline trims, geometric transforms,
 * color grading filters, text & subtitle overlays, privacy redaction blur boxes,
 * stickers, brand watermarks, transitions, and multi-track Web Audio mixing (volume boost & BGM).
 */

import {
  BackgroundConfig,
  TrimConfig,
  CanvasConfig,
  TransformConfig,
  FilterConfig,
  TextOverlay,
  RedactionBox,
  StickerOverlay,
  WatermarkConfig,
  TransitionConfig,
  AudioEffectConfig,
} from '../types/editor';

export type ExportFormat = 'mp4' | 'webm' | 'webm-vp8';
export type ExportResolution = '4k' | '1080p' | '720p' | 'original';
export type ExportQuality = 'high' | 'standard' | 'low';
export type ExportFps = 30 | 60;

export interface RenderOptions {
  sourceUrl: string;
  background: BackgroundConfig;
  trim: TrimConfig;
  canvasConfig?: Partial<CanvasConfig>;
  transform?: TransformConfig;
  filters?: FilterConfig;
  textOverlays?: TextOverlay[];
  redactions?: RedactionBox[];
  stickers?: StickerOverlay[];
  watermark?: WatermarkConfig;
  transitions?: TransitionConfig;
  audioEffects?: AudioEffectConfig;
  format?: ExportFormat;
  resolution?: ExportResolution;
  fps?: ExportFps;
  quality?: ExportQuality;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

export async function renderVideoWithBackground(
  options: RenderOptions
): Promise<Blob> {
  const {
    sourceUrl,
    background,
    trim,
    canvasConfig,
    transform,
    filters,
    textOverlays = [],
    redactions = [],
    stickers = [],
    watermark,
    transitions,
    audioEffects,
    format = 'mp4',
    resolution = '1080p',
    fps = 60,
    quality = 'standard',
    onProgress,
    signal,
  } = options;

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      return reject(new DOMException('Rendering cancelled', 'AbortError'));
    }

    const video = document.createElement('video');
    video.src = sourceUrl;
    video.crossOrigin = 'anonymous';
    video.muted = false;

    if (canvasConfig?.playbackSpeed) {
      video.playbackRate = canvasConfig.playbackSpeed;
    }

    video.onloadedmetadata = async () => {
      try {
        const sourceWidth = video.videoWidth || 1920;
        const sourceHeight = video.videoHeight || 1080;
        const sourceAspect = sourceWidth / sourceHeight;

        // Determine canvas aspect ratio
        const aspectSetting = canvasConfig?.aspectRatio || '16:9';
        let targetAspect = 16 / 9;
        if (aspectSetting === '9:16') {
          targetAspect = 9 / 16;
        } else if (aspectSetting === '1:1') {
          targetAspect = 1;
        } else if (aspectSetting === '4:3') {
          targetAspect = 4 / 3;
        } else if (aspectSetting === 'fill') {
          targetAspect = sourceAspect;
        }

        // Determine canvas dimensions based on resolution
        let baseHeight = 1080;
        if (resolution === '4k') {
          baseHeight = 2160;
        } else if (resolution === '720p') {
          baseHeight = 720;
        } else if (resolution === 'original') {
          baseHeight = sourceHeight;
        }

        let canvasWidth = Math.round(baseHeight * targetAspect);
        let canvasHeight = baseHeight;

        // Ensure even dimensions for video encoders
        if (canvasWidth % 2 !== 0) canvasWidth += 1;
        if (canvasHeight % 2 !== 0) canvasHeight += 1;

        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          throw new Error('Canvas 2D context is not supported.');
        }

        // Set video position to trim start
        video.currentTime = Math.max(0, trim.start);
        const duration = Math.max(0.1, trim.end - trim.start);

        // Preload background image if any
        let bgImage: HTMLImageElement | null = null;
        if (background.type === 'image' && background.value) {
          bgImage = new Image();
          bgImage.src = background.value;
          await new Promise((r) => {
            if (bgImage) {
              bgImage.onload = r;
              bgImage.onerror = r;
            } else {
              r(null);
            }
          });
        }

        // Preload watermark image if any
        let watermarkImg: HTMLImageElement | null = null;
        if (watermark?.enabled && watermark.imageUrl) {
          watermarkImg = new Image();
          watermarkImg.src = watermark.imageUrl;
          await new Promise((r) => {
            if (watermarkImg) {
              watermarkImg.onload = r;
              watermarkImg.onerror = r;
            } else {
              r(null);
            }
          });
        }

        // Preload BGM audio element if any
        let bgmAudio: HTMLAudioElement | null = null;
        if (audioEffects?.bgm?.url) {
          bgmAudio = new Audio(audioEffects.bgm.url);
          bgmAudio.crossOrigin = 'anonymous';
          bgmAudio.loop = audioEffects.bgm.loop ?? true;
        }

        // Canvas video stream with selected FPS
        const targetFps = fps || 60;
        const canvasStream = canvas.captureStream(targetFps);

        // Multi-track Web Audio handling
        let combinedStream = canvasStream;
        let audioCtx: AudioContext | null = null;
        let mainGainNode: GainNode | null = null;

        try {
          audioCtx = new AudioContext();
          const destNode = audioCtx.createMediaStreamDestination();

          // 1. Original Video Audio Track with Volume Boost
          const videoSource = audioCtx.createMediaElementSource(video);
          mainGainNode = audioCtx.createGain();

          const volBoost = audioEffects?.isMuted || canvasConfig?.isMuted
            ? 0
            : (audioEffects?.volumeBoost ?? 1);
          mainGainNode.gain.setValueAtTime(volBoost, audioCtx.currentTime);

          videoSource.connect(mainGainNode);
          mainGainNode.connect(destNode);

          // 2. Background Music (BGM) Track
          if (bgmAudio) {
            try {
              const bgmSource = audioCtx.createMediaElementSource(bgmAudio);
              const bgmGainNode = audioCtx.createGain();
              const duckMult = audioEffects?.audioDucking ? 0.4 : 1.0;
              const bgmVol = (audioEffects?.bgm?.volume ?? 0.3) * duckMult;
              bgmGainNode.gain.setValueAtTime(bgmVol, audioCtx.currentTime);
              bgmSource.connect(bgmGainNode);
              bgmGainNode.connect(destNode);
            } catch (bgmErr) {
              console.debug('BGM connect err:', bgmErr);
            }
          }

          const audioTracks = destNode.stream.getAudioTracks();
          if (audioTracks.length > 0) {
            combinedStream = new MediaStream([
              ...canvasStream.getVideoTracks(),
              ...audioTracks,
            ]);
          }
        } catch (e) {
          console.debug('Audio capture for render:', e);
        }

        // Determine MIME type
        let mimeType = 'video/mp4;codecs=avc1';
        if (format === 'webm-vp8') {
          mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
            ? 'video/webm;codecs=vp8,opus'
            : 'video/webm';
        } else if (format === 'webm') {
          mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
            ? 'video/webm;codecs=vp9,opus'
            : 'video/webm';
        } else {
          // MP4
          const mp4Candidates = [
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
            'video/mp4;codecs=avc1',
            'video/mp4',
          ];
          const found = mp4Candidates.find((c) => MediaRecorder.isTypeSupported(c));
          if (found) {
            mimeType = found;
          } else {
            mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
              ? 'video/webm;codecs=vp9,opus'
              : 'video/webm';
          }
        }

        // Calculate bitrate based on resolution and quality
        let baseBitrate = 9_000_000;
        if (canvasHeight >= 2160) {
          baseBitrate = 22_000_000;
        } else if (canvasHeight <= 720) {
          baseBitrate = 4_500_000;
        }
        const qualityMult = quality === 'high' ? 1.5 : quality === 'low' ? 0.55 : 1.0;
        const targetBitrate = Math.round(baseBitrate * qualityMult);

        const recorder = new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond: targetBitrate,
        });

        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            chunks.push(e.data);
          }
        };

        recorder.onstop = () => {
          if (audioCtx) {
            audioCtx.close().catch(() => {});
          }
          if (bgmAudio) {
            bgmAudio.pause();
          }
          const resultBlob = new Blob(chunks, { type: mimeType });
          resolve(resultBlob);
        };

        recorder.onerror = (err) => {
          reject(err);
        };

        let isRendering = true;

        if (signal) {
          signal.addEventListener('abort', () => {
            isRendering = false;
            video.pause();
            if (bgmAudio) bgmAudio.pause();
            try {
              recorder.stop();
            } catch {}
            reject(new DOMException('Rendering cancelled', 'AbortError'));
          });
        }

        // Scale factors for resolution adaptation
        const scaleFactor = canvasHeight / 1080;

        const drawFrame = () => {
          if (!isRendering) return;

          const currentVideoTime = video.currentTime;
          const currentElapsed = currentVideoTime - trim.start;

          // Handle Audio Fades dynamically
          if (mainGainNode && audioCtx && audioEffects) {
            const baseVol = audioEffects.isMuted ? 0 : audioEffects.volumeBoost;
            let currentVol = baseVol;

            if (audioEffects.fadeInSeconds > 0 && currentElapsed < audioEffects.fadeInSeconds) {
              currentVol = baseVol * (currentElapsed / audioEffects.fadeInSeconds);
            } else if (
              audioEffects.fadeOutSeconds > 0 &&
              trim.end - currentVideoTime < audioEffects.fadeOutSeconds
            ) {
              const rem = Math.max(0, trim.end - currentVideoTime);
              currentVol = baseVol * (rem / audioEffects.fadeOutSeconds);
            }
            mainGainNode.gain.setValueAtTime(currentVol, audioCtx.currentTime);
          }

          // 1. Draw Background
          ctx.save();
          if (bgImage) {
            ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);
          } else if (background.type === 'color') {
            ctx.fillStyle = background.value;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } else {
            // Gradient background
            const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            const colorStopRegex = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)|[a-z]+)\s+([\d.]+)%/g;
            let match: RegExpExecArray | null;
            let stopCount = 0;
            while ((match = colorStopRegex.exec(background.value)) !== null) {
              grad.addColorStop(parseFloat(match[2]) / 100, match[1]);
              stopCount++;
            }
            if (stopCount === 0) {
              const colorRegex = /#[0-9a-fA-F]{3,8}/g;
              let cMatch: RegExpExecArray | null;
              const colors: string[] = [];
              while ((cMatch = colorRegex.exec(background.value)) !== null) {
                colors.push(cMatch[0]);
              }
              if (colors.length >= 2) {
                colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
              } else {
                grad.addColorStop(0, '#f97316');
                grad.addColorStop(0.5, '#ec4899');
                grad.addColorStop(1, '#8b5cf6');
              }
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.restore();

          // 2. Video Bounds & Padding
          const padScale = Math.max(0.5, 1 - (background.padding / 60) * 0.45);
          const availW = canvas.width * padScale;
          const availH = canvas.height * padScale;
          const availAspect = availW / availH;

          let targetW = availW;
          let targetH = availH;

          if (sourceAspect > availAspect) {
            targetH = targetW / sourceAspect;
          } else {
            targetW = targetH * sourceAspect;
          }

          const targetX = Math.round((canvas.width - targetW) / 2);
          const targetY = Math.round((canvas.height - targetH) / 2);
          const radius = Math.round((background.borderRadius / 32) * 24 * scaleFactor);

          // 3. Draw Shadow
          ctx.save();
          if (background.shadow === 'soft') {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
            ctx.shadowBlur = Math.round(40 * scaleFactor);
            ctx.shadowOffsetY = Math.round(15 * scaleFactor);
          } else if (background.shadow === 'heavy') {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
            ctx.shadowBlur = Math.round(60 * scaleFactor);
            ctx.shadowOffsetY = Math.round(25 * scaleFactor);
          } else if (background.shadow === 'glow') {
            ctx.shadowColor = 'rgba(16, 185, 129, 0.4)';
            ctx.shadowBlur = Math.round(50 * scaleFactor);
            ctx.shadowOffsetY = 0;
          }

          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(targetX, targetY, targetW, targetH, radius);
          } else {
            ctx.rect(targetX, targetY, targetW, targetH);
          }
          ctx.fillStyle = '#000000';
          ctx.fill();
          ctx.restore();

          // 4. Clip to Video Frame
          ctx.save();
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(targetX, targetY, targetW, targetH, radius);
          } else {
            ctx.rect(targetX, targetY, targetW, targetH);
          }
          ctx.clip();

          // 5. Apply Video Filters (ctx.filter)
          if (filters) {
            ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) blur(${filters.blur * scaleFactor}px) hue-rotate(${filters.hueRotate}deg) sepia(${filters.sepia}%) grayscale(${filters.grayscale}%) invert(${filters.invert}%)`;
          }

          // 6. Draw Video with Geometric Transformations & Crop
          ctx.save();
          // Move origin to center of video
          const centerX = targetX + targetW / 2;
          const centerY = targetY + targetH / 2;
          ctx.translate(centerX, centerY);

          if (transform) {
            // Pan
            const panXPx = (transform.panX / 100) * targetW;
            const panYPx = (transform.panY / 100) * targetH;
            ctx.translate(panXPx, panYPx);

            // Rotation
            if (transform.rotation !== 0) {
              ctx.rotate((transform.rotation * Math.PI) / 180);
            }

            // Flip & Scale
            const flipX = transform.flipHorizontal ? -1 : 1;
            const flipY = transform.flipVertical ? -1 : 1;
            ctx.scale(flipX * transform.scale, flipY * transform.scale);
          }

          // Source crop calculations
          let sx = 0;
          let sy = 0;
          let sw = sourceWidth;
          let sh = sourceHeight;

          if (transform?.crop) {
            const { top, bottom, left, right } = transform.crop;
            sx = (left / 100) * sourceWidth;
            sy = (top / 100) * sourceHeight;
            sw = sourceWidth * (1 - (left + right) / 100);
            sh = sourceHeight * (1 - (top + bottom) / 100);
          }

          ctx.drawImage(
            video,
            sx,
            sy,
            sw,
            sh,
            -targetW / 2,
            -targetH / 2,
            targetW,
            targetH
          );
          ctx.restore(); // restore transform

          // Reset filter
          ctx.filter = 'none';

          // 7. Cinematic Vignette
          if (transitions?.vignette && transitions.vignette > 0) {
            ctx.save();
            const vigGrad = ctx.createRadialGradient(
              centerX,
              centerY,
              Math.min(targetW, targetH) * 0.35,
              centerX,
              centerY,
              Math.max(targetW, targetH) * 0.75
            );
            vigGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
            vigGrad.addColorStop(1, `rgba(0, 0, 0, ${transitions.vignette / 100})`);
            ctx.fillStyle = vigGrad;
            ctx.fillRect(targetX, targetY, targetW, targetH);
            ctx.restore();
          }

          // 8. Video Black Fades
          if (transitions) {
            let fadeAlpha = 0;
            if (
              transitions.fadeInBlack > 0 &&
              currentElapsed < transitions.fadeInBlack
            ) {
              fadeAlpha = 1 - currentElapsed / transitions.fadeInBlack;
            } else if (
              transitions.fadeOutBlack > 0 &&
              trim.end - currentVideoTime < transitions.fadeOutBlack
            ) {
              const rem = Math.max(0, trim.end - currentVideoTime);
              fadeAlpha = 1 - rem / transitions.fadeOutBlack;
            }

            if (fadeAlpha > 0) {
              ctx.save();
              ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, Math.max(0, fadeAlpha))})`;
              ctx.fillRect(targetX, targetY, targetW, targetH);
              ctx.restore();
            }
          }

          // 9. Privacy Redactions / Blur Masks
          for (const box of redactions) {
            if (
              currentVideoTime >= box.startTime &&
              currentVideoTime <= box.endTime
            ) {
              const bx = targetX + (box.x / 100) * targetW;
              const by = targetY + (box.y / 100) * targetH;
              const bw = (box.width / 100) * targetW;
              const bh = (box.height / 100) * targetH;

              ctx.save();
              if (box.type === 'blackout') {
                ctx.fillStyle = '#000000';
                ctx.fillRect(bx, by, bw, bh);
              } else {
                // Frost blur box
                ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                ctx.fillRect(bx, by, bw, bh);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
                ctx.fillRect(bx, by, bw, bh);
              }
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
              ctx.lineWidth = 2 * scaleFactor;
              ctx.strokeRect(bx, by, bw, bh);
              ctx.restore();
            }
          }

          // 10. Brand Watermark Logo
          if (watermark?.enabled && watermarkImg) {
            ctx.save();
            ctx.globalAlpha = watermark.opacity;
            const wmW = (watermark.size / 100) * targetW;
            const wmAspect = watermarkImg.width / watermarkImg.height;
            const wmH = wmW / wmAspect;
            const margin = (watermark.margin || 16) * scaleFactor;

            let wmX = targetX + margin;
            let wmY = targetY + margin;

            if (watermark.position === 'top-right') {
              wmX = targetX + targetW - wmW - margin;
            } else if (watermark.position === 'bottom-left') {
              wmY = targetY + targetH - wmH - margin;
            } else if (watermark.position === 'bottom-right') {
              wmX = targetX + targetW - wmW - margin;
              wmY = targetY + targetH - wmH - margin;
            } else if (watermark.position === 'center') {
              wmX = targetX + (targetW - wmW) / 2;
              wmY = targetY + (targetH - wmH) / 2;
            }

            ctx.drawImage(watermarkImg, wmX, wmY, wmW, wmH);
            ctx.restore();
          }

          // 11. Sticker / Emoji Overlays
          for (const s of stickers) {
            if (
              currentVideoTime >= s.startTime &&
              currentVideoTime <= s.endTime
            ) {
              const sxPos = targetX + (s.x / 100) * targetW;
              const syPos = targetY + (s.y / 100) * targetH;
              const fontSz = Math.round(s.size * scaleFactor);

              ctx.save();
              ctx.translate(sxPos, syPos);
              if (s.rotation !== 0) {
                ctx.rotate((s.rotation * Math.PI) / 180);
              }
              ctx.font = `${fontSz}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(s.content, 0, 0);
              ctx.restore();
            }
          }

          // 12. Text & Subtitle Overlays
          for (const t of textOverlays) {
            if (
              currentVideoTime >= t.startTime &&
              currentVideoTime <= t.endTime
            ) {
              const tx = targetX + (t.x / 100) * targetW;
              const ty = targetY + (t.y / 100) * targetH;
              const scaledFontSize = Math.round(t.fontSize * scaleFactor);

              ctx.save();
              ctx.font = `${t.fontStyle} ${t.fontWeight} ${scaledFontSize}px ${t.fontFamily}`;
              ctx.textAlign = t.align;
              ctx.textBaseline = 'middle';

              const metrics = ctx.measureText(t.text);
              const textW = metrics.width;
              const textH = scaledFontSize * 1.2;
              const padX = (t.paddingX || 12) * scaleFactor;
              const padY = (t.paddingY || 6) * scaleFactor;

              // Draw Background Pill if not transparent
              if (t.backgroundColor && t.backgroundColor !== 'transparent') {
                ctx.fillStyle = t.backgroundColor;
                const boxW = textW + padX * 2;
                const boxH = textH + padY * 2;
                let boxX = tx - boxW / 2;
                if (t.align === 'left') boxX = tx - padX;
                if (t.align === 'right') boxX = tx - boxW + padX;
                const boxY = ty - boxH / 2;
                const bRadius = (t.borderRadius || 8) * scaleFactor;

                ctx.beginPath();
                if (typeof ctx.roundRect === 'function') {
                  ctx.roundRect(boxX, boxY, boxW, boxH, bRadius);
                } else {
                  ctx.rect(boxX, boxY, boxW, boxH);
                }
                ctx.fill();
              }

              // Text Shadow
              if (t.shadow) {
                ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
                ctx.shadowBlur = 6 * scaleFactor;
                ctx.shadowOffsetY = 2 * scaleFactor;
              }

              ctx.fillStyle = t.color;
              ctx.fillText(t.text, tx, ty);
              ctx.restore();
            }
          }

          ctx.restore(); // restore clip

          // Update Progress
          const pct = Math.min(
            100,
            Math.max(0, Math.round((currentElapsed / duration) * 100))
          );
          onProgress?.(pct);

          // Check if trim end reached
          if (video.currentTime >= trim.end || video.ended) {
            isRendering = false;
            video.pause();
            if (bgmAudio) bgmAudio.pause();
            recorder.stop();
            return;
          }

          requestAnimationFrame(drawFrame);
        };

        // Ensure video is at trim start before starting recorder
        if (Math.abs(video.currentTime - trim.start) > 0.05) {
          await new Promise<void>((r) => {
            const onSeek = () => {
              video.removeEventListener('seeked', onSeek);
              r();
            };
            video.addEventListener('seeked', onSeek);
            video.currentTime = Math.max(0, trim.start);
          });
        }

        if (audioCtx && audioCtx.state === 'suspended') {
          await audioCtx.resume().catch(() => {});
        }

        // Start recording and playback
        recorder.start(100);
        if (bgmAudio) {
          bgmAudio.currentTime = 0;
          bgmAudio.play().catch(() => {});
        }
        await video.play();
        requestAnimationFrame(drawFrame);
      } catch (err) {
        reject(err);
      }
    };

    video.onerror = () => {
      reject(new Error('Failed to load video source for rendering.'));
    };
  });
}

export interface SnapshotOptions
  extends Omit<RenderOptions, 'onProgress' | 'signal' | 'format'> {
  imageFormat?: 'png' | 'jpeg';
}

/**
 * Captures the current video frame with all filters, transforms, overlays and background
 * as an instant PNG/JPEG image blob.
 */
export async function captureVideoSnapshot(
  options: SnapshotOptions
): Promise<Blob> {
  const {
    sourceUrl,
    background,
    canvasConfig,
    transform,
    filters,
    textOverlays = [],
    redactions = [],
    stickers = [],
    watermark,
    transitions,
    imageFormat = 'png',
  } = options;

  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = sourceUrl;
    video.crossOrigin = 'anonymous';

    let hasRendered = false;
    const renderFrame = async () => {
      if (hasRendered) return;
      hasRendered = true;
      try {
        const sourceWidth = video.videoWidth || 1920;
        const sourceHeight = video.videoHeight || 1080;
        const sourceAspect = sourceWidth / sourceHeight;

        let targetAspect = 16 / 9;
        const aspectSetting = canvasConfig?.aspectRatio || '16:9';
        if (aspectSetting === '9:16') targetAspect = 9 / 16;
        else if (aspectSetting === '1:1') targetAspect = 1;
        else if (aspectSetting === '4:3') targetAspect = 4 / 3;
        else if (aspectSetting === 'fill') targetAspect = sourceAspect;

        const baseHeight = 1080;
        const canvasWidth = Math.round(baseHeight * targetAspect);
        const canvasHeight = baseHeight;

        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas not supported');

        // Draw background
        if (background.type === 'color') {
          ctx.fillStyle = background.value;
          ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        } else {
          const grad = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
          grad.addColorStop(0, '#10b981');
          grad.addColorStop(1, '#06b6d4');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }

        const scaleFactor = canvasHeight / 1080;
        const padScale = Math.max(0.5, 1 - (background.padding / 60) * 0.45);
        const availW = canvasWidth * padScale;
        const availH = canvasHeight * padScale;
        const availAspect = availW / availH;

        let targetW = availW;
        let targetH = availH;
        if (sourceAspect > availAspect) {
          targetH = targetW / sourceAspect;
        } else {
          targetW = targetH * sourceAspect;
        }

        const targetX = Math.round((canvasWidth - targetW) / 2);
        const targetY = Math.round((canvasHeight - targetH) / 2);
        const radius = Math.round((background.borderRadius / 32) * 24 * scaleFactor);

        // Shadow & clip
        ctx.save();
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(targetX, targetY, targetW, targetH, radius);
        } else {
          ctx.rect(targetX, targetY, targetW, targetH);
        }
        ctx.clip();

        // Filters
        if (filters) {
          ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) blur(${filters.blur * scaleFactor}px) hue-rotate(${filters.hueRotate}deg) sepia(${filters.sepia}%) grayscale(${filters.grayscale}%) invert(${filters.invert}%)`;
        }

        // Transform
        ctx.save();
        const centerX = targetX + targetW / 2;
        const centerY = targetY + targetH / 2;
        ctx.translate(centerX, centerY);
        if (transform) {
          ctx.translate((transform.panX / 100) * targetW, (transform.panY / 100) * targetH);
          if (transform.rotation !== 0) ctx.rotate((transform.rotation * Math.PI) / 180);
          ctx.scale(
            (transform.flipHorizontal ? -1 : 1) * transform.scale,
            (transform.flipVertical ? -1 : 1) * transform.scale
          );
        }

        ctx.drawImage(video, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();
        ctx.filter = 'none';

        // Vignette
        if (transitions?.vignette && transitions.vignette > 0) {
          const vigGrad = ctx.createRadialGradient(
            centerX,
            centerY,
            Math.min(targetW, targetH) * 0.35,
            centerX,
            centerY,
            Math.max(targetW, targetH) * 0.75
          );
          vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
          vigGrad.addColorStop(1, `rgba(0,0,0,${transitions.vignette / 100})`);
          ctx.fillStyle = vigGrad;
          ctx.fillRect(targetX, targetY, targetW, targetH);
        }

        // Privacy Redaction masks
        for (const box of redactions) {
          const bx = targetX + (box.x / 100) * targetW;
          const by = targetY + (box.y / 100) * targetH;
          const bw = (box.width / 100) * targetW;
          const bh = (box.height / 100) * targetH;

          ctx.save();
          if (box.type === 'blackout') {
            ctx.fillStyle = '#000000';
            ctx.fillRect(bx, by, bw, bh);
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
            ctx.fillRect(bx, by, bw, bh);
          }
          ctx.restore();
        }

        // Watermark
        if (watermark?.enabled && watermark.imageUrl) {
          const wImg = new Image();
          wImg.src = watermark.imageUrl;
          await new Promise((r) => {
            wImg.onload = r;
            wImg.onerror = r;
          });
          if (wImg.width > 0) {
            ctx.save();
            ctx.globalAlpha = watermark.opacity;
            const wmW = (watermark.size / 100) * targetW;
            const wmH = wmW / (wImg.width / wImg.height);
            ctx.drawImage(wImg, targetX + targetW - wmW - 16, targetY + targetH - wmH - 16, wmW, wmH);
            ctx.restore();
          }
        }

        // Stickers
        for (const s of stickers) {
          ctx.save();
          ctx.translate(targetX + (s.x / 100) * targetW, targetY + (s.y / 100) * targetH);
          ctx.font = `${Math.round(s.size * scaleFactor)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(s.content, 0, 0);
          ctx.restore();
        }

        // Text overlays
        for (const t of textOverlays) {
          const tx = targetX + (t.x / 100) * targetW;
          const ty = targetY + (t.y / 100) * targetH;
          ctx.save();
          ctx.font = `${t.fontStyle} ${t.fontWeight} ${Math.round(t.fontSize * scaleFactor)}px ${t.fontFamily}`;
          ctx.textAlign = t.align;
          ctx.textBaseline = 'middle';
          ctx.fillStyle = t.color;
          ctx.fillText(t.text, tx, ty);
          ctx.restore();
        }

        ctx.restore(); // clip

        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Failed to create snapshot blob'));
          },
          imageFormat === 'jpeg' ? 'image/jpeg' : 'image/png',
          0.95
        );
      } catch (err) {
        reject(err);
      }
    };

    const targetTime = options.trim?.start || 0;
    video.onloadedmetadata = () => {
      if (Math.abs(video.currentTime - targetTime) < 0.05) {
        renderFrame();
      } else {
        video.currentTime = targetTime;
      }
    };
    video.onseeked = () => {
      renderFrame();
    };
    setTimeout(() => {
      renderFrame();
    }, 1500);

    video.onerror = reject;
  });
}
