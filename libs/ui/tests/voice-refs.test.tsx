// `ref` of the roots that keep a ref of their own: the app's function runs and the app's `ref()` is filled (audit row S2 of the voice set).
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { ref } = await import("@rivetjs/runtime/dom");
const { Aurora } = await import("../src/components/aurora/index.ts");
const { AudioPlayer } = await import("../src/components/audio-player/index.ts");
const { BarList } = await import("../src/components/bar-list/index.ts");
const { CopyButton } = await import("../src/components/copy-button/index.ts");
const { DotMatrix } = await import("../src/components/dot-matrix/index.ts");
const { GeneratingFrame } = await import("../src/components/generating-frame/index.ts");
const { GlowLine } = await import("../src/components/glow-line/index.ts");
const { MicSelector } = await import("../src/components/mic-selector/index.ts");
const { SpeechInput } = await import("../src/components/speech-input/index.ts");
const { Spotlight } = await import("../src/components/spotlight/index.ts");
const { TextSwap } = await import("../src/components/text-swap/index.ts");
const { Transcript } = await import("../src/components/transcript/index.ts");
const { TypingPresence } = await import("../src/components/typing-presence/index.ts");
const { Veil } = await import("../src/components/veil/index.ts");
const { VoiceVisualizer } = await import("../src/components/voice-visualizer/index.ts");
const { Waveform } = await import("../src/components/waveform/index.ts");

let view: { unmount(): void } | undefined;
afterEach(() => {
  view?.unmount();
  view = undefined;
});

const ITEMS = [{ label: "Docs", value: 12 }];
const cases: Record<string, (ref: never) => unknown> = {
  aurora: (ref) => <Aurora ref={ref} />,
  "audio-player": (ref) => <AudioPlayer src="/a.mp3" ref={ref} />,
  "bar-list": (ref) => <BarList items={ITEMS} ref={ref} />,
  "copy-button": (ref) => <CopyButton text="x" ref={ref} />,
  "dot-matrix": (ref) => <DotMatrix ref={ref} />,
  "generating-frame": (ref) => <GeneratingFrame ref={ref} />,
  "glow-line": (ref) => <GlowLine ref={ref} />,
  "mic-selector": (ref) => <MicSelector ref={ref} />,
  "speech-input": (ref) => <SpeechInput onTranscribe={() => ""} ref={ref} />,
  spotlight: (ref) => <Spotlight ref={ref} />,
  "text-swap": (ref) => <TextSwap ref={ref}>Copy</TextSwap>,
  transcript: (ref) => <Transcript words={[{ text: "Hi", start: 0 }]} ref={ref} />,
  "typing-presence": (ref) => <TypingPresence ref={ref}>Hi</TypingPresence>,
  veil: (ref) => <Veil ref={ref} />,
  "voice-visualizer": (ref) => <VoiceVisualizer ref={ref} />,
  "voice-visualizer-bars": (ref) => (
    <VoiceVisualizer>
      <VoiceVisualizer.Bars ref={ref} />
    </VoiceVisualizer>
  ),
  waveform: (ref) => <Waveform ref={ref} />,
  "waveform-bars": (ref) => (
    <Waveform variant="live">
      <Waveform.Bars ref={ref} />
    </Waveform>
  ),
};

for (const [slot, jsx] of Object.entries(cases))
  test(`${slot}: ref`, () => {
    const got: HTMLElement[] = [];
    view = render((() => jsx(((element: HTMLElement) => void got.push(element)) as never)) as never) as { unmount(): void };
    assert.deepEqual(
      got.map((element) => element.dataset.slot),
      [slot],
      "a function is called once",
    );
    view.unmount();
    const box = ref<HTMLElement>();
    view = render((() => jsx(box as never)) as never) as { unmount(): void };
    assert.equal(box()?.dataset.slot, slot, "a ref() is filled");
  });
