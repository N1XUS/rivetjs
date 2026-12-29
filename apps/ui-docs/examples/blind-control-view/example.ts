import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Your picture, a slow motor",
  summary: "A picture behind the slats. Press Closed: an old motor takes its time.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='blind-control-stop']:nth-of-type(3)" }, { expect: ["[data-slot='blind-control-status']", "Closed"] }],
});
