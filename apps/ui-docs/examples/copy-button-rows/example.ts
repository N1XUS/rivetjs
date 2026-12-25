import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CopyButton: Copy rows",
  summary: "An API key, a command and a row whose copy always fails, to see how a refusal looks.",
  tags: ["copy-button", "input-group", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Copy: Test API key']" },
    { attr: ["[aria-label='Copy: Test API key']", "data-status", "copied"] },
    { click: "[aria-label='Copy: A copy that fails']" },
    { attr: ["[aria-label='Copy: A copy that fails']", "data-status", "refused"] },
    { expect: ["[role=tooltip]", "Couldn’t copy, text selected"] },
    { attr: ["[aria-label='Copy: A copy that fails']", "data-status", null] },
  ],
});
