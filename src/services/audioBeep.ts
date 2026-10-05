/**
 * Audio feedback for the 3, 2, 1 countdown using the Web Audio API.
 */

let audioCtx: AudioContext | null = null;

export function playCountdownBeep(isFinal: boolean = false): void {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx || audioCtx.state === 'closed') {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    // 523Hz (C5) for 3, 2, 1; 880Hz (A5) for start/GO
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isFinal ? 880 : 523, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (isFinal ? 0.35 : 0.18));

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + (isFinal ? 0.35 : 0.18));
  } catch (err) {
    // Audio feedback is non-blocking
    console.debug('Audio beep feedback not available:', err);
  }
}
