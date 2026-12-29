import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Other Languages",
  summary: "Every word is yours, spoken ones too. The Hebrew lock reads from right to left.",
  tags: ["door-lock", "i18n"],
  status: "experimental",
  frame: { height: 250 },
  show: ["src/routes/index.tsx", "src/words.ts"],
  test: [
    { expect: ["#uk [data-slot='door-lock-hint']", "Утримуйте, щоб відімкнути"] },
    { expect: ["#he [data-slot='door-lock-hint']", "הקישו לנעילה"] },
    { press: ["#uk button", "Enter"] },
    { expect: ["#uk [data-slot='door-lock-hint']", "Натисніть ще раз"] },
    { name: ["#uk button", "Вхідні двері: Натисніть ще раз"] },
  ],
});
