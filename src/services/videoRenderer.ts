/**
 * Client-side video compositor that renders the video over custom gradient backgrounds,
 * applying padding, rounded corners, drop shadows, and timeline trims.
 * Supports configurable resolution (4K, 1080p, 720p), formats (MP4, WebM), FPS (60/30),
 * and bitrates.
 */

import { BackgroundConfig, TrimConfig, CanvasConfig } from '../types/editor';

export type ExportFormat = 'mp4' | 'webm' | 'webm-vp8';
export type ExportResolution = '4k' | '1080p' | '720p' | 'original';
export type ExportQuality = 'high' | 'standard' | 'low';
export type ExportFps = 30 | 60;

export interface RenderOptions {
  sourceUrl: string;
  background: BackgroundConfig;
  trim: TrimConfig;
  canvasConfig?: Partial<CanvasConfig>;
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
    if (canvasConfig?.isMuted) {
      video.muted = true;
    } else if (typeof canvasConfig?.volume === 'number') {
      video.volume = canvasConfig.volume;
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

        // Preload custom image if background is an image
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

        // Canvas stream with selected FPS
        const targetFps = fps || 60;
        const canvasStream = canvas.captureStream(targetFps);

        // Audio track handling
        let combinedStream = canvasStream;
        try {
          const audioCtx = new AudioContext();
          const sourceNode = audioCtx.createMediaElementSource(video);
          const destNode = audioCtx.createMediaStreamDestination();
          sourceNode.connect(destNode);
          sourceNode.connect(audioCtx.destination);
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

          // 1. Draw Background
          if (bgImage) {
            ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);
          } else if (background.type === 'color') {
            ctx.fillStyle = background.value;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } else {
            // Gradient background — parse the CSS linear-gradient string from background.value
            const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            const colorStopRegex = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)|[a-z]+)\s+([\d.]+)%/g;
            let match: RegExpExecArray | null;
            let stopCount = 0;
            while ((match = colorStopRegex.exec(background.value)) !== null) {
              grad.addColorStop(parseFloat(match[2]) / 100, match[1]);
              stopCount++;
            }
            // Fallback: if no stops could be parsed, extract just colors
            if (stopCount === 0) {
              const colorRegex = /#[0-9a-fA-F]{3,8}/g;
              const colors: string[] = [];
              let cMatch: RegExpExecArray | null;
              while ((cMatch = colorRegex.exec(background.value)) !== null) {
                colors.push(cMatch[0]);
              }
              if (colors.length >= 2) {
                colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
              } else {
                // Ultimate fallback
                grad.addColorStop(0, '#f97316');
                grad.addColorStop(0.5, '#ec4899');
                grad.addColorStop(1, '#8b5cf6');
              }
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          // 2. Calculate Video Dimensions with padding (smooth view area scaling, 0 crop)
          const padScale = Math.max(0.5, 1 - (background.padding / 60) * 0.45);
          const availW = canvas.width * padScale;
          const availH = canvas.height * padScale;

          const videoAspect = sourceWidth / sourceHeight;
          const availAspect = availW / availH;

          let targetW = availW;
          let targetH = availH;

          if (videoAspect > availAspect) {
            targetH = targetW / videoAspect;
          } else {
            targetW = targetH * videoAspect;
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
            ctx.shadowColor = 'rgba(236, 72, 153, 0.5)';
            ctx.shadowBlur = Math.round(50 * scaleFactor);
            ctx.shadowOffsetY = 0;
          }

          // Rounded rectangle path for video
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(targetX, targetY, targetW, targetH, radius);
          } else {
            ctx.rect(targetX, targetY, targetW, targetH);
          }
          ctx.fillStyle = '#000000';
          ctx.fill();
          ctx.restore();

          // 4. Clip and Draw Video
          ctx.save();
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(targetX, targetY, targetW, targetH, radius);
          } else {
            ctx.rect(targetX, targetY, targetW, targetH);
          }
          ctx.clip();
          ctx.drawImage(video, targetX, targetY, targetW, targetH);
          ctx.restore();

          // Update progress
          const currentElapsed = video.currentTime - trim.start;
          const pct = Math.min(100, Math.max(0, Math.round((currentElapsed / duration) * 100)));
          onProgress?.(pct);

          // Check if trim end reached
          if (video.currentTime >= trim.end || video.ended) {
            isRendering = false;
            video.pause();
            recorder.stop();
            return;
          }

          requestAnimationFrame(drawFrame);
        };

        // Start playback and recorder
        recorder.start(100);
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
