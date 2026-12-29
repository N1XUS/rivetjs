import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GlowLine: Voice",
  summary: "A quiet level display for a recording bar: the line widens and brightens with the voice.",
  tags: ["glow-line", "button", "voice"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#rec-status", "Recording"] },
    { click: "#record" },
    { expect: ["#rec-status", "Paused"] },
    { attr: ["#rec .glow-line", "data-active", "false"] },
  ],
});
