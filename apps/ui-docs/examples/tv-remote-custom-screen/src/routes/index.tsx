import { signal } from "@rivetjs/reactivity";
import { TvRemote, useTvRemoteScreen } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: Custom screen" };

// #region demo
const SOURCES = ["Television", "Radio", "Aquarium"];

function Menu() {
  const at = signal(0);
  const chosen = signal(0);
  useTvRemoteScreen({
    move(direction) {
      if (direction === "up") at.set(Math.max(0, at() - 1));
      if (direction === "down") at.set(Math.min(SOURCES.length - 1, at() + 1));
    },
    select() {
      chosen.set(at());
      return true;
    },
    home: () => at.set(0),
  });
  return (
    <div id="menu" class="flex h-full flex-col justify-center gap-1 p-4">
      {SOURCES.map((name, index) => (
        <span
          aria-current={at() === index ? "true" : undefined}
          class="rounded-lg px-3 py-1.5 text-white/60 aria-[current=true]:bg-white aria-[current=true]:text-black"
        >
          {name}
        </span>
      ))}
      <span id="playing" class="px-3 pt-2 text-sm text-white/70">
        Playing: {SOURCES[chosen()]}
      </span>
    </div>
  );
}

export function Projector() {
  return (
    <TvRemote id="tv" class="max-w-sm" name="Projector" onHome={() => {}}>
      <TvRemote.Screen>
        <Menu />
      </TvRemote.Screen>
      <TvRemote.Controls />
      <TvRemote.Keys />
    </TvRemote>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Projector />
    </div>
  );
}
