import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BorderBeam: Status",
  summary: "The beam runs while the import runs. The result tints it green or red, then the light fades.",
  tags: ["border-beam", "card", "button", "spinner"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#import-status", "contacts.csv is ready to import."] },
    { click: "#import-fail" },
    { expect: ["#import-status", "Importing 1,284 contacts…"] },
    { expect: ["#import-status", "Row 212 has no email address. Nothing was imported."] },
    { attr: ["#import .effect-beam", "data-status", "error"] },
    { click: "#import-run" },
    { expect: ["#import-status", "1,284 contacts imported."] },
    { attr: ["#import .effect-beam", "data-status", "success"] },
  ],
});
