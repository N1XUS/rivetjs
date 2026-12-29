import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SplitBill: Usage",
  summary: "Drag a line between two people, or press somebody who does not pay.",
  tags: ["split-bill"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-split-person=you]", "$20.00"] }, { click: "[data-split-person=noor]" }, { expect: ["[data-split-person=you]", "$30.00"] }],
});
