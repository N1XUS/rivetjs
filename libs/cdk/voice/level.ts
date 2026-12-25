// Level reading for `VoiceSource`: a stream or a media element goes through an analyser and is read when something
// draws. No loop and no signal here: the reader pulls. One `AudioContext` for the page, suspended while nobody needs it.
import type { VoiceFrame, VoiceInput, VoiceSource } from "./types.ts";

/** Band edges in Hz: voice sits between them, hum below and hiss above are left out. */
const EDGES = [90, 250, 500, 1200, 2800, 7000];

let context: AudioContext | undefined;
/** Inputs that read right now. */
let users = 0;
/** An element can have one source node for its whole life, and is only heard through it from then on. */
const routed = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();
/** Routed elements that play: the context has to run for them even when nobody reads the level. */
const audible = new Set<HTMLMediaElement>();

const silent = (): VoiceInput => {
  const frame: VoiceFrame = { level: 0, bands: [0, 0, 0, 0, 0] };
  return { read: () => frame, stop() {} };
};

const run = (): void => {
  // Refused before the first press on the page: `read` and `play` ask again.
  if (context && context.state !== "running") context.resume().catch(() => {});
};

const settle = (): void => {
  // Also while it is still starting: `suspend` waits for its turn after `resume`.
  if (context && users === 0 && audible.size === 0 && context.state !== "closed") context.suspend().catch(() => {});
};

const openContext = (): AudioContext | undefined => {
  if (context && context.state !== "closed") return context;
  if (typeof AudioContext !== "function") return undefined;
  return (context = new AudioContext({ latencyHint: "interactive" }));
};

/** Reads `source` until `stop`. Only the analyser belongs to this input. */
function follow(audio: AudioContext, source: AudioNode, release?: () => void): VoiceInput {
  const analyser = audio.createAnalyser();
  analyser.fftSize = 1024;
  analyser.minDecibels = -78;
  analyser.maxDecibels = -22;
  analyser.smoothingTimeConstant = 0.55;
  source.connect(analyser);
  users++;
  run();

  const waves = new Uint8Array(analyser.fftSize);
  const tones = new Uint8Array(analyser.frequencyBinCount);
  const perBin = audio.sampleRate / analyser.fftSize;
  const bins = EDGES.map((edge) => Math.min(tones.length, Math.max(1, Math.round(edge / perBin))));
  const bands = [0, 0, 0, 0, 0];
  const frame = { level: 0, bands };
  let isOpen = true;
  let asked = 0;

  const read: VoiceSource = () => {
    if (!isOpen) return frame;
    if (audio.state !== "running") {
      const now = performance.now();
      if (now - asked > 500) {
        asked = now;
        run();
      }
    }
    analyser.getByteTimeDomainData(waves);
    let energy = 0;
    for (let i = 0; i < waves.length; i++) {
      const x = (waves[i]! - 128) / 128;
      energy += x * x;
    }
    // Loudness is heard in decibels: -48 dB (room noise) reads 0, -10 dB (close, loud) reads 1.
    const decibels = 10 * Math.log10(energy / waves.length + 1e-9);
    frame.level = Math.min(1, Math.max(0, (decibels + 48) / 38));
    analyser.getByteFrequencyData(tones);
    for (let k = 0; k < 5; k++) {
      const from = bins[k]!;
      const to = Math.max(from + 1, bins[k + 1]!);
      let sum = 0;
      for (let i = from; i < to; i++) sum += tones[i] ?? 0;
      bands[k] = sum / (to - from) / 255;
    }
    return frame;
  };

  return {
    read,
    stop() {
      if (!isOpen) return;
      isOpen = false;
      frame.level = 0;
      bands.fill(0);
      // Only this connection: the source may feed other readers and the speakers.
      try {
        source.disconnect(analyser);
      } catch {
        // Already disconnected.
      }
      release?.();
      users--;
      settle();
    },
  };
}

/**
 * Reads the level of a live stream. The stream stays yours: `stop` ends the reading and never stops its tracks. The
 * reading is flat when the stream has no audio track or the browser has no Web Audio.
 *
 * `read` returns the same object every time; copy it to keep a reading.
 */
export function followStream(stream: MediaStream): VoiceInput {
  const audio = stream.getAudioTracks().length ? openContext() : undefined;
  if (!audio) return silent();
  const source = audio.createMediaStreamSource(stream);
  return follow(audio, source, () => source.disconnect());
}

/**
 * Whether reading this element would mute it: Web Audio plays a file from another origin as silence, unless the element
 * asks for it with `crossorigin` and the server allows it.
 */
const isForeign = (element: HTMLMediaElement): boolean => {
  const address = element.currentSrc || element.src;
  if (!address || element.crossOrigin !== null) return false;
  try {
    const url = new URL(address, location.href);
    return url.protocol.startsWith("http") && url.origin !== location.origin;
  } catch {
    return false;
  }
};

/**
 * Reads the level of an `<audio>` or `<video>` element while it plays. The element keeps playing after `stop`.
 *
 * The first call sends the element's sound through the page's audio context for the rest of the element's life, so call it
 * from a press or from `play`. A file from another origin needs `crossorigin` on the element (and the matching response
 * header); without it the element is left alone and the reading stays flat.
 *
 * Set `crossorigin` too when an address of your own site may redirect to another origin (a signed storage link, say). The
 * page cannot see the redirect, and such a file would play as silence. The same holds for a later `src` of the element.
 *
 * `read` returns the same object every time; copy it to keep a reading.
 */
export function followElement(element: HTMLMediaElement): VoiceInput {
  let source = routed.get(element);
  if (!source && isForeign(element)) return silent();
  const audio = openContext();
  if (!audio) return silent();
  if (!source) {
    try {
      source = audio.createMediaElementSource(element);
    } catch {
      // Another library routed it already: the browser allows one source node for each element.
      return silent();
    }
    source.connect(audio.destination);
    routed.set(element, source);
    const start = () => {
      audible.add(element);
      run();
    };
    const end = () => {
      audible.delete(element);
      settle();
    };
    element.addEventListener("play", start);
    element.addEventListener("pause", end);
    element.addEventListener("ended", end);
    element.addEventListener("emptied", end);
    if (!element.paused) audible.add(element);
  }
  return follow(audio, source);
}
