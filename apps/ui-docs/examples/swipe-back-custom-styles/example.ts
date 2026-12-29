import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeBack: Custom Styles",
  summary: "A page with round corners over a coloured one, and a lighter shade between them.",
  tags: ["swipe-back"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#recipe button:has-text('Plum cake')" },
    { attr: ["#recipe", "data-open", ""] },
    { swipe: ["#recipe h2", 240, 0] },
    { attr: ["#recipe", "data-open", null] },
  ],
});
