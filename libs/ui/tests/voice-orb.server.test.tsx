// Server-target suite: VoiceOrb is a named image; its name and size are in the first markup.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { VoiceOrb } from "../src/components/voice-orb/index.ts";
import { VoiceVisualizer } from "../src/components/voice-visualizer/index.ts";

test("voice orb SSR: every state has a name", async () => {
  const names = {
    idle: "Assistant is ready",
    listening: "Assistant is listening",
    thinking: "Assistant is thinking",
    speaking: "Assistant is speaking",
    ended: "Call ended",
  } as const;
  for (const [state, name] of Object.entries(names)) {
    const html = await renderToString(() => <VoiceOrb state={state as keyof typeof names} />);
    assert.match(html, /role="img"/);
    assert.ok(html.includes(`aria-label="${name}"`), html);
    assert.ok(html.includes(`data-state="${state}"`), html);
  }
});

test("voice orb SSR: idle by default, own label, size variable next to own styles", async () => {
  assert.match(await renderToString(() => <VoiceOrb />), /data-state="idle"/);
  const html = await renderToString(() => <VoiceOrb label="Support agent" size={96} style={{ margin: "4px" }} />);
  assert.match(html, /aria-label="Support agent"/);
  assert.match(html, /--voice-orb-size:\s*96px/);
  assert.match(html, /margin:\s*4px/);
});

test("voice-orb SSR: aria-label names it too", async () => {
  assert.match(await renderToString(() => <VoiceOrb aria-label="Дзвінок" />), /aria-label="Дзвінок"/);
});

test("voice orb and visualizer SSR: the states in another language, what is missing stays English", async () => {
  const labels = { speaking: "Асистент говорить" };
  assert.match(await renderToString(() => <VoiceOrb state="speaking" labels={labels} />), /aria-label="Асистент говорить"/);
  assert.match(await renderToString(() => <VoiceOrb state="ended" labels={labels} />), /aria-label="Call ended"/);
  const html = await renderToString(() => <VoiceVisualizer state="speaking" labels={{ speaking: "Говорить" }} />);
  assert.match(html, /Говорить/);
  assert.doesNotMatch(html, /Speaking/);
});

test("voice orb SSR: the name of a shape for styles, a drawing of the app is custom", async () => {
  assert.match(await renderToString(() => <VoiceOrb shape="heart" />), /data-shape="heart"/);
  assert.match(await renderToString(() => <VoiceOrb shape="M0 0L10 10" />), /data-shape="custom"/);
  assert.doesNotMatch(await renderToString(() => <VoiceOrb />), /data-shape/);
});
