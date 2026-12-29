import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RelativeTime: Notifications",
  summary: "A list that ages by itself: add an entry and watch the first line count.",
  tags: ["relative-time", "avatar", "widget", "button"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#list li:nth-child(2) time", "52m ago"] },
    { click: ".button" },
    { expect: ["#list li:first-child", "Marta Koval"] },
    { expect: ["#list li:first-child time", "1s ago"] },
    { expect: ["#list li:first-child time", "2s ago"] },
  ],
});
