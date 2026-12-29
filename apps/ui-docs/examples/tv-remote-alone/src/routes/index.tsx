import { signal } from "@rivetjs/reactivity";
import { TvRemote } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: Only the remote" };

// #region demo
export function Bedroom() {
  const sent = signal("");
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <TvRemote
        id="bedroom-tv"
        name="Bedroom TV"
        onMove={(direction, steps) => sent.set(steps > 1 ? `${direction}, ${steps} times` : direction)}
        onSelect={() => sent.set("OK")}
        onBack={() => sent.set("back")}
        onHome={() => sent.set("home")}
      />
      <p id="sent" class="min-h-5 text-sm text-muted">
        {sent() && `Sent to the TV: ${sent()}`}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bedroom />
    </div>
  );
}
