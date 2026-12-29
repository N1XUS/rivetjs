import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Custom Error",
  summary: "A link in the text and two ways on. The focus goes to `RetryButton`.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=audio-player-error]", "Download"] }, { matches: "[data-slot=audio-player-retry-button]" }],
});
