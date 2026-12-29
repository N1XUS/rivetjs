import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SplitBill: Guests",
  summary: "People come and go. Somebody new joins with a press, and nobody else loses their part.",
  tags: ["split-bill", "button"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#add" },
    { matches: "[data-split-person=kai][aria-pressed=false]" },
    { click: "[data-split-person=kai]" },
    { expect: ["[data-split-person=kai]", "$20.00"] },
    { click: "#remove" },
    { expect: ["[data-split-person=you]", "$30.00"] },
  ],
});
