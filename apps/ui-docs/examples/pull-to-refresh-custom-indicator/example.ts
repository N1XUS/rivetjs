import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PullToRefresh: Custom Indicator",
  summary: "Words in place of the ring. The empty list has a button that does the same as a pull.",
  tags: ["pull-to-refresh", "button"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#post button:has-text('Look again')" },
    { attr: ["#post", "data-refreshing", ""] },
    { expect: ["#post [data-slot='pull-to-refresh-indicator']", "Asking the post office"] },
    { attr: ["#post", "data-refreshing", null] },
    { expect: ["#post", "Parcel from Lund"] },
  ],
});
