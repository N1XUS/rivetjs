import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CopyButton: Usage",
  summary: "The icon button beside a command, and one with a label.",
  tags: ["copy-button"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Copy the command']" },
    { attr: ["[aria-label='Copy the command']", "data-status", "copied"] },
    { expect: ["[role=tooltip]", "Copied"] },
    { click: ".button--secondary" },
    { expect: [".button--secondary", "Copied"] },
    { attr: [".button--secondary", "data-status", null] },
    { expect: [".button--secondary", "Copy link"] },
  ],
});
