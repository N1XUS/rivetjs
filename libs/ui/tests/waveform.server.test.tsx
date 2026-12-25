// Server-target suite: `Waveform` and `VoiceVisualizer`: bars, names and states without script.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { VoiceVisualizer } from "../src/components/voice-visualizer/index.ts";
import { Waveform } from "../src/components/waveform/index.ts";

test("waveform SSR: a recording is a slider with its peaks as bars", async () => {
  const html = await renderToString(() => <Waveform peaks={[0.2, 1]} barCount={4} duration={138} defaultValue={42} size="lg" aria-label="Voice note" />);
  assert.match(html, /class="waveform waveform--accent waveform--lg"/);
  assert.match(html, /--waveform-bars:\s*4/);
  assert.match(html, /--waveform-progress:\s*0\.3043/);
  assert.deepEqual(
    [...html.matchAll(/--bar:\s*([\d.]+)/g)].map((match) => match[1]),
    ["0.2", "0.2", "1", "1"],
  );
  assert.match(html, /aria-label="Voice note"[^>]*aria-valuetext="0:42 of 2:18"/);
  assert.equal(html.match(/aria-label=/g)?.length, 1);
});

test("waveform SSR: a live voice is a named image", async () => {
  const html = await renderToString(() => <Waveform variant="live" state="muted" barCount={5} color="current" />);
  assert.match(html, /role="img" aria-label="Muted"/);
  assert.match(html, /data-layout="tone"/);
  assert.doesNotMatch(html, /type="range"/);
  assert.equal(html.match(/waveform__bar"/g)?.length, 5);
});

test("voice-visualizer SSR: bars of the state and one polite text", async () => {
  const html = await renderToString(() => <VoiceVisualizer state="thinking" size="lg" />);
  assert.match(html, /class="voice-visualizer voice-visualizer--default voice-visualizer--lg"/);
  assert.match(html, /role="status"[^>]*>Thinking</);
  assert.match(html, /aria-hidden="true"[^>]*data-slot="voice-visualizer-bars"/);
  assert.equal(html.match(/voice-visualizer__bar"/g)?.length, 5);
  const silent = await renderToString(() => <VoiceVisualizer state="speaking" statusLabel="" isDisabled />);
  assert.match(silent, /data-disabled="true"[^>]*data-state="idle"/);
  assert.match(silent, /role="status"[^>]*><\/span>/);
});

test("waveform SSR: at most 96 bars, few bars are never thinned out, own words for the position", async () => {
  const many = await renderToString(() => <Waveform barCount={400} duration={60} valueText={(time, duration) => `${time} / ${duration}`} />);
  assert.equal(many.match(/waveform__bar"/g)?.length, 96);
  assert.match(many, /aria-valuetext="0 \/ 60"/);
  assert.match(await renderToString(() => <Waveform barCount={24} duration={60} />), /data-density="24"/);
  assert.equal((await renderToString(() => <Waveform variant="live" barCount={120} />)).match(/waveform__bar"/g)?.length, 120);
});
