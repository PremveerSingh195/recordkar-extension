/**
 * Creates a lightweight animated demo video blob in the browser
 * for instant testing and demonstration of the video editor without requiring
 * an external file or prior recording.
 */

export async function createDemoVideoBlob(): Promise<Blob> {
  const width = 1280;
  const height = 720;
  const fps = 30;
  const durationSeconds = 6;
  const totalFrames = fps * durationSeconds;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const stream = canvas.captureStream(fps);

  // Synthesize a gentle audio tone so video has a real audio track
  let audioCtx: AudioContext | null = null;
  try {
    audioCtx = new AudioContext();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const dest = audioCtx.createMediaStreamDestination();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);

    osc.connect(gain);
    gain.connect(dest);
    osc.start();

    const audioTrack = dest.stream.getAudioTracks()[0];
    if (audioTrack) {
      stream.addTrack(audioTrack);
    }
  } catch (e) {
    console.debug('Demo audio generation:', e);
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: Blob[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    recorder.onstop = () => {
      if (audioCtx) audioCtx.close().catch(() => {});
      resolve(new Blob(chunks, { type: mimeType }));
    };

    recorder.start(100);

    let frame = 0;
    const interval = setInterval(() => {
      frame++;
      const t = frame / fps;

      // Dark background with animated gradient
      const grad = ctx.createLinearGradient(0, 0, width, height);
      const shift = (Math.sin(t * 2) + 1) / 2;
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, shift > 0.5 ? '#1e1b4b' : '#022c22');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 60) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Rotating animated glowing circle
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(t * 1.5);
      const circleGrad = ctx.createLinearGradient(-150, -150, 150, 150);
      circleGrad.addColorStop(0, '#10b981');
      circleGrad.addColorStop(0.5, '#06b6d4');
      circleGrad.addColorStop(1, '#a855f7');
      ctx.strokeStyle = circleGrad;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 140, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();

      // Card in the center
      ctx.fillStyle = 'rgba(22, 27, 39, 0.85)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(width / 2 - 250, height / 2 - 120, 500, 240, 20);
      } else {
        ctx.rect(width / 2 - 250, height / 2 - 120, 500, 240);
      }
      ctx.fill();
      ctx.stroke();

      // Brand Title
      ctx.font = 'bold 36px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('RecordKar Video Studio', width / 2, height / 2 - 30);

      // Timecode
      ctx.font = '500 20px monospace';
      ctx.fillStyle = '#10b981';
      ctx.fillText(`00:0${t.toFixed(1)} / 00:0${durationSeconds}.0`, width / 2, height / 2 + 15);

      // Subtitle
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Interactive Browser Video Editor Demo', width / 2, height / 2 + 55);

      if (frame >= totalFrames) {
        clearInterval(interval);
        recorder.stop();
      }
    }, 1000 / fps);
  });
}
