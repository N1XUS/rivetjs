import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatMessage: Voice messages",
  summary: "A conversation by voice: a slim player in each bubble and the spoken words under it. One plays at a time.",
  tags: ["chat-message", "audio-player", "chat-message-actions"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#question", "Which train gets me to Porto before noon?"] },
    { click: "#question [data-slot=audio-player-play-button]" },
    { attr: ["#question [data-slot=audio-player]", "data-status", "playing"] },
    { click: "#answer [data-slot=audio-player-play-button]" },
    { attr: ["#answer [data-slot=audio-player]", "data-status", "playing"] },
    { press: ["#answer [data-slot=waveform-input]", "End"] },
    { attr: ["#answer [data-slot=audio-player]", "data-status", "ended"] },
  ],
});
