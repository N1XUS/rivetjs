import { WaveTransition } from "@rivetjs/ui/wave-transition";
import pineImage from "../assets/cover-pine.jpg?image";

export const head = { title: "WaveTransition: Press anywhere" };

// #region demo
const STOPS = [
  ["08:30", "Car park at the lower bridge"],
  ["10:15", "Spring, last water on the way"],
  ["12:00", "Ridge, lunch if the wind allows"],
  ["15:20", "Back at the bridge"],
];

function HikeCard() {
  return (
    <WaveTransition id="hike" class="h-96 w-80" palette="ocean" trigger="content" triggerLabel="Show the route">
      <WaveTransition.Content>
        <WaveTransition.From class="flex flex-col justify-end p-6 text-white">
          <img src={pineImage.src} alt="" />
          <div class="absolute -inset-7 -z-1 bg-linear-to-t from-black/70 to-transparent to-60%" />
          <h2 class="text-2xl font-medium tracking-tight">Pine Ridge loop</h2>
          <p class="text-sm">14 km, about 7 hours. Press for the route.</p>
        </WaveTransition.From>
        <WaveTransition.To class="flex flex-col justify-center gap-4 p-6">
          <h2 class="text-xl font-medium">Pine Ridge loop</h2>
          <ol class="grid gap-3 text-sm">
            {STOPS.map(([time, place]) => (
              <li class="flex gap-4">
                <span class="w-10 shrink-0 text-muted tabular-nums">{time}</span>
                <span>{place}</span>
              </li>
            ))}
          </ol>
        </WaveTransition.To>
      </WaveTransition.Content>
    </WaveTransition>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <HikeCard />
    </div>
  );
}
