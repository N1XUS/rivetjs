import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GlowLine: Activity Under a Header",
  summary: "A thin sign of work under a page header: it runs while the page saves, then turns green and goes.",
  tags: ["glow-line", "button", "header"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#bar .glow-line", "data-active", "false"] },
    { click: "#save" },
    { attr: ["#bar .glow-line", "data-status", "thinking"] },
    { expect: ["#saved", "Saving"] },
    { expect: ["#saved", "All changes saved"] },
    { attr: ["#bar .glow-line", "data-status", "success"] },
  ],
});
