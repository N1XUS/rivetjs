import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Checkpoint: Controlled",
  summary: "A signal of the app holds the state: the field below the messages says where the next one goes.",
  tags: ["checkpoint"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot=checkpoint-action]" }, { expect: ["#next", "goes on from 14:02"] }],
});
