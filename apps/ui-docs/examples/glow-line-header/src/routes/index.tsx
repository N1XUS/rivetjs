import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { GlowLine } from "@rivetjs/ui/glow-line";

export const head = { title: "GlowLine: Activity Under a Header" };

// #region demo
function PageHeader() {
  const state = signal<"idle" | "saving" | "saved">("idle");
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  const save = () => {
    state.set("saving");
    clearTimeout(timer);
    // Stands in for your request.
    timer = setTimeout(() => state.set("saved"), 2200);
  };
  return (
    <div class="w-full">
      <header id="bar" class="flex flex-wrap items-center gap-3 border-b border-separator bg-surface px-6 py-3">
        <GlowLine isActive={state() !== "idle"} status={state() === "saved" ? "success" : "thinking"} />
        <h1 class="me-auto text-base font-semibold">Autumn catalogue</h1>
        <p id="saved" role="status" class="text-sm text-muted">
          {state() === "saving" ? "Saving" : state() === "saved" ? "All changes saved" : "2 unsaved changes"}
        </p>
        <Button id="save" size="sm" isDisabled={state() === "saving"} onPress={save}>
          Save
        </Button>
      </header>
      <main class="mx-auto grid max-w-xl gap-3 p-6 text-sm leading-6">
        <h2 class="text-lg font-semibold">Wool blankets</h2>
        <p>Woven in Porto from recycled wool. Each blanket is 130 by 180 centimetres and comes in four colours.</p>
        <p>Orders placed before noon leave the warehouse the same day.</p>
      </main>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="min-h-dvh">
      <PageHeader />
    </div>
  );
}
