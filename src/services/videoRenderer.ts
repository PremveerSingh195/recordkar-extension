/**
 * Client-side video compositor that renders the video over custom gradient backgrounds,
 * applying padding, rounded corners, drop shadows, and timeline trims.
 */

import { BackgroundConfig, TrimConfig, ZoomConfig } from '../types/editor';
import { calculateZoomAtTime } from './zoomEngine';

export interface RenderOptions {
  sourceUrl: string;
  background: BackgroundConfig;
  trim: TrimConfig;
  zoom?: ZoomConfig;
  onProgress?: (progress: number) => void;
}

export async function renderVideoWithBackground(
  options: RenderOptions
): Promise<Blob> {
  const { sourceUrl, background, trim, zoom, onProgress } = options;

  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = sourceUrl;
    video.crossOrigin = 'anonymous';
    video.muted = false;

    video.onloadedmetadata = async () => {
      try {
        const videoWidth = video.videoWidth || 1920;
        const videoHeight = video.videoHeight || 1080;

        // Canvas dimensions (16:9 1080p standard for crisp sharing)
        const canvas = document.createElement('canvas');
        canvas.width = 1920;
        canvas.height = 1080;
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

        // Canvas stream
        const canvasStream = canvas.captureStream(30);

        // Audio track handling
        let combinedStream = canvasStream;
        try {
          const audioCtx = new AudioContext();
          const sourceNode = audioCtx.createMediaElementSource(video);
          const destNode = audioCtx.createMediaStreamDestination();
          sourceNode.connect(destNode);
          sourceNode.connect(audioCtx.destination); // Playback during rendering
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

        const mimeType = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')
          ? 'video/mp4'
          : 'video/webm;codecs=vp9';

        const recorder = new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond: 6000000,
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

        // Draw frame loop
        let isRendering = true;
        const drawFrame = () => {
          if (!isRendering) return;

          // 1. Draw Background
          if (bgImage) {
            ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);
          } else if (background.type === 'color') {
            ctx.fillStyle = background.value;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } else {
            // Gradient background
            const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            // Default gradient fallback or parse
            grad.addColorStop(0, '#f97316');
            grad.addColorStop(0.5, '#ec4899');
            grad.addColorStop(1, '#8b5cf6');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          // 2. Calculate Video Dimensions with padding (smooth view area scaling, 0 crop)
          const scale = Math.max(0.5, 1 - (background.padding / 60) * 0.45);
          const availW = canvas.width * scale;
          const availH = canvas.height * scale;

          const videoAspect = videoWidth / videoHeight;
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
          const radius = Math.round((background.borderRadius / 32) * 24);

          // 3. Draw Shadow
          ctx.save();
          if (background.shadow === 'soft') {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
            ctx.shadowBlur = 40;
            ctx.shadowOffsetY = 15;
          } else if (background.shadow === 'heavy') {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
            ctx.shadowBlur = 60;
            ctx.shadowOffsetY = 25;
          } else if (background.shadow === 'glow') {
            ctx.shadowColor = 'rgba(236, 72, 153, 0.5)';
            ctx.shadowBlur = 50;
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

          // 4. Clip and Draw Video (with Screen Studio auto-zoom if enabled)
          ctx.save();
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(targetX, targetY, targetW, targetH, radius);
          } else {
            ctx.rect(targetX, targetY, targetW, targetH);
          }
          ctx.clip();

          if (zoom && zoom.enabled && zoom.clicks && zoom.clicks.length > 0) {
            const z = calculateZoomAtTime(video.currentTime, zoom.clicks, zoom);
            if (z.scale > 1.001) {
              const sw = videoWidth / z.scale;
              const sh = videoHeight / z.scale;
              const sx = Math.max(0, Math.min(videoWidth - sw, z.originX * videoWidth - sw / 2));
              const sy = Math.max(0, Math.min(videoHeight - sh, z.originY * videoHeight - sh / 2));
              ctx.drawImage(video, sx, sy, sw, sh, targetX, targetY, targetW, targetH);
            } else {
              ctx.drawImage(video, targetX, targetY, targetW, targetH);
            }
          } else {
            ctx.drawImage(video, targetX, targetY, targetW, targetH);
          }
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
