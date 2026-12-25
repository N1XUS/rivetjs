import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Permission States",
  summary: "Every status with the words people read and the way out.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#denied", "Microphone access is off"] }, { expect: ["#empty", "No microphone found"] }, { expect: ["#unavailable", "Try again"] }],
});
