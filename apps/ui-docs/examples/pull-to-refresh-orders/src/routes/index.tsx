import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";
import { Chip } from "@rivetjs/ui/chip";
import { PullToRefresh } from "@rivetjs/ui/pull-to-refresh";
import { SwipeActions } from "@rivetjs/ui/swipe-actions";
import { Toast, ToastQueue } from "@rivetjs/ui/toast";
import { Check, RefreshCw } from "lucide";

export const head = { title: "PullToRefresh: Orders" };

// #region demo
interface Order {
  id: number;
  name: string;
  items: string;
  time: string;
  isNew?: boolean;
}

const ORDERS: Order[] = [
  { id: 31, name: "Jonas Falk", items: "2 rye loaves, 1 plum cake", time: "08:40" },
  { id: 30, name: "Café Lumen", items: "24 croissants, 12 rolls", time: "08:15" },
  { id: 29, name: "Aiko Tanaka", items: "1 sourdough, sliced", time: "07:55" },
  { id: 28, name: "Ruth Amsel", items: "6 cinnamon buns", time: "07:30" },
];
const NEXT: Order[] = [
  { id: 32, name: "Mara Lindqvist", items: "1 walnut bread, 4 pretzels", time: "08:52", isNew: true },
  { id: 33, name: "Felix Brandt", items: "1 birthday cake, no nuts", time: "08:58", isNew: true },
];

const queue = new ToastQueue({ name: "orders", maxVisibleToasts: 1 });

export function Orders() {
  const orders = signal(ORDERS);
  const isLoading = signal(false);
  let loaded = 0;

  // The pull and the button share this, so the list keeps the state itself.
  const load = async () => {
    if (isLoading()) return;
    isLoading.set(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    const next = NEXT[loaded++];
    if (next) orders.set([next, ...orders().map((order) => ({ ...order, isNew: false }))]);
    else queue.add({ title: "No new orders" }, { timeout: 3000 });
    isLoading.set(false);
  };
  const finish = (order: Order) => {
    orders.set(orders().filter((o) => o.id !== order.id));
    queue.add({ title: `Order ${order.id} is ready`, description: order.name }, { timeout: 3000 });
  };

  return (
    <section class="w-full max-w-sm">
      <Toast.Provider placement="bottom" queue={queue} />
      <header class="flex items-center justify-between ps-4 pb-2">
        <h2 class="flex items-baseline gap-2 text-lg font-semibold">
          Orders
          <span id="orders-count" class="text-sm font-normal text-muted">
            <AnimatedNumber value={orders().length} />
          </span>
        </h2>
        <Button id="orders-load" isIconOnly variant="ghost" size="sm" aria-label="Load new orders" isDisabled={isLoading()} onPress={() => void load()}>
          <Icon icon={RefreshCw} />
        </Button>
      </header>
      <PullToRefresh id="orders" class="h-96 overflow-y-auto rounded-2xl bg-surface shadow-surface" isRefreshing={isLoading()} onRefresh={load}>
        <ul>
          <For each={orders()} by={(order) => order.id}>
            {(order) => (
              <li id={`order-${order().id}`} class="border-b border-separator">
                <SwipeActions>
                  <SwipeActions.End>
                    <SwipeActions.Action
                      color="success"
                      icon={<Icon icon={Check} />}
                      aria-label={`Order ${order().id} is ready`}
                      isDismissing
                      onAction={() => finish(order())}
                    >
                      Ready
                    </SwipeActions.Action>
                  </SwipeActions.End>
                  <SwipeActions.Content class="flex items-center gap-3">
                    <div class="min-w-0 flex-1">
                      <p class="flex items-center gap-2 text-sm font-medium">
                        <span class="truncate">{order().name}</span>
                        <Show when={order().isNew}>
                          <Chip size="sm" color="accent" variant="soft">
                            New
                          </Chip>
                        </Show>
                      </p>
                      <p class="truncate text-sm text-muted">{order().items}</p>
                    </div>
                    <time class="text-xs text-muted">{order().time}</time>
                  </SwipeActions.Content>
                </SwipeActions>
              </li>
            )}
          </For>
        </ul>
      </PullToRefresh>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Orders />
    </div>
  );
}
