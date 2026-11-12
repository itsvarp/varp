let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.03);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    // Decaying burst for tactile switch snap
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.3));
  }
  noiseBuffer = buffer;
  return buffer;
}

function scheduleClick(ctx: AudioContext): void {
  const now = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.setValueAtTime(1.15, now);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-6, now);
  compressor.ratio.setValueAtTime(4, now);
  master.connect(compressor);
  compressor.connect(ctx.destination);

  // Low-end thump body
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.048);

  oscGain.gain.setValueAtTime(0.001, now);
  oscGain.gain.linearRampToValueAtTime(0.75, now + 0.003);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.056);

  osc.connect(oscGain);
  oscGain.connect(master);
  osc.start(now);
  osc.stop(now + 0.06);

  // Tactile low-mid switch snap
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(760, now);
  filter.Q.setValueAtTime(1.2, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.42, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start(now);
  noise.stop(now + 0.03);
}

/** Plays a loud, low, weighty mechanical click sound using Web Audio API. */
export function playDeepClick(): void {
  const ctx = getContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume().then(() => scheduleClick(ctx));
    return;
  }

  scheduleClick(ctx);
}
