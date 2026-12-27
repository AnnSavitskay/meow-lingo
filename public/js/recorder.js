// Microphone recording with a live level meter, plus conversion to the
// 16 kHz mono float32 samples the server-side speech recognizer expects.
export const TARGET_RATE = 16000;
export const recordingSupported = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

export class Recorder {
  constructor({ onLevels, maxSeconds = 30, onAutoStop } = {}) {
    this.onLevels = onLevels;
    this.maxSeconds = maxSeconds;
    this.onAutoStop = onAutoStop;
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
    });
    this.chunks = [];
    this.media = new MediaRecorder(this.stream);
    this.media.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.stopped = new Promise((resolve) => { this.media.onstop = resolve; });
    this.media.start();
    this.startedAt = performance.now();

    this.ctx = new AudioContext();
    const analyser = this.ctx.createAnalyser();
    analyser.fftSize = 256;
    this.ctx.createMediaStreamSource(this.stream).connect(analyser);
    const wave = new Uint8Array(analyser.fftSize);
    const tick = () => {
      analyser.getByteTimeDomainData(wave);
      let sum = 0;
      for (const v of wave) sum += ((v - 128) / 128) ** 2;
      const loudness = Math.min(1, Math.sqrt(sum / wave.length) * 4);
      this.onLevels?.(loudness, (performance.now() - this.startedAt) / 1000);
      if (performance.now() - this.startedAt > this.maxSeconds * 1000) {
        this.onAutoStop?.();
        return;
      }
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }

  get recording() {
    return this.media?.state === 'recording';
  }

  // Resolves with the recorded Blob.
  async stop() {
    cancelAnimationFrame(this.raf);
    if (this.media?.state !== 'inactive') this.media.stop();
    await this.stopped;
    this.stream.getTracks().forEach((t) => t.stop());
    await this.ctx.close();
    return new Blob(this.chunks, { type: this.media.mimeType || 'audio/webm' });
  }
}

export async function blobToSamples(blob) {
  const ctx = new AudioContext();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const length = Math.ceil(decoded.duration * TARGET_RATE);
    if (!length) return new Float32Array(0);
    const offline = new OfflineAudioContext(1, length, TARGET_RATE);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start();
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0);
  } finally {
    ctx.close();
  }
}
