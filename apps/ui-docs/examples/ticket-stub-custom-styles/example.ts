import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TicketStub: Tailwind CSS",
  summary: "Other paper, wide holes and square corners, by classes and variables.",
  tags: ["ticket-stub"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-ticket-part]", "Tear here"] }],
});
