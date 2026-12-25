import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Languages",
  summary: "Every word is yours. The times of the timer follow the locale.",
  tags: ["device-tile", "i18n"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#coffee [data-device-expand]" },
    { expect: ["#coffee", "15 хв"] },
    { click: "#coffee [data-slot='device-tile-timer'] button:nth-child(1)" },
    { expect: ["#coffee", "Вимкнеться сама"] },
    { click: "#coffee [data-device-close]" },
    { attr: ["#coffee [data-device-expand]", "aria-expanded", "false"] },
  ],
});
