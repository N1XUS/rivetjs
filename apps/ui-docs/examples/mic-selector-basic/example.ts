import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Basic",
  summary: "Mute, level and device list in one control. Demo devices until you choose your own.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { name: ["#mic [data-slot='mic-selector-mute-button']", "Mute microphone"] },
    { click: "#mic [data-slot='mic-selector-mute-button']" },
    { name: ["#mic [data-slot='mic-selector-mute-button']", "Unmute microphone"] },
    { click: "#mic [data-slot='mic-selector-mute-button']" },
    { click: "#mic [data-slot='mic-selector-trigger']" },
    { click: "[data-slot='mic-selector-popover'] [role='option']:nth-of-type(4)" },
    { expect: ["#mic .mic-selector__value", "Yeti Nano"] },
  ],
});
