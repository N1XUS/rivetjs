// PaymentCard: a bank card that is thrown round, tells its details when the app hands them over, and freezes. Spec:
// docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachPaymentCard` + `settleDigits` of `@rivetjs/cdk/payment-card`; this file is markup, words, the details, copying
//   and the promise of freezing.
// - Number and code are asked for when the card turns, and are in the page only until the front lies still again. The server never
//   renders them.
// - Nothing runs before the first touch, except for a card that arrives frozen: its frost is drawn once it can be seen.
import { copyWithStatus, clearCopyStatus } from "@rivetjs/cdk/clipboard";
import type { CopyStatus } from "@rivetjs/cdk/clipboard";
import { attachPaymentCard, settleDigits } from "@rivetjs/cdk/payment-card";
import type { PaymentCardController } from "@rivetjs/cdk/payment-card";
import { stopTextSwap, swapText } from "@rivetjs/cdk/text-transition";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, Copy, Nfc, RotateCw, Snowflake, X } from "lucide";

import { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = paymentCardVariants();

/** What only the bank knows. */
interface PaymentCardDetails {
  /** With or without spaces. */
  number: string;
  /** The code beside the signature. */
  code: string;
}

interface PaymentCardLabels {
  /** Turns the card to its details. */
  details: string;
  /** Turns it back. */
  front: string;
  freeze: string;
  unfreeze: string;
  /** Under the card while it is frozen. */
  frozen: string;
  number: string;
  holder: string;
  expiry: string;
  code: string;
  /** Name of a button that copies. */
  copy: (what: string, value: string) => string;
  copied: (what: string) => string;
  notCopied: string;
  /** For a screen reader, when the details have come. */
  revealed: string;
  /** In place of the number when `onReveal` was rejected. A press asks again. */
  notRevealed: string;
  notFrozen: string;
  notUnfrozen: string;
}

const LABELS: PaymentCardLabels = {
  details: "Details",
  front: "Front",
  freeze: "Freeze",
  unfreeze: "Unfreeze",
  frozen: "Frozen. Nobody can pay with it.",
  number: "Card number",
  holder: "Name",
  expiry: "Valid to",
  code: "Code",
  copy: (what, value) => `Copy ${what.toLowerCase()}, ${value}`,
  copied: (what) => `${what} copied`,
  notCopied: "Couldn’t copy. Try again.",
  revealed: "Card details shown",
  notRevealed: "No details. Try again",
  notFrozen: "Couldn’t freeze the card. Try again.",
  notUnfrozen: "Couldn’t unfreeze the card. Try again.",
};

type Field = "number" | "holder" | "expiry" | "code";

interface PaymentCardRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** The name of the card, printed on it. */
  label: string;
  last4: string;
  /** As it is printed, `09/29`. */
  expiry: string;
  holder: string;
  /** Address of the picture on the card. Without it the card has the accent colour. */
  art?: string;
  /** Under the card at rest: a limit, where it works. */
  note?: string;
  /**
   * Hands over the number and the code. Called each time the card turns to its back; the card waits for the promise and forgets the
   * details when it has turned back. Ask for a passkey or the like here. Without it the back shows no number.
   */
  onReveal?: () => PaymentCardDetails | Promise<PaymentCardDetails>;
  /** `true`, an accessor or a two-way Signal. */
  isFrozen?: boolean | Signal<boolean> | (() => boolean);
  defaultFrozen?: boolean;
  /** Freezes or unfreezes. The button waits for the promise, and the frost comes only when it is done. */
  onFreezeChange?: (isFrozen: boolean) => unknown;
  /** It lies on this side. */
  onTurn?: (isBack: boolean) => void;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<PaymentCardLabels>;
  /** More buttons beside Details and Freeze. */
  children?: Content;
  class?: string;
}

const HIDDEN_CODE = "•••";
/** An answer that comes at once would only flash. */
const LEAST_WAIT = 450;
const MESSAGE = 1900;

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
/** `4000001234562841` as it is printed, `4000 0012 3456 2841`. */
const inGroups = (number: string): string =>
  number
    .replace(/\s/g, "")
    .replace(/(.{4})/g, "$1 ")
    .trim();

const PaymentCardFrost = (props: { onSeen: () => void }): JSX.Element => {
  const mark = createRef<HTMLSpanElement>();
  clientEffect(() => props.onSeen(), { when: "visible" });
  return <span ref={mark} aria-hidden="true" class={SLOTS.sight()} />;
};

const PaymentCardRoot = (props: PaymentCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "art",
    "children",
    "class",
    "defaultFrozen",
    "expiry",
    "holder",
    "isFrozen",
    "isSilent",
    "label",
    "labels",
    "last4",
    "note",
    "onFreezeChange",
    "onReveal",
    "onTurn",
  ]);
  const root = createRef<HTMLDivElement>();
  const digits = createRef<HTMLSpanElement>();
  const code = createRef<HTMLSpanElement>();
  const line = createRef<HTMLSpanElement>();
  const turnLabel = createRef<HTMLSpanElement>();
  const freezeLabel = createRef<HTMLSpanElement>();
  const words = <K extends keyof PaymentCardLabels>(key: K): PaymentCardLabels[K] => local.labels?.[key] ?? LABELS[key];

  /** Which way it is turning, and what is on the back. */
  const isTurned = signal(false);
  const reveal = signal<"hidden" | "loading" | "shown" | "failed">("hidden");
  const details = signal<PaymentCardDetails | null>(null);
  const own = signal(untrack(() => local.defaultFrozen ?? false));
  const frozen = (): boolean => {
    const given = local.isFrozen;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  const isBusy = signal(false);
  const copied = signal<{ field: Field; status: CopyStatus } | null>(null);
  /** For a moment under the card, and what a screen reader says. */
  const message = signal("");
  const said = signal("");
  const noteText = (): string => message() || (frozen() ? words("frozen") : (local.note ?? ""));
  const mask = (): string => `•••• •••• •••• ${local.last4}`;

  let quiet: ReturnType<typeof setTimeout> | undefined;
  const say = (text: string, isSeen = true): void => {
    clearTimeout(quiet);
    said.set(text);
    message.set(isSeen ? text : "");
    quiet = setTimeout(() => {
      message.set("");
      said.set("");
    }, MESSAGE);
  };

  /* Details */
  let request = 0;
  const hide = (): void => {
    request++;
    reveal.set("hidden");
    details.set(null);
    copied.set(null);
    const number = digits();
    if (!number) return;
    stopTextSwap(number);
    settleDigits(number, untrack(mask), true);
    settleDigits(code()!, HIDDEN_CODE, true);
  };
  const ask = async (): Promise<void> => {
    const load = untrack(() => local.onReveal);
    if (!load || untrack(reveal) === "loading" || untrack(reveal) === "shown") return;
    const mine = ++request;
    const number = digits()!;
    if (untrack(reveal) === "failed") swapText(number, untrack(mask));
    reveal.set("loading");
    try {
      const next = await load();
      if (mine !== request) return;
      details.set(next);
      reveal.set("shown");
      stopTextSwap(number);
      settleDigits(number, inGroups(next.number));
      settleDigits(code()!, next.code);
      say(
        untrack(() => words("revealed")),
        false,
      );
    } catch {
      if (mine !== request) return;
      const text = untrack(() => words("notRevealed"));
      reveal.set("failed");
      swapText(number, text);
      said.set(text);
    }
  };

  let card: PaymentCardController | undefined;
  const attach = (): PaymentCardController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      if (card) return card;
      card = attachPaymentCard(element, {
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onAim(isBack) {
          isTurned.set(isBack);
          if (isBack) void ask();
        },
        onRest(isBack) {
          if (!isBack) hide();
          local.onTurn?.(isBack);
        },
      });
      card.freeze(frozen(), true);
      return card;
    });
  clientEffect(
    () => {
      const next = frozen();
      attach()?.freeze(next);
    },
    { when: "interaction" },
  );
  /* The words that change, each in its place. */
  clientEffect(
    () => {
      const text = noteText();
      if (line()) swapText(line()!, text);
    },
    { when: "interaction" },
  );
  clientEffect(
    () => {
      const text = words(isTurned() ? "front" : "details");
      if (turnLabel()) swapText(turnLabel()!, text, { animation: "letters" });
    },
    { when: "interaction" },
  );
  clientEffect(
    () => {
      const text = words(frozen() ? "unfreeze" : "freeze");
      if (freezeLabel()) swapText(freezeLabel()!, text, { animation: "letters" });
    },
    { when: "interaction" },
  );

  const freeze = async (): Promise<void> => {
    if (untrack(isBusy)) return;
    const next = !untrack(frozen);
    try {
      const answer = local.onFreezeChange?.(next);
      if (answer instanceof Promise) {
        isBusy.set(true);
        await Promise.all([answer, pause(LEAST_WAIT)]);
      }
      untrack(() => {
        const given = local.isFrozen;
        if (given === undefined) own.set(next);
        else if (typeof given === "function" && "set" in given) given.set(next);
        say(next ? words("frozen") : words("unfreeze"), false);
      });
    } catch {
      say(untrack(() => words(next ? "notFrozen" : "notUnfrozen")));
    } finally {
      isBusy.set(false);
    }
  };

  const valueOf = (field: Field): string => {
    const known = details();
    if (field === "holder" || field === "expiry") return local[field];
    return known ? (field === "number" ? inGroups(known.number) : known.code) : "";
  };
  const press = (field: Field, event: MouseEvent): void => {
    if (field === "number" && untrack(reveal) === "failed") return void ask();
    const button = event.currentTarget as HTMLElement;
    const what = untrack(() => words(field));
    void copyWithStatus(button, {
      text: untrack(() => valueOf(field)).replace(field === "number" ? /\s/g : /$^/, ""),
      copiedFor: MESSAGE,
      refusedFor: MESSAGE,
      onStatus(status) {
        if (status) {
          copied.set({ field, status });
          say(untrack(() => (status === "copied" ? words("copied")(what) : words("notCopied"))));
        } else if (untrack(copied)?.field === field) copied.set(null);
      },
    });
  };
  onCleanup(() => {
    request++;
    clearTimeout(quiet);
    card?.destroy();
    for (const button of root()?.querySelectorAll("[data-card-detail]") ?? []) clearCopyStatus(button);
  });

  const first = untrack(() => ({
    isFrozen: frozen(),
    mask: mask(),
    note: noteText(),
    freeze: words(frozen() ? "unfreeze" : "freeze"),
    details: words("details"),
  }));
  const isFreezable = untrack(() => local.onFreezeChange !== undefined || local.isFrozen !== undefined || local.defaultFrozen !== undefined);

  const renderArt = (): JSX.Element => (
    <>
      <span class={SLOTS.art()}>{local.art ? <img alt="" class={SLOTS.picture()} draggable={false} src={local.art} /> : null}</span>
      <span class={SLOTS.scrim()} />
      <span class={SLOTS.frost()} data-card-frost="" />
    </>
  );
  const marks = (): JSX.Element => (
    <span aria-hidden="true" class={SLOTS.detailIcon()}>
      <Icon icon={Copy} />
      <Icon icon={Check} />
      <Icon icon={X} />
    </span>
  );
  const statusOf = (field: Field): CopyStatus | undefined => {
    const now = copied();
    return now?.field === field ? now.status : undefined;
  };
  return (
    <div
      {...rest}
      ref={root}
      class={paymentCardVariants().base({ class: local.class })}
      data-art={local.art ? "true" : undefined}
      data-frozen={frozen() ? "true" : undefined}
      data-payment-card=""
      data-reveal={reveal()}
      data-slot="payment-card"
      data-turned={isTurned() ? "true" : undefined}
    >
      <div
        aria-label={local.label}
        class={SLOTS.stage()}
        data-card-stage=""
        data-slot="payment-card-stage"
        role="group"
        onClick={(event) => attach()?.press(event)}
        onPointerDown={(event) => attach()?.press(event)}
      >
        <div class={SLOTS.body()} data-card-body="">
          <div class={SLOTS.face()} data-card-face="front" data-slot="payment-card-front">
            {renderArt()}
            <div class={SLOTS.content()}>
              <div class={SLOTS.row()}>
                <span class={SLOTS.title()}>{local.label}</span>
                <Icon aria-hidden="true" icon={Nfc} size={24} />
              </div>
              <div class={SLOTS.row()}>
                <span class={SLOTS.number()}>•••• {local.last4}</span>
                <span class={SLOTS.small()}>{local.expiry}</span>
              </div>
            </div>
          </div>
          <div class={SLOTS.face()} data-card-face="back" data-slot="payment-card-back">
            {renderArt()}
            <span class={SLOTS.strip()} />
            <div class={SLOTS.content()}>
              <button
                type="button"
                aria-label={
                  reveal() === "shown"
                    ? words("copy")(words("number"), valueOf("number"))
                    : reveal() === "failed"
                      ? words("notRevealed")
                      : `${words("number")}, ${local.last4}`
                }
                class={SLOTS.detail()}
                data-card-detail="number"
                data-copy={statusOf("number")}
                data-slot="payment-card-number"
                disabled={reveal() === "hidden" || reveal() === "loading"}
                onClick={(event) => press("number", event)}
              >
                <span ref={digits} class={SLOTS.number()}>
                  {first.mask}
                </span>
                {marks()}
                <span aria-hidden="true" class={SLOTS.retryIcon()}>
                  <Icon icon={RotateCw} />
                </span>
              </button>
              <div class={SLOTS.foot()}>
                {(["holder", "expiry", "code"] as const).map((field) => (
                  <button
                    type="button"
                    aria-label={field === "code" && reveal() !== "shown" ? words("code") : words("copy")(words(field), valueOf(field))}
                    class={SLOTS.detail()}
                    data-card-detail={field}
                    data-copy={statusOf(field)}
                    data-slot={`payment-card-${field}`}
                    disabled={field === "code" && reveal() !== "shown"}
                    onClick={(event) => press(field, event)}
                  >
                    <span class={SLOTS.detailName()}>
                      {words(field)}
                      {marks()}
                    </span>
                    {field === "code" ? (
                      <span ref={code} class={SLOTS.detailText()}>
                        {HIDDEN_CODE}
                      </span>
                    ) : (
                      <span class={SLOTS.detailText()}>{local[field]}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        {first.isFrozen ? <PaymentCardFrost onSeen={() => void attach()} /> : null}
      </div>
      <p aria-hidden={message() ? "true" : undefined} class={SLOTS.note()} data-slot="payment-card-note">
        <span ref={line} class={SLOTS.noteText()}>
          {first.note}
        </span>
      </p>
      <span class={SLOTS.hidden()} data-slot="payment-card-status" role="status">
        {said()}
      </span>
      <div class={SLOTS.actions()} data-slot="payment-card-actions">
        <button type="button" class={SLOTS.action()} data-slot="payment-card-turn" onClick={() => attach()?.turn()}>
          <span class={SLOTS.actionLabel()} data-one={first.details} data-other={words("front")}>
            <Icon icon={RotateCw} class={SLOTS.actionIcon()} />
            <span ref={turnLabel} class={SLOTS.actionText()}>
              {first.details}
            </span>
          </span>
        </button>
        {isFreezable ? (
          <button type="button" aria-busy={isBusy() ? "true" : undefined} class={SLOTS.action()} data-slot="payment-card-freeze" onClick={() => void freeze()}>
            <span class={SLOTS.actionLabel()} data-one={first.freeze} data-other={words(first.isFrozen ? "freeze" : "unfreeze")}>
              <Icon icon={Snowflake} class={SLOTS.actionIcon()} />
              <span ref={freezeLabel} class={SLOTS.actionText()}>
                {first.freeze}
              </span>
            </span>
          </button>
        ) : null}
        {local.children}
      </div>
    </div>
  );
};

export { PaymentCardRoot };
export type { PaymentCardDetails, PaymentCardLabels, PaymentCardRootProps };
