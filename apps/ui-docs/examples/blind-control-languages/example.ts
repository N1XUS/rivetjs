import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Languages",
  summary: "Every word is a label, the numbers follow the locale. Here in German.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='blind-control-stops']", "Halb"] },
    { click: "[data-slot='blind-control-stop']:nth-of-type(2)" },
    { expect: ["[data-slot='blind-control-status']", "50\u00a0% offen"] },
  ],
});
