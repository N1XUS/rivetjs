// The parts of the ui shop and money components with content of an app inside, in Chromium: what an app draws stays, follows the state and
// never costs the behaviour. The behaviour alone: `<name>.browser.test.tsx`.
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AmountInput, useAmountInput } from "../../ui/src/components/amount-input/index.ts";
import { PaymentCard, usePaymentCard } from "../../ui/src/components/payment-card/index.ts";
import { MoneyPots, useMoneyPots } from "../../ui/src/components/money-pots/index.ts";
import { PriceTicker, usePriceTicker } from "../../ui/src/components/price-ticker/index.ts";
import { TransactionRow, useTransactionRow } from "../../ui/src/components/transaction-row/index.ts";
import { PromoCode, usePromoCode, type PromoAnswer } from "../../ui/src/components/promo-code/index.ts";
import { SplitBill, useSplitBill } from "../../ui/src/components/split-bill/index.ts";
import { OrderTracker, useOrderTracker, type OrderNote } from "../../ui/src/components/order-tracker/index.ts";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 4000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await sleep(5);
  }
};
const q = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const show = async (page: () => unknown) => {
  render(() => <div style={{ width: "360px" }}>{page() as never}</div>);
  await flush();
};

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await flush();
  document.body.replaceChildren();
});

describe("OrderTracker", () => {
  const at = (time: string) => `2026-12-29T${time}:00+01:00`;
  const steps = ["Packed", "Sent", "Nearby", "Home"].map((label) => ({ id: label.toLowerCase(), label }));
  const left: OrderNote = { id: "left", time: at("07:10"), text: "Left the warehouse" };
  const van: OrderNote = { id: "van", time: at("13:10"), text: "In the van" };
  const step = signal("packed");
  const notes = signal<OrderNote[]>([left]);
  const Tracker = (props: { children: unknown }) => (
    <OrderTracker steps={steps} step={step()} title={step()} window={[at("12:00"), at("17:00")]} notes={notes()} timeZone="Europe/Berlin" locale="en-GB">
      {props.children as never}
    </OrderTracker>
  );
  const start = async (children: () => unknown) => {
    step.set("packed");
    notes.set([left]);
    await show(() => <Tracker>{children()}</Tracker>);
  };

  it("turns an own stop on when the parcel comes, not with the news", async () => {
    await start(() => (
      <OrderTracker.Road
        stops={(stop, index) => (
          <OrderTracker.Stop index={index}>
            {(state) => (
              <>
                {state.defaultChildren()}
                <b data-own={stop().id}>{state.isReached() ? "there" : "not yet"}</b>
              </>
            )}
          </OrderTracker.Stop>
        )}
      />
    ));
    const own = () => all("[data-own]").map((element) => element.textContent);
    expect(own()).toEqual(["there", "not yet", "not yet", "not yet"]);
    expect(all("[data-order-label]").map((element) => element.textContent)).toEqual(["Packed", "Sent", "Nearby", "Home"]);
    step.set("nearby");
    await flush();
    expect(own()).toEqual(["there", "not yet", "not yet", "not yet"]);
    expect(all("[data-order-stop]")[2]!.getAttribute("aria-current")).toBe("step");
    await until(() => own()[1] === "there");
    expect(own()[2]).toBe("not yet");
    await until(() => own()[2] === "there");
    expect(all("[data-order-stop]").map((stop) => stop.hasAttribute("data-reached"))).toEqual([true, true, true, false]);
  });

  it("moves an own note down one place, with what belongs to it", async () => {
    await start(() => (
      <OrderTracker.Notes count={2}>
        {(note) => (
          <OrderTracker.Note note={note()}>
            {(state) => (
              <>
                {state.defaultChildren()}
                {state.id() === "left" ? <img alt="The parcel" style={{ display: "block", height: "40px" }} /> : null}
              </>
            )}
          </OrderTracker.Note>
        )}
      </OrderTracker.Notes>
    ));
    const rows = all("[data-order-note]");
    const seen = () => rows.map((row) => `${row.querySelector("[data-order-text]")?.textContent ?? "-"}${row.querySelector("img") ? " + photo" : ""}`);
    expect(seen()).toEqual(["Left the warehouse + photo", "-"]);
    const top = rows[0]!.getBoundingClientRect().top;
    notes.set([van, left]);
    await flush();
    expect(seen()).toEqual(["In the van", "Left the warehouse + photo"]);
    // It starts where it was, though the row above it is lower now than the one it leaves.
    const slide = rows[1]!.getAnimations()[0]!;
    slide.pause();
    slide.currentTime = 0;
    expect(Math.abs(rows[1]!.getBoundingClientRect().top - top)).toBeLessThan(0.6);
    slide.play();
  });

  it("draws the title, the line and what rides on the road from the state, also deep inside", async () => {
    const Left = () => {
      const order = useOrderTracker();
      return <i id="deep">{`${order.step()?.label} ${order.to()} ${order.notes().length}`}</i>;
    };
    await start(() => (
      <>
        <OrderTracker.Header>
          <OrderTracker.Title level={2}>{(state) => <a href="#4417">{`Order: ${state.title()}`}</a>}</OrderTracker.Title>
          <OrderTracker.Detail>
            Before <b>17</b>
          </OrderTracker.Detail>
        </OrderTracker.Header>
        <OrderTracker.Road>
          <OrderTracker.Parcel>{(state) => <u id="bike">{state.parcel()}</u>}</OrderTracker.Parcel>
        </OrderTracker.Road>
        <Left />
      </>
    ));
    const link = q("a");
    expect([link.textContent, q("[role=heading]").getAttribute("aria-level"), q("p").textContent]).toEqual(["Order: packed", "2", "Before 17"]);
    step.set("home");
    await flush();
    expect(q("a").textContent).toBe("Order: home");
    expect(q("p").textContent).toBe("Before 17");
    expect(q("#deep").textContent).toBe("Home 17:00 1");
    expect(q("#bike").textContent).toBe("packed");
    await until(() => q("#bike").textContent === "delivered");
    await until(() => q("[data-order-status]").textContent === "home. 12:00–17:00");
  });

  it("says who is missing", () => {
    expect(() => render(() => <OrderTracker.Stop index={0} />)).toThrow("OrderTracker.Stop outside OrderTracker");
    expect(() => render(() => useOrderTracker().title())).toThrow("useOrderTracker outside OrderTracker");
  });
});

describe("AmountInput", () => {
  const Presets = () => {
    const input = useAmountInput();
    return (
      <div>
        <button id="twenty" type="button" onClick={() => input.take(2000)}>
          €20
        </button>
        <i id="deep">{`${input.value()} ${input.text()} ${input.state()} ${input.isEmpty()}`}</i>
      </div>
    );
  };

  it("takes a preset between the number and the keys, and puts everything away while it is sent", async () => {
    const send = vi.fn();
    const pressed = vi.fn();
    await show(() => (
      <AmountInput currency="EUR" balance={5000} closeAfter={0} onSend={send}>
        <AmountInput.Value />
        <AmountInput.Aside>
          <Presets />
        </AmountInput.Aside>
        <AmountInput.Keypad keys={["1", "2", "3", "00", "0", "back"]} onClick={pressed} />
        <AmountInput.Result>
          {(result) => (
            <>
              <b id="sent">{`${result.amount()}, ${result.balance()} left`}</b>
              <a id="receipt" href="#receipt">
                Receipt
              </a>
              <button id="again" type="button" onClick={() => result.close()}>
                Again
              </button>
            </>
          )}
        </AmountInput.Result>
        <AmountInput.Submit>{(button) => `${button.state()} ${button.amount()}`}</AmountInput.Submit>
      </AmountInput>
    ));
    expect(all("[data-amount-key]").map((key) => key.dataset.amountKey)).toEqual(["1", "2", "3", "00", "0", "back"]);
    expect(all("[data-amount-value]").length).toBe(1);
    expect(q("[data-amount-result]").inert).toBe(true);
    q("#twenty").click();
    await flush();
    expect(q("#deep").textContent).toBe("2000 €20 idle false");
    expect(q("[data-amount-send]").textContent).toBe("idle €20");
    q("[data-amount-key='00']").click();
    await flush();
    expect(pressed).toHaveBeenCalledTimes(1);
    expect(q("#deep").textContent).toMatch(/^200000 /);
    q("[data-amount-key='back']").click();
    q("[data-amount-key='back']").click();
    await flush();
    q("[data-amount-send]").click();
    await until(() => q("[data-amount-input]").dataset.state === "sent");
    await flush();
    expect(send).toHaveBeenCalledWith(2000);
    expect(q("[data-amount-aside]").inert).toBe(true);
    expect(q("[data-amount-result]").inert).toBe(false);
    expect(q("#sent").textContent).toBe("€20, €30.00 left");
    q("#receipt").focus();
    expect(document.activeElement).toBe(q("#receipt"));
    q("#again").click();
    await flush();
    expect(q("[data-amount-input]").dataset.state).toBeUndefined();
    expect([q("[data-amount-aside]").inert, q("[data-amount-result]").inert]).toEqual([false, true]);
    // The words stay as they are while they fade.
    expect(q("#sent").textContent).toMatch(/^€20,/);
    expect(q("#deep").textContent).toBe("0 €0 idle true");
  });

  it("keeps content without our parts above the amount, and our parts under it", async () => {
    await show(() => (
      <AmountInput>
        <p id="who">Mia</p>
      </AmountInput>
    ));
    expect(q("#who").nextElementSibling).toBe(q("[data-amount-value]"));
    expect(all("[data-amount-key]").length).toBe(12);
  });

  it("lets a handler of the app stop ours, and gives a style and a ref of the app their place", async () => {
    const send = vi.fn();
    let button: Element | undefined;
    const size = signal("40px");
    let isSure = false;
    await show(() => (
      <AmountInput defaultValue={500} onSend={send} style={{ "--amount-input-size": size() }}>
        <AmountInput.Value>
          <AmountInput.Field id="amount" />
        </AmountInput.Value>
        <AmountInput.Submit ref={(element) => (button = element)} onClick={(event) => !isSure && event.preventDefault()} />
      </AmountInput>
    ));
    expect(button).toBe(q("[data-amount-send]"));
    q("[data-amount-send]").click();
    expect(send).not.toHaveBeenCalled();
    isSure = true;
    q("[data-amount-send]").click();
    expect(send).toHaveBeenCalledTimes(1);
    size.set("50px");
    await flush();
    const { style } = q("[data-amount-input]");
    expect([style.getPropertyValue("--amount-input-size"), style.getPropertyValue("--amount-input-length")]).toEqual(["50px", "0"]);
    expect([q("#amount").getAttribute("aria-label"), q("#amount").tagName]).toEqual([null, "INPUT"]);
  });

  it("says who is missing", () => {
    expect(() => render(() => <AmountInput.Keypad />)).toThrow("AmountInput.Keypad outside AmountInput");
    expect(() => render(() => useAmountInput().text())).toThrow("useAmountInput outside AmountInput");
  });
});

describe("PaymentCard", () => {
  const plain = { label: "Everyday", last4: "2841", expiry: "09/29", holder: "Mia Laurent" };
  const status = () => q("[data-slot=payment-card-status]").textContent;

  it("says that the card works again, not what the button does", async () => {
    await show(() => <PaymentCard {...plain} defaultFrozen />);
    q("[data-slot=payment-card-freeze]").click();
    await flush();
    expect(status()).toBe("Card is active");
  });

  it("gives the button the room of the words it has now", async () => {
    const words = signal({ details: "Details", front: "Front" });
    await show(() => <PaymentCard {...plain} labels={words()} />);
    words.set({ details: "Kartendaten", front: "Vorderseite" });
    await flush();
    expect(q("[data-slot=payment-card-turn] [data-one]").dataset).toMatchObject({ one: "Kartendaten", other: "Vorderseite" });
  });

  it("keeps a logo and a link on the front through a turn and a freeze", async () => {
    await show(() => (
      <PaymentCard {...plain} onFreezeChange={() => {}}>
        <PaymentCard.Card>
          <PaymentCard.Front art={<PaymentCard.Art class="mine" />}>
            {(card) => (
              <>
                <b id="logo">{card.isFrozen() ? "cold" : "Bank"}</b>
                <a id="help" href="#help">
                  Help
                </a>
              </>
            )}
          </PaymentCard.Front>
          <PaymentCard.Back />
        </PaymentCard.Card>
        <PaymentCard.Actions>
          <PaymentCard.FreezeButton>{(card) => (card.isFrozen() ? "Thaw" : "Ice")}</PaymentCard.FreezeButton>
          <PaymentCard.TurnButton />
        </PaymentCard.Actions>
      </PaymentCard>
    ));
    const [root, logo] = [q("[data-payment-card]"), q("#logo")];
    expect(q("[data-card-face=front] .mine")).toBeTruthy();
    q("#help").click();
    await flush();
    expect(root.hasAttribute("data-turned")).toBe(false);
    const freeze = q("[data-slot=payment-card-freeze]");
    expect(freeze.textContent).toBe("Ice");
    freeze.click();
    await flush();
    expect([freeze.textContent, logo.textContent, all("canvas").length]).toEqual(["Thaw", "cold", 2]);
    q("[data-slot=payment-card-turn]").click();
    await until(() => q("[data-card-face=back]").style.visibility === "visible");
    q("[data-slot=payment-card-turn]").click();
    await until(() => q("[data-card-face=front]").style.visibility === "visible");
    expect(q("#logo")).toBe(logo);
  });

  it("shows the details on a back without the code, tells about them, and copies from outside", async () => {
    const reveals: string[] = [];
    const written: string[] = [];
    vi.spyOn(navigator.clipboard, "writeText").mockImplementation(async (text) => void written.push(text));
    const Own = () => {
      const card = usePaymentCard();
      return (
        <div>
          <button id="turn" type="button" onClick={() => card.turn(true)} />
          <button id="copy" type="button" onClick={() => card.copy("number")} />
          <i id="deep">{`${card.isBack()} ${card.reveal()} ${card.details()?.code ?? "-"}`}</i>
        </div>
      );
    };
    await show(() => (
      <PaymentCard {...plain} groups={[4, 6, 5]} onReveal={() => ({ number: "371234567892841", code: "1234" })} onRevealChange={(next) => reveals.push(next)}>
        <PaymentCard.Card>
          <PaymentCard.Front />
          <PaymentCard.Back>
            <PaymentCard.Detail field="number" />
            <PaymentCard.Detail name="IBAN" value="DE89 3704" />
          </PaymentCard.Back>
        </PaymentCard.Card>
        <Own />
      </PaymentCard>
    ));
    expect(q("[data-card-digits]").textContent).toBe("•••• •••••• •2841");
    q("#copy").click();
    await sleep(20);
    expect(written).toEqual([]);
    q("#turn").click();
    await until(() => q("#deep").textContent === "true shown 1234");
    expect(reveals).toEqual(["loading", "shown"]);
    await until(() => q("[data-card-digits]").textContent === "3712 345678 92841");
    q("[data-card-detail=IBAN]").click();
    await until(() => q("[data-card-detail=IBAN]").dataset.copy === "copied");
    expect(status()).toBe("IBAN copied");
    q("#copy").click();
    await until(() => written.length === 2);
    expect(written).toEqual(["DE89 3704", "371234567892841"]);
  });

  it("says who is missing", () => {
    expect(() => render(() => <PaymentCard.Detail field="code" />)).toThrow("PaymentCard.Detail outside PaymentCard");
    expect(() => render(() => usePaymentCard().message())).toThrow("usePaymentCard outside PaymentCard");
  });
});

describe("SplitBill", () => {
  const ann = { id: "ann", name: "Ann" };
  const bob = { id: "bob", name: "Bob" };
  const cleo = { id: "cleo", name: "Cleo" };
  const amount = (id: string) => q(`[data-split-person=${id}] [data-split-amount]`).textContent;

  it("follows its people: who stays keeps the row and the amount", async () => {
    const people = signal([ann, bob]);
    await show(() => <SplitBill total={3000} people={people()} defaultValue={{ ann: 2000, bob: 1000 }} />);
    q("[data-split-person=ann]").focus();
    const [row, line] = [q("[data-split-person=ann]"), q("[data-split-handle=bob]")];
    people.set([ann, bob, cleo]);
    await sleep(20);
    expect([q("[data-split-person=ann]"), q("[data-split-handle=bob]")]).toEqual([row, line]);
    expect(q("[data-split-person=cleo]").getAttribute("aria-pressed")).toBe("false");
    q("[data-split-person=cleo]").click();
    await until(() => amount("cleo") === "$10.00" && amount("ann") === "$13.33");
    people.set([{ ...ann, name: "Anna" }, cleo]);
    await sleep(20);
    expect(all("[data-split-person]")).toHaveLength(2);
    expect(q("[data-split-handle=cleo]").getAttribute("aria-label")).toBe("Between Anna and Cleo");
    await until(() => amount("ann") === "$17.14");
  });

  it("keeps a badge and a field of the app in a row while amounts change", async () => {
    const Sum = () => {
      const bill = useSplitBill();
      return (
        <button id="sum" type="button" onClick={() => bill.toggle("bob")}>
          {`${bill.amount("ann")} ${bill.isIn("bob")} ${Object.keys(bill.value()).length}`}
        </button>
      );
    };
    await show(() => (
      <SplitBill total={6000} people={[ann, bob, cleo]}>
        <SplitBill.Bar>{(person) => <b class="photo">{person().name}</b>}</SplitBill.Bar>
        <SplitBill.People>
          {(person) => (
            <SplitBill.Person person={person()}>
              {(row) => (
                <>
                  {row.defaultChildren()}
                  <i class="badge">{row.isIn() ? row.amount() : "out"}</i>
                  <u onClick={(event) => (event.stopPropagation(), row.setAmount(3000))}>half</u>
                </>
              )}
            </SplitBill.Person>
          )}
        </SplitBill.People>
        <Sum />
      </SplitBill>
    ));
    const badge = q("[data-split-person=ann] .badge");
    expect([badge.textContent, q("#sum").textContent, all(".photo").length]).toEqual(["$20.00", "2000 true 3", 3]);
    q("[data-split-person=ann] u").click();
    await flush();
    expect([badge.textContent, q("#sum").textContent]).toEqual(["$30.00", "3000 true 3"]);
    q("[data-split-handle=bob]").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await flush();
    expect(q("#sum").textContent).toBe("3100 true 3");
    q("#sum").click();
    await flush();
    expect([q("[data-split-person=bob] .badge").textContent, q("#sum").textContent]).toEqual(["out", "4043 false 2"]);
    expect(q("[data-split-person=ann] .badge")).toBe(badge);
  });

  it("lets the app keep a person in, and says parts in its own words", async () => {
    await show(() => (
      <SplitBill total={6000} people={[ann, bob]} labels={{ said: (parts) => parts.map((part) => `${part.name}: ${part.amount}`).join(" / ") }}>
        <SplitBill.People>
          {(person) => <SplitBill.Person person={person()} onClick={(event) => person().id === "ann" && event.preventDefault()} />}
        </SplitBill.People>
        <SplitBill.EvenButton>Same</SplitBill.EvenButton>
      </SplitBill>
    ));
    q("[data-split-person=ann]").click();
    await flush();
    expect(q("[data-split-person=ann]").getAttribute("aria-pressed")).toBe("true");
    q("[data-slot=split-bill-even]").click();
    await flush();
    expect(q("[data-slot=split-bill-status]").textContent).toBe("Ann: $30.00 / Bob: $30.00");
  });

  it("says who is missing", () => {
    expect(() => render(() => <SplitBill.Bar />)).toThrow("SplitBill.Bar outside SplitBill");
    expect(() => render(() => useSplitBill().amount("ann"))).toThrow("useSplitBill outside SplitBill");
  });
});

describe("PromoCode", () => {
  const TEN: PromoAnswer = { status: "accepted", amount: 1000, label: "Spring sale" };
  const NO: PromoAnswer = { status: "refused", reason: "This code has ended." };
  const open: { code: string; answer: (answer: PromoAnswer) => void }[] = [];
  const ask = (code: string) => new Promise<PromoAnswer>((answer) => void open.push({ code, answer }));
  const click = async (selector: string) => {
    q(selector).click();
    await flush();
  };
  afterEach(() => void open.splice(0));

  it("asks about an offered code from the closed pill, once, and says which one is in use", async () => {
    await show(() => (
      <PromoCode onApply={ask}>
        <PromoCode.Offer code="spring 10" id="spring" />
        <PromoCode.Offer code="SUMMER" id="summer">
          {(offer) => <b>{offer.isApplied() ? "in use" : offer.isChecking() ? "asking" : offer.code()}</b>}
        </PromoCode.Offer>
        <PromoCode.Field />
      </PromoCode>
    ));
    expect([q("#spring").textContent, q("#summer").textContent]).toEqual(["Use spring 10", "SUMMER"]);
    await click("#spring");
    await click("#summer");
    expect(open.map(({ code }) => code)).toEqual(["SPRING10"]);
    expect(q("#summer").textContent).toBe("SUMMER");
    expect(q("#summer").getAttribute("aria-disabled")).toBe("true");
    open[0]!.answer(NO);
    await until(() => q("[data-promo-code]").dataset["note"] === "refused");
    await click("#summer");
    expect(q("#summer").textContent).toBe("asking");
    open[1]!.answer(TEN);
    await until(() => q("#summer").textContent === "in use");
    expect(q("#spring").hasAttribute("data-applied")).toBe(false);
    expect(q("[data-promo-text]").textContent).toBe("SUMMER");
  });

  it("keeps a note, a row and icons of an app, and gives them the state", async () => {
    await show(() => (
      <PromoCode onApply={(code) => (code === "TEN" ? TEN : NO)} currency="EUR" locale="en-US">
        <PromoCode.Note>
          {(note) => (
            <>
              {note.defaultChildren()}
              {note.kind() === "refused" ? <a href="#terms">See terms</a> : null}
            </>
          )}
        </PromoCode.Note>
        <PromoCode.Field>
          <PromoCode.Pill>
            <PromoCode.Icon>{(pill) => <i id="own">{pill.state()}</i>}</PromoCode.Icon>
            <PromoCode.Invite>Got a code?</PromoCode.Invite>
            <PromoCode.Input inputMode="numeric" />
            <PromoCode.End />
          </PromoCode.Pill>
        </PromoCode.Field>
        <PromoCode.Summary>
          <PromoCode.Line amount={8000} oldAmount={9000} isTotal>
            Total
          </PromoCode.Line>
          <PromoCode.Discount>
            {(discount) => (
              <>
                <PromoCode.DiscountName>
                  <button type="button" id="away" onClick={discount.remove}>
                    {`${discount.name()} ${discount.off()}`}
                  </button>
                </PromoCode.DiscountName>
                <PromoCode.DiscountAmount />
              </>
            )}
          </PromoCode.Discount>
        </PromoCode.Summary>
      </PromoCode>
    ));
    const input = q<HTMLInputElement>("[data-promo-input]");
    expect(input.getAttribute("aria-describedby")).toBe(q("[data-slot=promo-code-note]").id);
    expect([input.inputMode, input.getAttribute("aria-label"), q("del").textContent]).toEqual(["numeric", "Add a promo code", "€90.00"]);
    input.focus();
    await flush();
    expect(q("#own").textContent).toBe("editing");
    const say = async (code: string) => {
      input.value = code;
      input.dispatchEvent(new InputEvent("input", { bubbles: true }));
      await click("[data-promo-apply]");
    };
    await say("old");
    expect(q("a").textContent).toBe("See terms");
    await until(() => q("[data-promo-note]").textContent === "This code has ended.");
    const link = q("a");
    await sleep(500);
    expect(q("a")).toBe(link);
    await say("ten");
    expect([q("#own").textContent, q("a")]).toEqual(["accepted", null]);
    await until(() => !q("[data-promo-discount]").hidden);
    expect(q("#away").textContent).toBe("Spring sale -€10.00");
    expect(q("[data-promo-off]").textContent).toBe("-€10.00");
    await click("#away");
    expect(q("#own").textContent).toBe("idle");
    // The row leaves with its words.
    expect(q("#away").textContent).toBe("Spring sale -€10.00");
    await until(() => q("[data-promo-discount]").hidden);
  });

  it("leaves a word at the end the room it needs, on a small phone too", async () => {
    render(() => (
      <div style={{ width: "288px" }}>
        <PromoCode onApply={ask}>
          <PromoCode.Field>
            <PromoCode.Pill>
              <PromoCode.Invite />
              <PromoCode.Input />
              <PromoCode.End>
                <PromoCode.Apply style={{ paddingInline: "12px" }}>Gutschein einlösen</PromoCode.Apply>
                <PromoCode.Remove />
              </PromoCode.End>
            </PromoCode.Pill>
          </PromoCode.Field>
        </PromoCode>
      </div>
    ));
    await flush();
    q<HTMLInputElement>("[data-promo-input]").focus();
    await flush();
    const button = q("[data-promo-apply]");
    expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
    expect(q("[data-promo-pill]").style.getPropertyValue("--promo-code-end")).toBe(`${button.offsetWidth}px`);
    expect(button.offsetWidth).toBeGreaterThan(100);
  });

  it("runs handlers of an app first, and can be used from anywhere inside", async () => {
    const heard: string[] = [];
    const Buttons = () => {
      const promo = usePromoCode();
      return (
        <>
          <button type="button" id="go" onClick={() => promo.apply("ten")}>
            {promo.state()}
          </button>
          <button type="button" id="open" onClick={promo.open} />
          <button type="button" id="gone" onClick={promo.remove} />
        </>
      );
    };
    const element = signal<HTMLElement | null>(null);
    await show(() => (
      <PromoCode onApply={(code) => (heard.push(code), TEN)} ref={element as never} style={{ opacity: "0.9" }}>
        <Buttons />
        <PromoCode.Field>
          <PromoCode.Pill>
            <PromoCode.Input onKeyDown={(event) => (heard.push(event.key), event.preventDefault())} />
            <PromoCode.End>
              <PromoCode.Apply isDisabled />
              <PromoCode.Remove onClick={(event) => (heard.push("remove"), event.preventDefault())} />
            </PromoCode.End>
          </PromoCode.Pill>
        </PromoCode.Field>
      </PromoCode>
    ));
    expect(element()).toBe(q("[data-promo-code]"));
    await click("#open");
    const input = q<HTMLInputElement>("[data-promo-input]");
    expect([q("#go").textContent, document.activeElement === input]).toEqual(["editing", true]);
    input.value = "X";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(q<HTMLButtonElement>("[data-promo-apply]").disabled).toBe(true);
    expect(heard).toEqual(["Enter"]);
    await click("#go");
    expect(heard).toEqual(["Enter", "TEN"]);
    await click("[data-promo-remove]");
    expect([heard.at(-1), q("#go").textContent]).toEqual(["remove", "accepted"]);
    await click("#gone");
    expect(q("#go").textContent).toBe("idle");
  });

  it("says who is missing", () => {
    expect(() => render(() => <PromoCode.Line amount={1}>Total</PromoCode.Line>)).toThrow("PromoCode.Line outside PromoCode");
    expect(() => render(() => <PromoCode.Offer code="A" />)).toThrow("PromoCode.Offer outside PromoCode");
  });
});

describe("MoneyPots", () => {
  const TWO = [
    { id: "trip", name: "Trip", amount: 40000, goal: 80000 },
    { id: "bike", name: "Bike", amount: 20000 },
  ];
  const pot = (id: string) => q<HTMLButtonElement>(`[data-pot=${id}]`);

  it("shows a pot that comes later, which takes a drop, and forgets one that went away", async () => {
    const pots = signal(TWO);
    const moves: unknown[] = [];
    await show(() => <MoneyPots pots={pots()} locale="en-US" onMove={(...move) => moves.push(move)} />);
    const trip = pot("trip");
    pots.set([{ id: "roof", name: "Roof", amount: 0, goal: 10000 }, TWO[0]!]);
    await until(() => all("[data-pot]").length === 2 && !!q("[data-pot=roof]"));
    expect(pot("trip")).toBe(trip);
    trip.click();
    pot("roof").click();
    await until(() => moves.length === 1);
    expect(moves).toEqual([["trip", "roof", 5000]]);
    await until(() => q("[data-pot=roof] [data-pot-amount]").textContent === "$50");
    pots.set([
      { id: "roof", name: "Attic", amount: 5000, goal: 5000 },
      { ...TWO[0]!, amount: 35000 },
    ]);
    await flush();
    expect(pot("roof").textContent).toContain("Attic");
    expect(pot("roof").getAttribute("aria-label")).toBe("Attic, $50 of $50");
    expect(pot("roof").textContent).toContain("of $50");
  });

  it("keeps the picture of an app while the water moves, and draws a pot by its state", async () => {
    await show(() => (
      <MoneyPots pots={TWO} locale="en-US" defaultAmount={40000}>
        <MoneyPots.Pots>
          {(one) =>
            one().id === "trip" ? (
              <MoneyPots.Pot pot={one()}>
                <MoneyPots.Tank>
                  <i id="picture" />
                </MoneyPots.Tank>
                <MoneyPots.PotName>
                  <b>To Lisbon</b>
                </MoneyPots.PotName>
              </MoneyPots.Pot>
            ) : (
              <MoneyPots.Pot pot={one()}>
                {(state) => <em>{`${state.name()} ${state.amount()} ${Math.round(state.share() * 100)}% ${state.isHeld() ? "held" : ""}`}</em>}
              </MoneyPots.Pot>
            )
          }
        </MoneyPots.Pots>
      </MoneyPots>
    ));
    const picture = q("#picture");
    expect(q("em").textContent).toBe("Bike $200 33% ");
    pot("bike").click();
    await flush();
    expect(q("em").textContent).toBe("Bike $0 0% held");
    pot("trip").click();
    await until(() => pot("trip").getAttribute("aria-label") === "Trip, $600 of $800");
    expect(q("[data-pot-tank]").hasAttribute("data-moving")).toBe(true);
    expect(q("#picture")).toBe(picture);
    expect(q("b").textContent).toBe("To Lisbon");
    expect(all("[data-slot=money-pots-hint], [data-slot=money-pots-drops]").length).toBe(0);
  });

  it("moves with a button and a size of the app, one drop at a time", async () => {
    const amount = signal(1000);
    const log: unknown[] = [];
    const Fill = () => {
      const pots = useMoneyPots();
      return (
        <>
          <button type="button" id="fill" onClick={() => void pots.move("bike", "trip").then((isGood) => log.push(isGood))} />
          <p id="now">{`${pots.amount("trip")} ${pots.held()} ${pots.message()}`}</p>
        </>
      );
    };
    await show(() => (
      <MoneyPots
        pots={TWO}
        locale="en-US"
        amount={amount}
        onAmountChange={(next) => log.push(next)}
        onMove={(...move) => log.push(move)}
        onEvent={({ type }) => log.push(type)}
      >
        <MoneyPots.Pots />
        <MoneyPots.Drops>{(size) => <MoneyPots.Drop amount={size()}>{size() / 100}</MoneyPots.Drop>}</MoneyPots.Drops>
        <Fill />
      </MoneyPots>
    ));
    expect(q("#now").textContent).toBe("40000 null ");
    all("[data-slot=money-pots-size]")[2]!.click();
    await flush();
    expect([amount(), log.splice(0)]).toEqual([10000, [10000]]);
    expect(all("[data-slot=money-pots-size]").map((one) => one.getAttribute("aria-pressed"))).toEqual(["false", "false", "true"]);
    amount.set(3000);
    await flush();
    q("#fill").click();
    await flush();
    expect(q("#now").textContent).toBe("40000 bike ");
    await until(() => log.length === 3);
    expect(log).toEqual(["move", ["bike", "trip", 3000], true]);
    expect(q("#now").textContent).toBe("43000 null $30 from Bike to Trip");
  });

  it("says no together with the app", async () => {
    const element = signal<HTMLElement | null>(null);
    await show(() => (
      <MoneyPots pots={TWO} ref={element as never}>
        <MoneyPots.Pots>{(one) => <MoneyPots.Pot pot={one()} disabled={one().id === "bike"} onClick={(event) => event.preventDefault()} />}</MoneyPots.Pots>
      </MoneyPots>
    ));
    expect(element()).toBe(q("[data-money-pots]"));
    expect([pot("trip").disabled, pot("bike").disabled]).toEqual([false, true]);
    pot("trip").click();
    await flush();
    expect(element()!.hasAttribute("data-held")).toBe(false);
    expect(() => render(() => <MoneyPots.Pots />)).toThrow("MoneyPots.Pots outside MoneyPots");
  });
});

describe("PriceTicker", () => {
  const ITEMS = [
    { id: "fern", name: "Fern", price: 20, open: 20 },
    { id: "moss", name: "Moss", price: 10, open: 10 },
  ];
  const row = (id: string) => q(`[data-price-row=${id}]`);
  const ids = () => all("[data-price-row]").map((one) => one.dataset.priceRow);

  it("leaves a star and a logo of the app alone while rows overtake", async () => {
    const items = signal(ITEMS);
    const stars: string[] = [];
    const opened: string[] = [];
    await show(() => (
      <PriceTicker items={items()} locale="en-US" sort="move" onAction={(id) => opened.push(id)}>
        <PriceTicker.List>
          {(item) => (
            <PriceTicker.Row item={item()}>
              {(state) => (
                <>
                  <img alt="" />
                  <PriceTicker.RowWords />
                  <em>{`${state.price()} ${state.change()} ${state.isDown() ? "down" : "up"}`}</em>
                  <button type="button" class="star" onClick={() => stars.push(state.id)} />
                </>
              )}
            </PriceTicker.Row>
          )}
        </PriceTicker.List>
      </PriceTicker>
    ));
    await sleep(100);
    const [star, logo] = [row("moss").querySelector<HTMLElement>(".star")!, row("moss").querySelector("img")];
    items.set([ITEMS[0]!, { ...ITEMS[1]!, price: 11 }]);
    await until(() => row("moss").querySelector("em")!.textContent === "11.00 +10.0% up");
    await until(() => ids().join() === "moss,fern");
    expect(row("moss").querySelector(".star")).toBe(star);
    expect(row("moss").querySelector("img")).toBe(logo);
    star.click();
    expect([stars, opened]).toEqual([["moss"], []]);
    row("fern").querySelector<HTMLElement>("[data-action]")!.click();
    expect(opened).toEqual(["fern"]);
  });

  it("is paused by a signal, by its button and by a button of the app", async () => {
    const isPaused = signal(false);
    const items = signal(ITEMS);
    const log: boolean[] = [];
    const Outside = () => {
      const { isPaused: now, order, setPaused } = usePriceTicker();
      return <button type="button" id="own" onClick={() => setPaused(!now())}>{`${now()} ${order().join()}`}</button>;
    };
    await show(() => (
      <PriceTicker isPaused={isPaused} items={items()} locale="en-US" onPausedChange={(next) => log.push(next)}>
        <PriceTicker.Head>
          <PriceTicker.PauseButton />
          <Outside />
        </PriceTicker.Head>
        <PriceTicker.List />
      </PriceTicker>
    ));
    await sleep(100);
    q("#own").click();
    await flush();
    expect([isPaused(), log, q("#own").textContent]).toEqual([true, [true], "true fern,moss"]);
    items.set([{ ...ITEMS[0]!, price: 25 }, ITEMS[1]!]);
    await sleep(150);
    expect(row("fern").querySelector("[data-price-value]")!.textContent).toBe("20.00");
    q("[data-slot=price-ticker-pause]").click();
    await flush();
    expect([isPaused(), log]).toEqual([false, [true, false]]);
    await until(() => row("fern").querySelector("[data-price-value]")!.textContent === "25.00");
  });

  it("shows a row that comes later at its place", async () => {
    const items = signal(ITEMS);
    await show(() => <PriceTicker items={items()} locale="en-US" />);
    await sleep(100);
    const fern = row("fern");
    items.set([...ITEMS, { id: "alder", name: "Alder", price: 5, open: 4 }]);
    await flush();
    expect(row("alder").style.transform).toBe("translateY(200%)");
    expect(row("alder").querySelector("[data-price-value]")!.textContent).toBe("5.00");
    await sleep(100);
    expect(row("fern")).toBe(fern);
    expect(() => render(() => <PriceTicker.Row item={ITEMS[0]!} />)).toThrow("PriceTicker.Row outside PriceTicker");
  });
});

describe("TransactionRow", () => {
  it("opens with an amount of two lines and a chip, keeps their nodes, and leaves no styles", async () => {
    const Toggle = () => {
      const { amount, isOpen, toggle } = useTransactionRow();
      return <button type="button" id="hide" onClick={() => toggle(false)}>{`${amount()} ${isOpen()}`}</button>;
    };
    await show(() => (
      <TransactionRow title="Hotel Alma" amount={-12000} currency="EUR" locale="en-US">
        {() => (
          <>
            <TransactionRow.Head>
              <TransactionRow.Thumb />
              <TransactionRow.Name>
                <TransactionRow.Title />
                <i id="chip">Trip</i>
              </TransactionRow.Name>
              <TransactionRow.Amount>
                <span style={{ display: "block", height: "24px" }}>120</span>
                <span style={{ display: "block", height: "20px" }}>130</span>
              </TransactionRow.Amount>
            </TransactionRow.Head>
            <TransactionRow.Receipt>
              <Toggle />
            </TransactionRow.Receipt>
          </>
        )}
      </TransactionRow>
    ));
    const chip = q("#chip");
    expect(q("#hide").textContent).toBe("-€120.00 false");
    q("[data-transaction-head]").click();
    await flush();
    expect(q("#hide").textContent).toBe("-€120.00 true");
    expect(q("[data-transaction-row]").style.getPropertyValue("--transaction-row-amount-height")).toBe("44px");
    await sleep(900);
    q("#hide").click();
    await sleep(900);
    expect(q("[data-transaction-row]").hasAttribute("data-open")).toBe(false);
    expect(q("[data-transaction-amount]").getAttribute("style") ?? "").toBe("");
    expect(q("[data-transaction-row]").getAttribute("style")!.replaceAll(" ", "")).toBe("--transaction-row-scale:1.7;");
    expect(q("#chip")).toBe(chip);
  });

  it("lets a handler of the app say no, and opens a receipt that is loaded later", async () => {
    const isLocked = signal(true);
    const text = signal<string | undefined>(undefined);
    await show(() => (
      <TransactionRow title="Hotel" amount={-1} isExpandable onKeyDown={(event) => event.key === "Escape" && isLocked() && event.preventDefault()}>
        {text()}
      </TransactionRow>
    ));
    const head = q("[data-transaction-head]");
    head.click();
    expect(head.getAttribute("aria-expanded")).toBe("true");
    text.set("Room 12");
    await flush();
    expect(q("[data-transaction-more]").textContent).toBe("Room 12");
    const escape = () => head.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    escape();
    expect(head.getAttribute("aria-expanded")).toBe("true");
    isLocked.set(false);
    escape();
    expect(head.getAttribute("aria-expanded")).toBe("false");
    expect(() => render(() => <TransactionRow.Head />)).toThrow("TransactionRow.Head outside TransactionRow");
  });
});
