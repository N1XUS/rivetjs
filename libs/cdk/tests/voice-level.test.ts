// `@rivetjs/cdk/voice` level reading and bars on a fake `AudioContext`: one shared context, suspended at zero readers; one
// source node for each element; streams never stopped; peaks and time format.
import assert from "node:assert/strict";
import { beforeEach, test } from "vitest";
import { Window } from "happy-dom";

const window = new Window({ url: "http://localhost/" });
Object.assign(globalThis, { window, document: window.document, location: window.location });

class Node {
  outputs = new Set<unknown>();
  connect(to: unknown) {
    this.outputs.add(to);
  }
  disconnect(from?: unknown) {
    if (from === undefined) this.outputs.clear();
    else if (!this.outputs.delete(from)) throw new Error("InvalidAccessError");
  }
}
class Analyser extends Node {
  fftSize = 2048;
  get frequencyBinCount() {
    return this.fftSize / 2;
  }
  getByteTimeDomainData(out: Uint8Array) {
    for (let i = 0; i < out.length; i++) out[i] = i % 2 ? 128 + loudness : 128 - loudness;
  }
  getByteFrequencyData(out: Uint8Array) {
    out.fill(0);
    // 200 Hz: the lowest band.
    out[Math.round(200 / (48_000 / this.fftSize))] = 255;
  }
}
let loudness = 0;
const contexts: Context[] = [];
class Context {
  state = "suspended";
  sampleRate = 48_000;
  destination = new Node();
  elementSources = 0;
  sources: Node[] = [];
  constructor() {
    contexts.push(this);
  }
  async resume() {
    this.state = "running";
  }
  async suspend() {
    this.state = "suspended";
  }
  createAnalyser() {
    return new Analyser();
  }
  createMediaStreamSource() {
    const node = new Node();
    this.sources.push(node);
    return node;
  }
  createMediaElementSource() {
    this.elementSources++;
    const node = new Node();
    this.sources.push(node);
    return node;
  }
}
Object.assign(globalThis, { AudioContext: Context });

const { followElement, followStream, formatDuration, fitPeaks, peaksOf, voiceBarAt } = await import("../voice/index.ts");

const track = { stopped: false, stop: () => (track.stopped = true) };
const stream = { getAudioTracks: () => [track] } as unknown as MediaStream;
const audio = (src = "/a.mp3") => {
  const element = window.document.createElement("audio") as unknown as HTMLAudioElement;
  element.src = src;
  return element;
};

beforeEach(() => {
  loudness = 0;
});

test("two readers share one context; it is suspended when the last one stops", () => {
  const a = followStream(stream);
  const b = followStream(stream);
  assert.equal(contexts.length, 1);
  assert.equal(contexts[0]!.state, "running");
  a.stop();
  a.stop();
  assert.equal(contexts[0]!.state, "running");
  b.stop();
  assert.equal(contexts[0]!.state, "suspended");
  assert.equal(track.stopped, false, "the caller's stream keeps running");
  assert.ok(contexts[0]!.sources.every((source) => source.outputs.size === 0));
});

test("a reader that stops while the context is still starting leaves it suspended", async () => {
  const context = contexts[0]!;
  const { resume, suspend } = context;
  // As in a browser: both take a while, one after the other.
  let turn = Promise.resolve();
  context.resume = () => (turn = turn.then(() => void (context.state = "running")));
  context.suspend = () => (turn = turn.then(() => void (context.state = "suspended")));
  followStream(stream).stop();
  await turn;
  assert.equal(context.state, "suspended");
  Object.assign(context, { resume, suspend });
});

test("silence reads 0, a loud voice near 1, bands follow the tone; a stopped reader reads 0", () => {
  const input = followStream(stream);
  assert.equal(input.read().level, 0);
  loudness = 60;
  const loud = input.read();
  assert.ok(loud.level > 0.9 && loud.level <= 1, String(loud.level));
  assert.equal(loud.bands.length, 5);
  assert.ok(loud.bands[0]! > 0);
  assert.deepEqual(loud.bands.slice(1), [0, 0, 0, 0]);
  input.stop();
  assert.equal(input.read().level, 0);
});

test("a stream without an audio track reads flat and opens nothing", () => {
  const before = contexts.length;
  const input = followStream({ getAudioTracks: () => [] } as unknown as MediaStream);
  assert.deepEqual(input.read().bands, [0, 0, 0, 0, 0]);
  input.stop();
  assert.equal(contexts.length, before);
});

test("an element is routed once for its life, and is still heard after the last reader stops", () => {
  const element = audio();
  const context = contexts[0]!;
  const made = context.elementSources;
  followElement(element).stop();
  const again = followElement(element);
  assert.equal(context.elementSources, made + 1);
  const source = context.sources.at(-1)!;
  assert.ok(source.outputs.has(context.destination));
  again.stop();
  assert.deepEqual([...source.outputs], [context.destination]);
  assert.equal(context.state, "suspended");
  // Playing without a reader: the sound goes through the context, so it has to run.
  element.dispatchEvent(new window.Event("play") as unknown as Event);
  assert.equal(context.state, "running");
  element.dispatchEvent(new window.Event("pause") as unknown as Event);
  assert.equal(context.state, "suspended");
});

test("a file from another origin is left alone unless the element asks for CORS", () => {
  const context = contexts[0]!;
  const made = context.elementSources;
  followElement(audio("https://cdn.test/a.mp3")).stop();
  assert.equal(context.elementSources, made, "routing it would mute it");
  const allowed = audio("https://cdn.test/a.mp3");
  allowed.crossOrigin = "anonymous";
  followElement(allowed).stop();
  assert.equal(context.elementSources, made + 1);
});

test("formatDuration", () => {
  assert.deepEqual([0, 5.9, 42, 725, 3738, NaN, Infinity, -3].map(formatDuration), ["0:00", "0:05", "0:42", "12:05", "1:02:18", "0:00", "0:00", "0:00"]);
});

test("peaksOf: loudness of equal parts, scaled to the loudest", () => {
  const quiet = new Float32Array(100).fill(0.1);
  const loud = new Float32Array(100).fill(0.4);
  const recording = new Float32Array(200);
  recording.set(quiet);
  recording.set(loud, 100);
  assert.deepEqual(peaksOf([recording], 2), [0.25, 1]);
  assert.deepEqual(peaksOf([new Float32Array(10)], 2), [0, 0], "silence stays 0");
  assert.equal(peaksOf([new Float32Array(3).fill(1)], 8).length, 8, "more parts than samples");
});

test("fitPeaks: averages down, repeats up, clamps", () => {
  assert.deepEqual(fitPeaks([0, 1, 0.5, 0.5], 2), [0.5, 0.5]);
  assert.deepEqual(fitPeaks([0.2, 1.4], 4), [0.2, 0.2, 1, 1]);
  assert.equal(fitPeaks(undefined, 4), undefined);
  assert.equal(fitPeaks([], 4), undefined);
});

test("voiceBarAt: every state has a still picture inside 0-1", () => {
  for (const state of ["idle", "connecting", "listening", "thinking", "speaking", "muted"] as const)
    for (const count of [1, 5, 40])
      for (let i = 0; i < count; i++) {
        const { height, light } = voiceBarAt(state, i, count);
        assert.ok(height > 0 && height <= 1 && light > 0 && light <= 1, `${state} ${i}/${count}`);
      }
});
