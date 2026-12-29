import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: Languages",
  summary: "Every word of the line is yours, the spoken ones too.",
  tags: ["scene-button", "device"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#status", "Alle Geräte sind da"] }, { click: "#night" }, { expect: ["#status [role='status']", "Gute Nacht läuft"] }],
});
