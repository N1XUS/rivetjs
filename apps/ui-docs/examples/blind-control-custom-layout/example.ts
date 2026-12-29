import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Custom layout",
  summary: "The words stand above the window. Below it, a slider of the app turns the slats.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#shut" },
    { expect: ["#light", "20% of the light"] },
    { click: "[data-slot='blind-control-stop']:nth-of-type(1)" },
    { expect: ["#light", "100% of the light"] },
  ],
});
