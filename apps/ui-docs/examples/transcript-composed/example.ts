import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Transcript: Your own player",
  summary: "Turns and words written by hand, with the time from a slider.",
  tags: ["transcript", "slider", "avatar"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["input[type=range]", "End"] },
    { expect: ["[data-word][data-active]", "Friday."] },
    { click: "[data-slot=transcript-word] >> text=Sofia," },
    { attr: ["input[type=range]", "value", "0"] },
    { click: "[data-slot=transcript-word] >> text=Friday" },
    { matches: "[data-word][data-spoken]" },
  ],
});
