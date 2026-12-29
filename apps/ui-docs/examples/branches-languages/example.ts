import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Languages",
  summary: "Every word in Arabic. The graph stands on the right, names of branches keep their direction.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 470, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=branches-side-button]", "تحديث الفرع"] },
    { click: "[data-branches-rows] [data-branches-name=main]" },
    { expect: ["[data-slot=branches-side-button]", "فرع جديد"] },
  ],
});
