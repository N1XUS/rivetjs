import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightPad: Custom Styles",
  summary: "A lower field with sharper corners and square ready lights.",
  tags: ["light-pad", "styling"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#styled [role='option']:nth-of-type(2)" }, { attr: ["#styled [role='option']:nth-of-type(2)", "aria-selected", "true"] }],
});
