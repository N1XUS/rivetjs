import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Spotlight: Looks",
  summary: "Soft, dots, pixels and your own colours. Move the pointer over each card.",
  tags: ["spotlight", "card"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { hover: "#dither" },
    { matches: "#dither .spotlight[data-look=dither] canvas" },
    { hover: "#pixel" },
    { matches: "#pixel .spotlight[data-look=pixel] canvas" },
  ],
});
