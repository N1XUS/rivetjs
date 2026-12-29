// Rivet-authored showcase (own content: an invented shop; nothing is sold and nobody is asked for anything).
import { attachListMotion, type ListMotionController } from "@rivetjs/cdk/list-motion";
import { formatMoney } from "@rivetjs/cdk/money";
import { Icon } from "@rivetjs/kit/icon";
import { computed, onCleanup, signal } from "@rivetjs/reactivity";
import { For, ref } from "@rivetjs/runtime/dom";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { DeliveryPicker, deliveryPrice, resolveDelivery } from "@rivetjs/ui/delivery-picker";
import type { DeliveryValue } from "@rivetjs/ui/delivery-picker";
import { NumberStepper } from "@rivetjs/ui/number-stepper";
import { OrderTracker } from "@rivetjs/ui/order-tracker";
import { PriceRange } from "@rivetjs/ui/price-range";
import type { PriceRangeValue } from "@rivetjs/ui/price-range";
import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";
import { Segment } from "@rivetjs/ui/segment";
import { Package, Plus, Search, ShoppingBag } from "lucide";

import { courseOf, GOAL, PRODUCTS, product, WAYS, type News } from "../goods.ts";

export const head = { title: "Showcase: Shop" };

// #region demo
type Bag = Record<string, number>;
const PRICES = PRODUCTS.map((each) => each.price);
const FIRST_BAG: Bag = { "shirt-4": 1, "tote-5": 1, "beanie-4": 1 };
const euro = (amount: number) => formatMoney(amount, { currency: "EUR", trimZeros: true });

export function Shop() {
  const view = signal("find");
  const column = (id: string) => `flex min-w-0 flex-col gap-4 ${view() === id ? "" : "max-lg:hidden"}`;

  /* Find */
  const range = signal<PriceRangeValue>([null, null]);
  const found = computed(() => PRODUCTS.filter(({ price }) => price >= (range()[0] ?? 0) && price <= (range()[1] ?? Infinity)));

  /* Bag */
  const bag = signal<Bag>(FIRST_BAG);
  const lines = computed(() => Object.keys(bag()).filter((id) => bag()[id]! > 0));
  const count = () => Object.values(bag()).reduce((sum, amount) => sum + amount, 0);
  const goods = () => lines().reduce((sum, id) => sum + product(id).price * bag()[id]!, 0);
  const area = ref<HTMLElement>();
  let motion: ListMotionController | undefined;
  /** Another product comes or the last one of its kind goes: the lines open and close, and what stands below moves along. */
  const fill = (next: Bag) => {
    const isSame = Object.keys({ ...bag(), ...next }).every((id) => !bag()[id] === !next[id]);
    const rows = area()?.querySelector<HTMLElement>("[data-lines]");
    if (!isSame && rows) (motion ??= attachListMotion()).before({ rows });
    bag.set(next);
  };
  onCleanup(() => motion?.destroy());
  const put = (id: string, amount: number) => {
    fill({ ...bag(), [id]: amount });
    // Ten percent of another sum is another sum.
    if (promo()?.status === "accepted") promo.set({ ...promo()!, amount: Math.round(goods() / 10) } as PromoAnswer);
  };
  const promo = signal<PromoAnswer | null>(null);
  const check = async (code: string): Promise<PromoAnswer> => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    if (code === "SPRING10") return { status: "accepted", amount: Math.round(goods() / 10) };
    return { status: "refused", reason: `There is no code ${code}. Try SPRING10.` };
  };
  const discount = () => {
    const answer = promo();
    return answer?.status === "accepted" ? (answer.amount ?? 0) : 0;
  };
  const delivery = signal<DeliveryValue>(resolveDelivery(WAYS, { date: "2026-12-29", option: "12-17" })!);
  const shipping = () => deliveryPrice({ ways: WAYS, goal: GOAL, spent: goods() }, delivery());
  const total = () => goods() - discount() + shipping();

  /* Order */
  const order = signal<{ course: News[]; pictures: string[]; isDoor: boolean } | null>(null);
  const step = signal(0);
  const news = () => order()?.course[step()];
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  const go = () => {
    timer = setTimeout(() => {
      step.set(step() + 1);
      if (step() < 4) go();
    }, 2200);
  };
  const pay = () => {
    const { way, date, option } = delivery();
    const isDoor = way === "door";
    step.set(0);
    order.set({ course: courseOf(date, option!, isDoor), pictures: lines().map((id) => product(id).picture), isDoor });
    view.set("order");
    clearTimeout(timer);
    go();
  };
  const startAgain = () => {
    clearTimeout(timer);
    order.set(null);
    fill({});
    promo.set(null);
    view.set("find");
  };

  return (
    <div class="min-h-dvh bg-background">
      <main class="mx-auto grid max-w-md items-start gap-4 p-4 pb-28 lg:max-w-6xl lg:grid-cols-3 lg:pb-4">
        <section aria-label="Find" class={column("find")}>
          <Card class="p-5">
            <PriceRange values={PRICES} max={15000} currency="EUR" onChangeEnd={(value) => range.set(value)} />
          </Card>
          <ul aria-label="Products" class="grid grid-cols-2 gap-3">
            <For each={found().slice(0, 8)} by={(each) => each.id}>
              {(each) => (
                <li class="relative min-w-0 rounded-2xl bg-surface p-2 text-sm">
                  <img src={each().picture} alt="" width={180} height={180} class="mb-2 aspect-square w-full rounded-xl object-cover" />
                  <p class="truncate px-1 font-medium">{each().name}</p>
                  <p class="px-1 pb-1 text-muted tabular-nums">{euro(each().price)}</p>
                  <Button
                    isIconOnly
                    aria-label={`Put ${each().name} into the bag`}
                    class="absolute end-2 bottom-2"
                    size="sm"
                    variant="secondary"
                    onPress={() => put(each().id, (bag()[each().id] ?? 0) + 1)}
                  >
                    <Icon icon={Plus} />
                  </Button>
                </li>
              )}
            </For>
          </ul>
        </section>

        <section ref={area} aria-label="Bag" class={column("bag")}>
          <Card class="gap-3 p-5">
            <h2 class="text-lg font-semibold">Your bag</h2>
            <ul data-lines class="flex flex-col gap-3">
              <For each={lines()} by={(id) => id}>
                {(id) => (
                  <li data-key={id()} class="flex items-center gap-3 text-sm">
                    <img src={product(id()).picture} alt="" width={48} height={48} class="size-12 rounded-xl object-cover" />
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-medium">{product(id()).name}</p>
                      <p class="text-muted tabular-nums">{euro(product(id()).price)}</p>
                    </div>
                    <NumberStepper
                      aria-label={product(id()).name}
                      minValue={0}
                      maxValue={9}
                      size="sm"
                      value={bag()[id()] ?? 0}
                      onChange={(amount) => put(id(), amount)}
                    />
                  </li>
                )}
              </For>
              {lines().length ? null : (
                <li data-key="empty" class="text-sm text-muted">
                  Nothing in it yet.
                </li>
              )}
            </ul>
          </Card>
          <Card class="p-5">
            <DeliveryPicker ways={WAYS} value={delivery} currency="EUR" goal={GOAL} spent={goods()} />
          </Card>
          <Card class="gap-5 p-5">
            <PromoCode currency="EUR" answer={promo} onApply={check}>
              <PromoCode.Field />
              <PromoCode.Summary>
                <PromoCode.Line amount={goods()}>Products</PromoCode.Line>
                <PromoCode.Discount />
                <PromoCode.Line amount={shipping()} zeroLabel="Free">
                  Delivery
                </PromoCode.Line>
                <PromoCode.Line amount={total()} isTotal>
                  Total
                </PromoCode.Line>
              </PromoCode.Summary>
            </PromoCode>
            <Button id="pay" fullWidth size="lg" isDisabled={!count()} onPress={pay}>
              <AnimatedNumber
                prefix="Order for "
                value={() => total() / 100}
                style="currency"
                currency="EUR"
                formatOptions={{ trailingZeroDisplay: "stripIfInteger" }}
              />
            </Button>
          </Card>
        </section>

        <section aria-label="Order" class={column("order")}>
          <Card class="gap-5 p-5">
            {order() ? (
              <>
                <OrderTracker
                  steps={[
                    { id: "1", label: "Packed" },
                    { id: "2", label: "Sent" },
                    { id: "3", label: "Nearby" },
                    { id: "4", label: order()!.isDoor ? "Home" : "Shop" },
                  ]}
                  step={step() ? String(step()) : null}
                  title={news()!.title}
                  detail={(window) => `${news()!.more ? "" : `${weekday(news()!.window[0])}, `}${window}${news()!.more ? `, ${news()!.more}` : ""}`}
                  window={news()!.window}
                  promised={order()!.course[0]!.window}
                  notes={order()!
                    .course.slice(0, step() + 1)
                    .map((each) => each.note)
                    .reverse()}
                  timeZone="Europe/Berlin"
                >
                  <OrderTracker.Header level={2} />
                  <OrderTracker.Road>
                    <For each={order()!.pictures.slice(0, 3)} by={(picture) => picture}>
                      {(picture) => <img src={picture()} alt="" />}
                    </For>
                  </OrderTracker.Road>
                  <OrderTracker.Window />
                  <OrderTracker.Notes />
                </OrderTracker>
                <Button id="again" fullWidth variant="secondary" onPress={startAgain}>
                  Back to the shop
                </Button>
              </>
            ) : (
              <p class="text-sm text-muted">No order yet. Choose a day in the bag, then order: the parcel shows up here.</p>
            )}
          </Card>
        </section>
      </main>

      <nav aria-label="Views" class="fixed inset-x-0 bottom-0 z-10 flex justify-center border-t border-separator bg-background px-4 pt-3 pb-5 lg:hidden">
        <Segment aria-label="View" selectedKey={view} size="lg">
          <Segment.Item id="find">
            <Icon icon={Search} />
            Find
          </Segment.Item>
          <Segment.Item id="bag">
            <Icon icon={ShoppingBag} />
            <span id="open-bag">
              Bag <AnimatedNumber value={count} />
            </span>
          </Segment.Item>
          <Segment.Item id="order">
            <Icon icon={Package} />
            Order
          </Segment.Item>
        </Segment>
      </nav>
    </div>
  );
}

const DAY = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Europe/Berlin" });
const weekday = (time: string | number | Date) => DAY.format(new Date(time));
// #endregion demo

export default Shop;
