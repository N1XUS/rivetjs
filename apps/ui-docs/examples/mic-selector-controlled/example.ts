import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Controlled",
  summary: "The app holds the microphone and the open list. The line below hears of every change.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#pick" },
    { expect: ["#mic [data-slot='mic-selector-trigger']", "Yeti Nano"] },
    { click: "#mic [data-slot='mic-selector-mute-button']" },
    { expect: ["#log", "Sound on"] },
  ],
});
