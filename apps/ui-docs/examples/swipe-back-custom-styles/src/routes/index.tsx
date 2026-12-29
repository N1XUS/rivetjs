import { signal } from "@rivetjs/reactivity";
import { SwipeBack } from "@rivetjs/ui/swipe-back";

export const head = { title: "SwipeBack: Custom Styles" };

// #region demo
export function Recipe() {
  const isOpen = signal(false);
  return (
    <SwipeBack id="recipe" class="h-full w-full [--swipe-back-dim:var(--color-amber-950)]" startArea={1} isOpen={isOpen()} onBack={() => isOpen.set(false)}>
      <SwipeBack.Under class="bg-amber-100 p-6 text-amber-950">
        <h1 class="mb-4 text-2xl font-semibold">Sunday baking</h1>
        <button type="button" class="w-full cursor-(--cursor-interactive) rounded-2xl bg-white/70 p-4 text-start font-medium" onClick={() => isOpen.set(true)}>
          Plum cake
        </button>
      </SwipeBack.Under>
      <SwipeBack.Page aria-label="Recipe" role="region" class="bg-white text-amber-950">
        <div class="p-3">
          <SwipeBack.Button aria-label="Back to the recipes" class="bg-amber-100 hover:bg-amber-200" />
        </div>
        <div class="px-6">
          <h2 class="mb-3 text-2xl font-semibold">Plum cake</h2>
          <p class="leading-relaxed">A kilo of plums, halved. 45 minutes at 180 degrees, then leave it alone until it is cold.</p>
        </div>
      </SwipeBack.Page>
    </SwipeBack>
  );
}
// #endregion

export default () => (
  <main class="flex h-screen items-center justify-center sm:p-6">
    <div class="h-full w-full overflow-clip sm:max-h-[420px] sm:max-w-sm sm:rounded-3xl sm:border sm:border-border">
      <Recipe />
    </div>
  </main>
);
