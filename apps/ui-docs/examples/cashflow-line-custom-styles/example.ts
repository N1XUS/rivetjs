import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CashflowLine: Tailwind CSS",
  summary: "Classes on the parts, variables on the root.",
  tags: ["cashflow-line"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: ".cashflow-line" }],
});
