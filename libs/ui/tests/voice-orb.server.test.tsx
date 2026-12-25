// Server-target suite: VoiceOrb is a named image; its name and size are in the first markup.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { VoiceOrb } from "../src/components/voice-orb/index.ts";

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
