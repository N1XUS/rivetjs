import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";
import { MorphButton } from "@rivetjs/ui/morph-button";
import { Minus, Plus, ShoppingBag } from "lucide";
import tote from "../assets/shop-tote.jpg?image";

export const head = { title: "MorphButton: Add to cart" };

const PRICE = 34;

// #region demo
export function AddToCart() {
  const count = signal(1);
  const add = () => {
    count.set(1);
    return new Promise((resolve) => setTimeout(resolve, 900));
  };
  return (
    <MorphButton
      id="add"
      side="top"
      icon={<Icon icon={ShoppingBag} />}
      thumbnail={tote.src}
      pendingLabel="Adding"
      doneLabel="Added"
      cardLabel="Canvas tote is in your cart"
      onPress={add}
      card={() => (
        <div class="flex w-50 flex-col gap-3">
          <div class="flex items-start justify-between gap-3">
            <div>
              <MorphButton.Item class="font-medium">Canvas tote</MorphButton.Item>
              <MorphButton.Item class="text-muted">In your cart</MorphButton.Item>
            </div>
            <MorphButton.Item dir="ltr" class="text-base font-semibold tabular-nums">
              <AnimatedNumber value={count() * PRICE} stagger={26} delay={65} /> €
            </MorphButton.Item>
          </div>
          <div class="flex items-center justify-between gap-2">
            <MorphButton.Item class="flex items-center">
              <Button isIconOnly size="sm" variant="tertiary" aria-label="One less" isDisabled={count() === 1} onPress={() => count.set(count() - 1)}>
                <Icon icon={Minus} />
              </Button>
              <span id="count" class="w-8 text-center tabular-nums" role="status">
                <AnimatedNumber value={count} />
              </span>
              <Button isIconOnly size="sm" variant="tertiary" aria-label="One more" onPress={() => count.set(count() + 1)}>
                <Icon icon={Plus} />
              </Button>
            </MorphButton.Item>
            <MorphButton.Item>
              <MorphButton.Close variant="primary">Done</MorphButton.Close>
            </MorphButton.Item>
          </div>
        </div>
      )}
    >
      Add to cart
    </MorphButton>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <article class="flex w-80 max-w-full flex-col gap-4 rounded-4xl bg-surface p-3 text-surface-foreground shadow-surface">
      <img class="aspect-[5/4] w-full rounded-3xl object-cover" src={tote.src} alt="A canvas tote bag" />
      <div class="flex items-baseline justify-between px-3">
        <h1 class="m-0 text-lg font-semibold">Canvas tote</h1>
        <span class="tabular-nums" dir="ltr">
          {PRICE} €
        </span>
      </div>
      <p class="m-0 px-3 text-sm text-muted">Heavy cotton, two inner pockets. Fits a laptop and a loaf of bread.</p>
      <div class="flex justify-center pb-3">
        <AddToCart />
      </div>
    </article>
  </main>
);
