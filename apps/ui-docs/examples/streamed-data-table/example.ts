import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Streamed data: Table",
  summary: "Rows of a CSV answer, one after another.",
  tags: ["streamed-data", "table"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx", "src/ask.ts"],
  test: [{ click: "text=List the guests" }, { expect: ["table, [role=grid]", "Novak, Luka"] }, { expect: ["table, [role=grid]", "€312"] }],
});
