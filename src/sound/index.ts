import { signalPackedStore } from '&utils/signals';
import { t } from '@vicimpa/data-pack';

export const volume = await signalPackedStore('volume', t.float(32), .5);
export const dangerVolume = await signalPackedStore('dangerVolume', t.float(32), .65);

type Mixer = { ctx: AudioContext; bus: DynamicsCompressorNode; noise: AudioBuffer; resuming?: Promise<void> };
let mixer: Mixer | null | undefined;

function getMixer() {
  if (mixer !== undefined) return mixer;
  try {
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    const bus = ctx.createDynamicsCompressor();
    const master = ctx.createGain();
    master.gain.value = .72 * volume.peek();
    bus.threshold.value = -12;
    bus.knee.value = 12;
    bus.ratio.value = 5;
    bus.attack.value = .003;
    bus.release.value = .14;
    bus.connect(master).connect(ctx.destination);

    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .3), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    volume.subscribe(value => {
      master.gain.setTargetAtTime(.72 * value, ctx.currentTime, .018);
    });
    mixer = { ctx, bus, noise };
  } catch {
    mixer = null;
  }
  return mixer;
}

function enableAudio() {
  if (!volume.peek()) return;
  const audio = getMixer();
  if (!audio || audio.ctx.state === 'running' || (audio.resuming && !navigator.userActivation?.isActive)) return;
  const pending = audio.ctx.resume().catch(() => {});
  audio.resuming = pending;
  void pending.then(() => {
    if (audio.resuming === pending) audio.resuming = undefined;
  });
}

export function bindAudio() {
  window.addEventListener('pointerdown', enableAudio, { capture: true, passive: true });
  window.addEventListener('pointerup', enableAudio, { capture: true, passive: true });
  window.addEventListener('keydown', enableAudio, { capture: true });
}

type Envelope = { offset?: number; attack?: number; duration: number; level: number };
type Voice = Envelope & (
  | { frequency: number; end?: number; wave?: OscillatorType }
  | { noise: number; end?: number }
);
type Options = { pan?: number; gain?: number; delay?: number };

function schedule(audio: Mixer, notes: readonly Voice[], gain: number, pan: number, delay: number) {
  const { ctx } = audio;
  const origin = ctx.currentTime + delay;
  const voices = notes.map(note => {
    const time = origin + (note.offset ?? 0);
    const finish = time + note.duration;
    let source: AudioScheduledSourceNode;
    let filter: BiquadFilterNode | undefined;

    if ('noise' in note) {
      const burst = ctx.createBufferSource();
      burst.buffer = audio.noise;
      source = burst;
      filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.2;
      filter.frequency.setValueAtTime(note.noise, time);
      if (note.end) filter.frequency.exponentialRampToValueAtTime(note.end, finish);
    } else {
      const tone = ctx.createOscillator();
      tone.type = note.wave ?? 'triangle';
      tone.frequency.setValueAtTime(note.frequency, time);
      if (note.end) tone.frequency.exponentialRampToValueAtTime(note.end, finish);
      source = tone;
    }

    const voice = ctx.createGain();
    voice.gain.value = .0001;
    voice.gain.setValueAtTime(.0001, time);
    voice.gain.linearRampToValueAtTime(note.level * gain, time + (note.attack ?? Math.min(.004, note.duration / 4)));
    voice.gain.exponentialRampToValueAtTime(.0001, finish);
    if (filter) source.connect(filter).connect(voice);
    else source.connect(voice);

    const stereo = pan && typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (stereo) {
      stereo.pan.value = pan;
      voice.connect(stereo).connect(audio.bus);
    } else {
      voice.connect(audio.bus);
    }

    source.onended = () => {
      source.disconnect();
      filter?.disconnect();
      voice.disconnect();
      stereo?.disconnect();
    };
    source.start(time);
    source.stop(finish + .005);
    return { source, voice, finish };
  });

  return () => {
    const time = ctx.currentTime;
    for (const note of voices) {
      if (time >= note.finish) continue;
      const parameter = note.voice.gain;
      if (typeof parameter.cancelAndHoldAtTime === 'function') parameter.cancelAndHoldAtTime(time);
      else parameter.cancelScheduledValues(time);
      parameter.setTargetAtTime(.0001, time, .004);
      note.source.stop(Math.min(time + .022, note.finish + .005));
    }
  };
}

export function playSound(notes: readonly Voice[], { gain = 1, pan = 0, delay = 0 }: Options = {}) {
  if (!volume.peek() || !gain) return;
  enableAudio();
  const audio = mixer;
  if (!audio) return;
  if (audio.ctx.state === 'running') return schedule(audio, notes, gain, pan, delay);
  if (!navigator.userActivation?.isActive || !audio.resuming) return;

  let stop: (() => void) | undefined;
  let canceled = false;
  const queuedAt = performance.now();
  void audio.resuming.then(() => {
    if (!canceled && volume.peek() && audio.ctx.state === 'running' && performance.now() - queuedAt < 180)
      stop = schedule(audio, notes, gain, pan, delay);
  });
  return () => {
    canceled = true;
    stop?.();
  };
}
