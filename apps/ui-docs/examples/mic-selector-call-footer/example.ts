import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Call Controls",
  summary: "Split control in the footer of a call. The list opens upwards.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#mic [data-slot='mic-selector-mute-button']" },
    { expect: ["#me", "Muted"] },
    { click: "#mic [data-slot='mic-selector-trigger']" },
    { attr: ["#mic", "data-open", "true"] },
  ],
});
