import { ChatSources } from "@rivetjs/ui/chat-source";

export const head = { title: "ChatSource: Grouped" };

// #region demo
const SOURCES = [
  { href: "https://split-port.example/timetable", title: "Split port timetable", description: "Departures for this week, changed this morning." },
  { href: "https://jadrolinija.example/fares", title: "Jadrolinija", description: "Fares for people, bikes and cars." },
  { href: "https://vis.example/town", title: "Vis town guide", description: "Where the bus waits for the ferry." },
  { href: "https://wind.example/adriatic", title: "Wind at sea", description: "Bura from Friday, up to 60 km/h." },
];

export function Grouped() {
  return (
    <div class="flex w-80 flex-col gap-2">
      <p class="text-sm leading-6">Two ferries go each day, at 9:00 and 14:30. On Friday the wind may stop the second one.</p>
      <ChatSources sources={SOURCES} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 pt-12 [:where(&>*)]:max-w-full">
      <Grouped />
    </div>
  );
}
