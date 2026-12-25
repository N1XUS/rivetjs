// Server-target suite: `AudioPlayer`, `Waveform`, `Transcript`, `VoiceVisualizer` render complete without script.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AudioPlayer } from "../src/components/audio-player/index.ts";
import { Transcript } from "../src/components/transcript/index.ts";

const WORDS = [
  { text: "Hello", start: 0, speaker: "Maya" },
  { text: "there.", start: 0.5 },
  { text: "Hi!", start: 1.2, speaker: "Tom" },
];

test("audio-player SSR: card", async () => {
  const html = await renderToString(() => <AudioPlayer src="/standup.mp3" duration={138} mediaMetadata={{ title: "Standup" }} />);
  assert.match(html, /role="group" aria-label="Standup"/);
  assert.match(html, /class="audio-player audio-player--card"/);
  assert.match(html, /data-status="idle" data-variant="card"/);
  assert.match(html, /<audio[^>]*preload="metadata"[^>]*src="\/standup\.mp3"/);
  assert.doesNotMatch(html, /<audio[^>]*muted/);
  assert.match(html, /aria-label="Play"/);
  assert.match(html, /0:00 \/ 2:18/);
  assert.match(html, /aria-label="1× speed"/);
  assert.match(html, /aria-label="Mute"/);
  assert.match(html, /type="range"[^>]*aria-label="Playback position"[^>]*aria-valuetext="0:00 of 2:18"/);
  assert.match(html, /max="138"/);
  assert.equal(html.match(/class="waveform__bar"/g)?.length, 64);
  assert.doesNotMatch(html, /role="alert"/);
});

test("audio-player SSR: compact shows what is left, muted and short show on the root", async () => {
  const html = await renderToString(() => <AudioPlayer src="/a.wav" duration={6} variant="compact" defaultMuted />);
  assert.match(html, /aria-label="Audio player"/);
  assert.match(html, /data-muted="true"/);
  assert.match(html, /data-short="true"/);
  assert.match(html, /<audio[^>]*muted/);
  assert.match(html, /audio-player-time">0:06</);
  assert.doesNotMatch(html, /audio-player-speed-button/);
});

test("audio-player SSR: custom parts and a transcript inside", async () => {
  const html = await renderToString(() => (
    <AudioPlayer src="/a.wav" duration={3}>
      <AudioPlayer.Meta>
        <AudioPlayer.Title>Standup</AudioPlayer.Title>
        <AudioPlayer.Description>2 people</AudioPlayer.Description>
      </AudioPlayer.Meta>
      <AudioPlayer.Controls>
        <AudioPlayer.PlayButton />
        <AudioPlayer.Time format="elapsed" />
      </AudioPlayer.Controls>
      <Transcript words={WORDS} />
    </AudioPlayer>
  ));
  assert.match(html, /audio-player-title">Standup</);
  assert.match(html, /audio-player-time">0:00</);
  assert.doesNotMatch(html, /type="range"/);
  assert.match(html, /data-interactive="true"/);
  assert.equal(html.match(/data-slot="transcript-turn"/g)?.length, 2);
  assert.match(html, /transcript-speaker">Maya</);
  assert.match(html, /data-start="0\.5"[^>]*>there\.</);
});

test("transcript SSR: without a player or onSeek the words are plain text", async () => {
  const html = await renderToString(() => <Transcript words={WORDS} currentTime={0.7} />);
  assert.doesNotMatch(html, /data-interactive|arrow keys/);
  assert.match(html, /data-started="true"/);
  assert.equal(html.match(/data-spoken/g)?.length, 2, "marked without a script");
  assert.match(html, /data-active[^>]*data-start="0\.5"/);
  assert.doesNotMatch(html, /<button|role="button"/);
});
