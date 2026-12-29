// SSR: SpeechInput is complete markup at rest: one visible button and a hint, every other part hidden, no waveform.
import { expect, test } from "vitest";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { SpeechInput } from "../src/components/speech-input/index.ts";

const onTranscribe = () => "";
/** The opening tag of a part. */
const tag = (html: string, part: string) => html.match(new RegExp(`<[a-z]+[^>]*data-slot="speech-input-${part}"[^>]*>`))?.[0] ?? "";

test("capsule at rest", async () => {
  const html = await renderToString(() => <SpeechInput class="mine" onTranscribe={onTranscribe} />);
  expect(html).toContain("speech-input speech-input--capsule mine");
  expect(html).toContain('data-status="idle"');
  expect(html).toContain("Press the mic and speak");
  expect(tag(html, "trigger")).toContain('aria-label="Dictate"');
  expect(tag(html, "trigger")).not.toContain("data-hidden");
  for (const part of ["cancel-button", "confirm-button", "retry-button", "timer"]) expect(tag(html, part)).toContain('data-hidden="true"');
  expect(html).not.toContain("waveform");
  expect(html).toContain('role="status"');
});

test("composer keeps its hint to itself", async () => {
  const html = await renderToString(() => <SpeechInput variant="composer" onTranscribe={onTranscribe} />);
  expect(html).toContain("speech-input--composer");
  expect(tag(html, "label")).toContain('data-hidden="true"');
});

test("hold, shortcut, own words", async () => {
  const html = await renderToString(() => <SpeechInput mode="hold" shortcut="mod+shift+d" labels={{ dictate: "Diktieren" }} onTranscribe={onTranscribe} />);
  expect(html).toContain('data-mode="hold"');
  expect(html).toContain("Hold the mic and speak");
  expect(tag(html, "trigger")).toContain('aria-label="Diktieren"');
  expect(html).toContain('aria-keyshortcuts="Meta+Shift+D Control+Shift+D"');
});

test("a status from outside renders on the server", async () => {
  const html = await renderToString(() => <SpeechInput status="denied" onTranscribe={onTranscribe} />);
  expect(html).toContain("Microphone access is off");
  expect(tag(html, "retry-button")).not.toContain("data-hidden");
});

test("own pieces are in the first picture, the bar says its layout", async () => {
  const html = await renderToString(() => (
    <SpeechInput onTranscribe={onTranscribe}>
      <SpeechInput.Bar layout="free">
        <SpeechInput.Label>{(speech) => <b>{speech.defaultChildren()}</b>}</SpeechInput.Label>
        <SpeechInput.Trigger>
          <i>own</i>
        </SpeechInput.Trigger>
      </SpeechInput.Bar>
    </SpeechInput>
  ));
  const text = html.replace(/<!--.*?-->/g, "");
  expect(text).toContain("<b>Press the mic and speak</b>");
  expect(tag(html, "bar")).toContain('data-layout="free"');
  expect(text.indexOf("own")).toBeGreaterThan(text.indexOf("Press the mic"));
  expect(await renderToString(() => <SpeechInput onTranscribe={onTranscribe} />)).not.toContain("data-layout");
});
