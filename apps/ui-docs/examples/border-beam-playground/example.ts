import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BorderBeam: Playground",
  summary: "Every option on six hosts: a card, an AI composer, a voice input, an avatar, a button and a chip. Each change blends into the next.",
  tags: ["border-beam", "prompt-input", "avatar", "button", "chip", "segment", "slider", "speech-input", "switch"],
  status: "experimental",
  frame: { height: 860, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#stage [data-host=composer] .effect-beam" },
    { attr: ["#stage .effect__canvas", "data-look", "dither"] },
    { click: "#look [role=radio]:nth-of-type(2)" },
    { attr: ["#stage .effect__canvas", "data-look", "pixel"] },
    { click: "#look [role=radio]:nth-of-type(3)" },
    { matches: "#stage .effect-beam__glow:not([data-hidden])" },
    { click: "#host [role=radio]:nth-of-type(4)" },
    { matches: "#stage [data-host=avatar] .effect-beam" },
    { matches: "#stage .effect-beam__glow:not([data-hidden])" },
    { click: "#host [role=radio]:nth-of-type(3)" },
    { matches: "#stage [data-host=voice] .effect-beam" },
    { click: "#stage [data-slot=speech-input-trigger]" },
    { matches: "#stage [data-slot=speech-input-timer]:not([data-hidden])" },
    { click: "#status [role=radio]:nth-of-type(4)" },
    { attr: ["#stage .effect-beam", "data-status", "error"] },
  ],
});
