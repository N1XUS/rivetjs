import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CollapsibleHeader: Custom Styles",
  summary: "A taller cover with a video or a picture. Title and avatar find their way from any height.",
  tags: ["collapsible-header"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [{ wheel: ["#route", 500] }, { attr: ["#route header", "data-folded", ""] }],
});
