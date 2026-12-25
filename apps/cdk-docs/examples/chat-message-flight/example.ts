import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Message flight",
  summary: "The text you send leaves the field and flies to its place in the conversation, which moves up to make room.",
  tags: ["chat", "motion"],
  status: "experimental",
  frame: { height: "sm" },
  show: ["src/routes/index.tsx", "src/styles.css"],
  test: [
    { fill: ["#message", "On my way"] },
    { press: ["#message", "Enter"] },
    { expect: ["#messages", "On my way"] },
    { absent: "[data-flight]" },
    { absent: "#messages p[style*=opacity]" },
  ],
});
