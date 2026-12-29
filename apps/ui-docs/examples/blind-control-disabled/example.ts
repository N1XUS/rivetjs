import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Disabled",
  summary: "The wind is too strong: the rail, the slats and every button stand still.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 480, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#blind", "data-disabled", "true"] },
    { click: "#calm" },
    { click: "[data-slot='blind-control-stop']:nth-of-type(3)" },
    { expect: ["[data-slot='blind-control-status']", "Closed"] },
  ],
});
