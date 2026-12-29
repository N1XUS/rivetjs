import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PullToRefresh: Usage",
  summary: "A list with its own scroll container. Pull it down until the ring is full and let go.",
  tags: ["pull-to-refresh"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#news li", 0, 150] },
    { expect: ["#news [role='status']", "Refreshing"] },
    { expect: ["#news li", "Tram 12 is back on its route"] },
    { expect: ["#news [role='status']", "Updated"] },
    { attr: ["#news", "data-refreshing", null] },
    { press: ["#news button", "Enter"] },
    { expect: ["#news li", "Rain from six in the evening"] },
  ],
});
