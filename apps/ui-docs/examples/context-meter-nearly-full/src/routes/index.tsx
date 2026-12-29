import { signal } from "@rivetjs/reactivity";
import { ContextMeter } from "@rivetjs/ui/context-meter";

export const head = { title: "ContextMeter: Nearly full" };

// #region demo
function NearlyFull() {
  const talk = signal(171_000);
  return (
    <ContextMeter
      defaultOpen
      parts={[
        { id: "talk", name: "Conversation", tokens: talk() },
        { id: "rules", name: "Instructions", tokens: 6_000 },
      ]}
      limit={200_000}
      warnAt={0.8}
      cleanupAt={190_000}
      onCleanup={async () => {
        await new Promise((done) => setTimeout(done, 1200));
        talk.set(24_000);
      }}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-end justify-center p-6 pt-80">
      <NearlyFull />
    </div>
  );
}
