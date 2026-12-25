import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: To a locker, in Ukrainian",
  summary: "An order somebody picks up: other stops, long words, and the time of the address wherever the page is read.",
  tags: ["order-tracker", "button", "card", "i18n"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-order-title]", "Їде до поштомата"] }, { click: "#arrive" }, { expect: ["[data-order-title]", "Можна забирати"] }],
});
