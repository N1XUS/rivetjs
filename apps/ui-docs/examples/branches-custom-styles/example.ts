import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Tailwind CSS",
  summary: "Own colours for the lines, a smaller text, square names.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-branches-name=photos]" }],
});
