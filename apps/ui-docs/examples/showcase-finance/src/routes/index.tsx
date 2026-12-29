// Rivet-authored showcase (own content: an invented bank; nobody is asked for anything and no money moves).
import { formatMoney } from "@rivetjs/cdk/money";
import { orderFor } from "@rivetjs/cdk/order-book";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, type Signal } from "@rivetjs/reactivity";
import { clientEffect, For } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";
import { AmountInput } from "@rivetjs/ui/amount-input";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { CandleChart, type Candle } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";
import { CashflowLine } from "@rivetjs/ui/cashflow-line";
import { CurrencySwap, type CurrencySwapValue } from "@rivetjs/ui/currency-swap";
import { MoneyPots } from "@rivetjs/ui/money-pots";
import { NumberStepper } from "@rivetjs/ui/number-stepper";
import { OrderBook } from "@rivetjs/ui/order-book";
import { PaymentCard } from "@rivetjs/ui/payment-card";
import { PriceTicker, type PriceTickerItem } from "@rivetjs/ui/price-ticker";
import { Segment } from "@rivetjs/ui/segment";
import { Sheet } from "@rivetjs/ui/sheet";
import { SplitBill, type SplitBillValue } from "@rivetjs/ui/split-bill";
import { TransactionRow, type TransactionRowStatus } from "@rivetjs/ui/transaction-row";
import { ArrowLeftRight, Banknote, ChartCandlestick, Coffee, Gift, House, PiggyBank, Send, Wallet, Zap } from "lucide";

import leo from "../assets/avatar-person-3.jpg?image";
import mia from "../assets/avatar-person-1.jpg?image";
import noor from "../assets/avatar-person-4.jpg?image";
import cherries from "../assets/cherries.jpg?image";
import mug from "../assets/shop-mug.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import shoes from "../assets/shop-runner.jpg?image";
import tide from "../assets/cover-tide.jpg?image";
import { COMPANIES, live, past, quotes, side } from "../market.ts";

export const head = { title: "Showcase: Finance" };

// #region demo
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const RATES: Record<string, number> = { EUR: 1, USD: 1.086, GBP: 0.8412 };
const rate = (from: string, to: string) => RATES[to]! / RATES[from]!;

const PEOPLE = [
  { id: "you", name: "You", image: leo.src },
  { id: "mia", name: "Mia", image: mia.src },
  { id: "noor", name: "Noor", image: noor.src },
];
const START = 148400;
const BILLS = [
  { id: "food", name: "Groceries", amount: -12000, date: "2026-12-05" },
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15", icon: <Icon icon={House} /> },
  { id: "power", name: "Power", amount: -14000, date: "2026-12-18", icon: <Icon icon={Zap} /> },
  { id: "gifts", name: "Gifts", amount: -22000, date: "2026-12-23", icon: <Icon icon={Gift} /> },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", icon: <Icon icon={Banknote} />, isFixed: true },
];

interface Payment {
  id: number;
  title: string;
  description: string;
  amount: number;
  image?: string;
  icon?: Content;
  status: Signal<TransactionRowStatus>;
}
type View = "home" | "plan" | "invest";

export function Bank() {
  /* One account. Everything on this page takes from it or puts into it. */
  const balance = signal(START);
  const payments = signal<Payment[]>([]);
  const isFrozen = signal(false);
  const view = signal("home");
  const sheet = signal<"send" | "exchange" | null>(null);

  /** Adds a row that is on its way. The balance changes when it has arrived. */
  const pay = async (payment: Omit<Payment, "id" | "status">, isRefused = false) => {
    const status = signal<TransactionRowStatus>("pending");
    payments.set([{ ...payment, id: payments().length, status }, ...payments()]);
    await wait(1400);
    status.set(isRefused ? "failed" : "settled");
    if (!isRefused) balance.set(balance() + payment.amount);
  };
  const buyCoffee = () => pay({ title: "Kiosk 21", description: "Now, with your card", amount: -320, image: mug.src }, isFrozen());

  /* Send */
  const sent = signal(0);
  const sheetOpen = (name: "send" | "exchange") => () => sheet() === name;
  const closeSheet = async () => {
    const amount = sent();
    if (!amount) return;
    sent.set(0);
    await wait(1100);
    sheet.set(null);
    await wait(350);
    void pay({ title: "Mia Laurent", description: "Now, from you", amount: -amount, image: mia.src });
  };

  /* Exchange */
  const swap = signal<CurrencySwapValue>({ from: "EUR", to: "USD", amount: 20000 });
  const received = signal(21720);
  const exchange = () => {
    const { from, to, amount } = swap();
    sheet.set(null);
    // The account is in euros: what is bought leaves it, what is sold comes in.
    const cents = from === "EUR" ? -amount : to === "EUR" ? received() : 0;
    void pay({
      title: `${from} to ${to}`,
      description: `${formatMoney(received(), { currency: to, locale: "en-US" })} received`,
      amount: cents,
      icon: <Icon icon={ArrowLeftRight} />,
    });
  };

  /* Split the dinner */
  const dinner = signal(false);
  const parts = signal<SplitBillValue>({ you: 2880, mia: 2880, noor: 2880 });
  const askForIt = () => {
    dinner.set(false);
    for (const { id, name, image } of PEOPLE) if (id !== "you" && parts()[id]) void pay({ title: name, description: "For Ombra", amount: parts()[id]!, image });
  };

  /* Pots. What is in Everyday is the balance. */
  const saved = signal({ lisbon: 64000, bike: 32000 });
  const pots = () => [
    { id: "daily", name: "Everyday", amount: balance() },
    { id: "lisbon", name: "Lisbon", amount: saved().lisbon, goal: 90000 },
    { id: "bike", name: "Bike", amount: saved().bike, goal: 120000 },
  ];
  const move = (from: string, to: string, amount: number) => {
    const change = (id: string) => (id === to ? amount : id === from ? -amount : 0);
    balance.set(balance() + change("daily"));
    saved.set({ lisbon: saved().lisbon + change("lisbon"), bike: saved().bike + change("bike") });
  };

  /* The market */
  const tick = signal(0);
  const isStopped = signal(false);
  const chosen = signal("fern");
  const company = () => COMPANIES.find((one) => one.id === chosen())!;
  const candles = signal<Candle[]>(past(COMPANIES[0]!));
  const last = signal<Candle>(live(COMPANIES[0]!, 0));
  const prices = signal<PriceTickerItem[]>(quotes(0));
  const shares = signal(8);
  const owned = signal<Record<string, number>>({ fern: 12 });
  const asks = () => side(company(), tick(), 1);
  const order = () => orderFor("buy", asks(), shares());
  const cost = () => Math.round(order().cost * 100);
  const choose = (id: string) => {
    chosen.set(id);
    candles.set(past(company()));
    last.set(live(company(), tick()));
  };
  const buy = () => {
    const [{ id, name }, amount, cents] = [company(), order().amount, cost()];
    owned.set({ ...owned(), [id]: (owned()[id] ?? 0) + amount });
    void pay({ title: name, description: `${amount} shares`, amount: -cents, icon: <Icon icon={ChartCandlestick} /> });
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  clientEffect(
    () => {
      // Ten times a second. Charts and lists that cannot be seen draw nothing.
      timer = setInterval(() => {
        if (isStopped()) return;
        tick.set(tick() + 1);
        last.set(live(company(), tick()));
        if (tick() % 4 === 0) prices.set(quotes(tick()));
      }, 100);
    },
    { when: "visible" },
  );
  onCleanup(() => clearInterval(timer));

  /** On a phone one of the three is shown, on a wide screen all of them. */
  const column = (name: View) => `min-w-0 flex-col gap-4 lg:flex ${view() === name ? "flex" : "hidden"}`;
  return (
    <div class="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-5 pb-28 lg:max-w-7xl lg:px-8 lg:pb-8">
      <header class="flex items-end justify-between gap-4 px-1 pb-5">
        <div>
          <h1 class="text-sm text-muted">Everyday account</h1>
          <p class="text-4xl font-semibold tracking-tight" id="balance">
            <AnimatedNumber formatOptions={{ style: "currency", currency: "EUR" }} value={balance() / 100} />
          </p>
        </div>
        <Avatar class="size-11">
          <Avatar.Image alt="" src={leo.src} />
          <Avatar.Fallback>L</Avatar.Fallback>
        </Avatar>
      </header>

      <main class="grid flex-1 items-start gap-4 lg:grid-cols-3">
        <section aria-label="Home" class={column("home")}>
          <div class="grid grid-cols-3 gap-2 max-[359px]:grid-cols-[auto_auto_auto]">
            <Button fullWidth class="px-3" id="send" variant="tertiary" onPress={() => sheet.set("send")}>
              <Icon icon={Send} />
              Send
            </Button>
            <Button fullWidth class="px-3" id="exchange" variant="tertiary" onPress={() => sheet.set("exchange")}>
              <Icon icon={ArrowLeftRight} />
              Exchange
            </Button>
            <Button fullWidth class="px-3" id="coffee" variant="tertiary" onPress={buyCoffee}>
              <Icon icon={Coffee} />
              Pay
            </Button>
          </div>
          <PaymentCard
            art={tide.src}
            expiry="09/29"
            holder="Leo Marchetti"
            isFrozen={isFrozen}
            label="Everyday"
            last4="2841"
            onFreezeChange={() => wait(600)}
            onReveal={async () => {
              await wait(700);
              // A test number, nobody can pay with it.
              return { number: "4000 0012 3456 2841", code: "318" };
            }}
          />
          <Card class="p-2 [--transaction-row-radius:calc(var(--radius)*2)]">
            <TransactionRow.List aria-label="Payments" id="payments">
              <For each={payments()} by={(payment) => payment.id}>
                {(payment) => (
                  <TransactionRow
                    isNew
                    amount={payment().amount}
                    currency="EUR"
                    description={payment().description}
                    icon={payment().icon}
                    image={payment().image}
                    labels={{ failed: "Your card is frozen" }}
                    status={payment().status()}
                    title={payment().title}
                  />
                )}
              </For>
              <TransactionRow amount={-8640} currency="EUR" description="Yesterday, 21:40" id="dinner" image={cherries.src} isOpen={dinner} title="Ombra">
                <SplitBill class="pt-2" currency="EUR" label="Split it" people={PEOPLE} total={8640} value={parts}>
                  <SplitBill.Head />
                  <SplitBill.Bar />
                  <SplitBill.People />
                  <SplitBill.Footer>
                    <SplitBill.EvenButton />
                    <Button id="ask" onPress={askForIt}>
                      Ask for it
                    </Button>
                  </SplitBill.Footer>
                </SplitBill>
              </TransactionRow>
              <TransactionRow amount={-1265} currency="EUR" description="Yesterday, 18:05" image={oranges.src} title="Green Corner">
                <TransactionRow.Detail label="Oranges, 2 kg">€5.80</TransactionRow.Detail>
                <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
              </TransactionRow>
              <TransactionRow amount={-11990} currency="EUR" description="Tuesday, 12:30" image={shoes.src} title="Ombra Running">
                <TransactionRow.Detail label="Trail shoes, 43">€119.90</TransactionRow.Detail>
              </TransactionRow>
            </TransactionRow.List>
          </Card>
        </section>

        <section aria-label="Plan" class={column("plan")}>
          <Card class="p-5">
            <CashflowLine balance={182000 + balance() - START} currency="EUR" daily={1800} items={BILLS} start="2026-12-01" today="2026-12-12" />
          </Card>
          <Card class="p-5">
            <MoneyPots currency="EUR" pots={pots()} onMove={move} />
          </Card>
        </section>

        <section aria-label="Invest" class={column("invest")}>
          <Card class="p-5">
            <CandleChart currency="EUR" data={candles()} height={260} label={`${company().name}, you own ${owned()[chosen()] ?? 0}`} last={last()} />
          </Card>
          <Card class="p-5">
            <PriceTicker
              currency="EUR"
              isPaused={isStopped()}
              items={prices()}
              label="Watchlist"
              onAction={choose}
              onPausedChange={(next) => isStopped.set(next)}
            />
          </Card>
          <Card class="gap-4 p-5">
            <OrderBook
              asks={asks()}
              bids={side(company(), tick(), -1)}
              currency="EUR"
              isPaused={isStopped()}
              label={`Orders for ${company().name}`}
              order={{ side: "buy", amount: shares() }}
              onPausedChange={(next) => isStopped.set(next)}
              onPick={(picked) => picked.side === "buy" && shares.set(picked.amount)}
            />
            <div class="flex items-center justify-between gap-3">
              <NumberStepper aria-label="Shares" maxValue={40} minValue={1} value={shares} />
              <Button id="buy" isDisabled={cost() > balance()} onPress={buy}>
                Buy {shares()}
              </Button>
            </div>
          </Card>
        </section>
      </main>

      <nav aria-label="Views" class="fixed inset-x-0 bottom-0 z-10 flex justify-center border-t border-separator bg-background px-4 pt-3 pb-5 lg:hidden">
        <Segment aria-label="View" selectedKey={view} size="lg">
          <Segment.Item id="home">
            <Icon icon={Wallet} />
            Home
          </Segment.Item>
          <Segment.Item id="plan">
            <Icon icon={PiggyBank} />
            Plan
          </Segment.Item>
          <Segment.Item id="invest">
            <Icon icon={ChartCandlestick} />
            Invest
          </Segment.Item>
        </Segment>
      </nav>

      <Sheet isOpen={sheetOpen("send")()} onOpenChange={(isOpen) => !isOpen && sheet.set(null)}>
        <Sheet.Backdrop>
          <Sheet.Content>
            <Sheet.Dialog aria-label="Send money">
              <Sheet.Handle />
              <Sheet.Body>
                <AmountInput
                  balance={balance()}
                  class="h-140"
                  currency="EUR"
                  onSend={async (amount) => {
                    await wait(900);
                    sent.set(amount);
                  }}
                  onStateChange={(state) => state === "sent" && closeSheet()}
                >
                  <div class="flex items-center gap-3">
                    <Avatar>
                      <Avatar.Image alt="" src={mia.src} />
                      <Avatar.Fallback>ML</Avatar.Fallback>
                    </Avatar>
                    <div>
                      <p class="font-medium">Mia Laurent</p>
                      <p class="text-sm text-muted">DE89 •••• 3000</p>
                    </div>
                  </div>
                </AmountInput>
              </Sheet.Body>
            </Sheet.Dialog>
          </Sheet.Content>
        </Sheet.Backdrop>
      </Sheet>

      <Sheet isOpen={sheetOpen("exchange")()} onOpenChange={(isOpen) => !isOpen && sheet.set(null)}>
        <Sheet.Backdrop>
          <Sheet.Content>
            <Sheet.Dialog aria-label="Exchange money">
              <Sheet.Handle />
              <Sheet.Body class="flex flex-col gap-5 pb-5">
                <CurrencySwap currencies={["EUR", "USD", "GBP"]} rate={rate} value={swap} onChange={(_, amount) => received.set(amount)} />
                <Button fullWidth id="exchange-now" isDisabled={swap().from === "EUR" && swap().amount > balance()} size="lg" onPress={exchange}>
                  {`Exchange ${formatMoney(swap().amount, { currency: swap().from, locale: "en-US" })}`}
                </Button>
              </Sheet.Body>
            </Sheet.Dialog>
          </Sheet.Content>
        </Sheet.Backdrop>
      </Sheet>
    </div>
  );
}
// #endregion demo

export default Bank;
