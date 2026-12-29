import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Aside: Your own content",
  summary: "Tabs across the whole panel in place of our room around the content.",
  tags: ["aside", "app-layout", "customization"],
  status: "experimental",
  frame: { height: 460, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#asp", "Launch page"] }, { click: "#asp [role=tab]:nth-of-type(2)" }, { expect: ["#asp", "Moved to review"] }],
});
