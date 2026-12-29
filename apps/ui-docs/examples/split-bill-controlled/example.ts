import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SplitBill: Controlled",
  summary: "A signal holds the parts. The buttons write to it, and the text reads it.",
  tags: ["split-bill", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#treat" }, { expect: ["#owed", "You pay $60.00"] }, { expect: ["[data-split-person=you]", "$60.00"] }],
});
