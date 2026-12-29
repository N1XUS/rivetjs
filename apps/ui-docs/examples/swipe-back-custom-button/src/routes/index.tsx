import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SwipeBack, useSwipeBack } from "@rivetjs/ui/swipe-back";
import { ArrowLeft } from "lucide";

export const head = { title: "SwipeBack: Custom Button" };

// #region demo
/** Works in every part of your own inside the `SwipeBack`. */
const Done = (props: { onPress: () => void }) => {
  const { back } = useSwipeBack();
  return (
    <Button
      size="sm"
      onPress={() => {
        props.onPress();
        back();
      }}
    >
      Done
    </Button>
  );
};

export function Shelf() {
  const isOpen = signal(true);
  const status = signal("Not changed");
  const open = () => {
    status.set("Not changed");
    isOpen.set(true);
  };
  return (
    <SwipeBack id="shelf" class="h-full w-full" isOpen={isOpen()} onBack={() => isOpen.set(false)} isSelectable>
      <SwipeBack.Under class="p-6">
        <h1 class="mb-4 text-2xl font-semibold">Plans</h1>
        <Button variant="secondary" onPress={open}>
          Shelf in the hall
        </Button>
        <p id="shelf-status" class="pt-3 text-sm text-muted">
          {status()}
        </p>
      </SwipeBack.Under>
      <SwipeBack.Page aria-label="Plan" role="region">
        <header class="flex items-center justify-between px-4 py-3">
          <SwipeBack.Button
            aria-label="Back to the plans"
            class="flex size-auto items-center gap-1.5 rounded-lg py-2 pe-3 text-sm font-medium text-accent"
            render={(props) => <a {...props} href="#shelf" />}
          >
            <Icon icon={ArrowLeft} class="size-4" />
            Plans
          </SwipeBack.Button>
          <Done onPress={() => status.set("Saved")} />
        </header>
        <div class="px-6">
          <h2 class="mb-3 text-2xl font-semibold">Shelf in the hall</h2>
          <p class="leading-relaxed">Oak, 120 by 24 centimetres. Two brackets, screws for a hollow wall.</p>
        </div>
      </SwipeBack.Page>
    </SwipeBack>
  );
}
// #endregion

export default () => (
  <main class="flex h-screen items-center justify-center sm:p-6">
    <div class="h-full w-full overflow-clip sm:max-h-[420px] sm:max-w-sm sm:rounded-3xl sm:border sm:border-border">
      <Shelf />
    </div>
  </main>
);
