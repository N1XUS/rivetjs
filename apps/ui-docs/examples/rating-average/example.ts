import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Rating: Your Vote and the Average",
  summary: "Your stars fill one after the other; the average and the number of reviews follow.",
  tags: ["rating"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#vote [data-slot=rating-item]:nth-child(2)" }, { expect: ["#average", "4.4"] }, { expect: ["#count", "9 reviews"] }],
});
