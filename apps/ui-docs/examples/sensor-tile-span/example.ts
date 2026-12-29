import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Six hours",
  summary: "`span` is how far the tile goes back, `onScrub` says where somebody reads.",
  tags: ["sensor-tile"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#moment", "Now"] },
    { press: ["#freezer input", "Home"] },
    { expect: ["#moment", "6.0 hours ago"] },
    { press: ["#freezer input", "Escape"] },
    { expect: ["#moment", "Now"] },
  ],
});
