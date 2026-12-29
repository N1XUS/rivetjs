import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Controlled",
  summary: "The app holds both numbers. The Glare button shuts the slats and leaves the blind where it is.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 560, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#glare" },
    { expect: ["#said", "50% open, slats 100% shut"] },
    { click: "[data-slot='blind-control-stop']:nth-of-type(1)" },
    { expect: ["#said", "100% open, slats 100% shut"] },
  ],
});
