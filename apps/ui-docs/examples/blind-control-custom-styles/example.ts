import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Custom styles",
  summary: "Wooden slats and an evening outside: variables on the block, classes on the parts.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='blind-control-stop']:nth-of-type(3)" }, { expect: ["[data-slot='blind-control-status']", "Closed"] }],
});
