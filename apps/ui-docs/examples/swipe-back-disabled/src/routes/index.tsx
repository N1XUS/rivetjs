import { signal } from "@rivetjs/reactivity";
import { SwipeBack } from "@rivetjs/ui/swipe-back";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "SwipeBack: Disabled" };

// #region demo
export function Draft() {
  const isOpen = signal(true);
  return (
    <SwipeBack id="draft" class="h-full w-full" isOpen={isOpen()} onBack={() => isOpen.set(false)} isDisabled>
      <SwipeBack.Under class="p-6">
        <h1 class="mb-4 text-2xl font-semibold">Letters</h1>
        <Button variant="secondary" onPress={() => isOpen.set(true)}>
          To the landlord
        </Button>
      </SwipeBack.Under>
      <SwipeBack.Page aria-label="Letter" role="region" class="p-1.5">
        <SwipeBack.Button aria-label="Back to the letters" />
        <div class="px-4.5 pt-1.5">
          <h2 class="mb-3 text-2xl font-semibold">To the landlord</h2>
          <p class="leading-relaxed">The heating in the hall has been cold since Tuesday. Could someone look at it before the weekend?</p>
        </div>
      </SwipeBack.Page>
    </SwipeBack>
  );
}
// #endregion

export default () => (
  <main class="flex h-screen items-center justify-center sm:p-6">
    <div class="h-full w-full overflow-clip sm:max-h-[420px] sm:max-w-sm sm:rounded-3xl sm:border sm:border-border">
      <Draft />
    </div>
  </main>
);
