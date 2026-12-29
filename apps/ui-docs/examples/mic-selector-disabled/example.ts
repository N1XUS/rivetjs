import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Disabled",
  summary: "Nothing opens and nothing mutes. The picked microphone can still be read.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 140 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#mic [data-slot='mic-selector-trigger']:disabled" }, { matches: "#mic [data-slot='mic-selector-mute-button']:disabled" }],
});
