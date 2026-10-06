/**
 * Generates synthetic royalty-free ambient audio tracks using Web Audio API
 * and converts them to audio Blob/Data URLs for instant background music.
 */

function writeWavHeader(samplesCount: number, sampleRate: number): ArrayBuffer {
  const numChannels = 1;
  const bytesPerSample = 2; // 16-bit PCM
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samplesCount * blockAlign;
  const buffer = new ArrayBuffer(44);
  const view = new DataView(buffer);

  // RIFF identifier
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + dataSize, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"

  // "fmt " sub-chunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true); // SubChunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // BitsPerSample

  // "data" sub-chunk
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, dataSize, true);

  return buffer;
}

export function generateAmbientTrack(
  type: 'lofi' | 'ambient' | 'tech',
  durationSeconds = 12
): string {
  const sampleRate = 22050;
  const totalSamples = Math.floor(sampleRate * durationSeconds);
  const audioData = new Int16Array(totalSamples);

  // Notes frequencies (Hz)
  const chordSets = {
    ambient: [220, 261.63, 329.63, 392], // Am7
    lofi: [174.61, 220, 261.63, 329.63], // Fmaj7
    tech: [130.81, 196, 261.63, 392], // C5 power
  };

  const freqs = chordSets[type] || chordSets.ambient;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    // Harmonic blend with slow gentle modulation
    freqs.forEach((freq, idx) => {
      const lfo = Math.sin(2 * Math.PI * 0.25 * t + idx);
      const tremolo = 0.7 + 0.3 * lfo;
      const wave = Math.sin(2 * Math.PI * freq * t);
      const subWave = Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.4;
      sample += (wave + subWave) * tremolo * (0.15 / freqs.length);
    });

    // Gentle rhythmic pulse for lofi/tech
    if (type === 'lofi') {
      const beat = (t % 1.5) / 1.5;
      const pulse = Math.exp(-beat * 4) * 0.08 * Math.sin(2 * Math.PI * 80 * t);
      sample += pulse;
    } else if (type === 'tech') {
      const beat = (t % 0.75) / 0.75;
      const pulse = Math.exp(-beat * 6) * 0.1 * Math.sin(2 * Math.PI * 110 * t);
      sample += pulse;
    }

    // Smooth loop envelope: fade in at start, fade out at end
    const edgeFadeTime = 0.5;
    let envelope = 1;
    if (t < edgeFadeTime) {
      envelope = t / edgeFadeTime;
    } else if (t > durationSeconds - edgeFadeTime) {
      envelope = (durationSeconds - t) / edgeFadeTime;
    }

    const finalVal = Math.max(-1, Math.min(1, sample * envelope));
    audioData[i] = finalVal < 0 ? finalVal * 0x8000 : finalVal * 0x7fff;
  }

  const header = writeWavHeader(totalSamples, sampleRate);
  const blob = new Blob([header, audioData.buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}
