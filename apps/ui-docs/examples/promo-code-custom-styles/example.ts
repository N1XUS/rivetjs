import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Tailwind CSS",
  summary: "Other colours by variable, the rest by class.",
  tags: ["promo-code"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='promo-code-apply']" }, { matches: "[data-slot='promo-code'][data-state=accepted]" }],
});
