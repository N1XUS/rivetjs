import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BarList: Press a Row",
  summary: "A row with `onPress` is a button. `linkProps` opens a link in a new tab.",
  tags: ["bar-list"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot=bar-list-row] >> text=Poland" }, { expect: ["#shown", "Poland"] }],
});
