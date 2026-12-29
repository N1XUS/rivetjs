import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Persisted sizes",
  summary: "Widths and open panels are kept in cookies; rememberedLayoutScript() in the head puts them back before the first picture, on static pages too.",
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-shell-edge=menu]", "End"] }, { attr: ["[data-shell-edge=menu]", "aria-valuenow", "340"] }],
});
