import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Disabled",
  summary: "Nothing can be typed, and an accepted code cannot be taken away.",
  tags: ["promo-code"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#empty", "data-disabled", "true"] }, { matches: "#used [data-slot='promo-code-remove']:disabled" }],
});
