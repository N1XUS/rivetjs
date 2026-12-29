import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { formatMoney } from "@rivetjs/cdk/money";
import { attachPromoCode, normalizeCode } from "@rivetjs/cdk/promo-code";
import type { PromoAnswer, PromoCodeController, PromoReply, PromoState } from "@rivetjs/cdk/promo-code";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { createAnswerState } from "./answer-state.ts";
import type { AnswerProps } from "./answer-state.ts";
import { PromoCodeContext } from "./context.ts";
import type { PromoCodeContextValue, PromoNote } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { PromoCodeField } from "./field.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { PromoCodeLabels } from "./labels.ts";

const SLOTS = promoCodeVariants();

/** What an app passes to `PromoCode` to check codes and show their effect. */
export interface PromoCodeRootProps extends PartProps<"div">, AnswerProps {
  /**
   * Says whether a code is good: `accepted` with the amount it takes off, `refused` with the reason, or `waiting` with what is
   * missing. A rejected promise means that no answer came, and the code stays in the field.
   */
  onApply: (code: string) => PromoReply | Promise<PromoReply>;
  /** Called when the code is taken away. Return a promise, and the code comes back when it is rejected. */
  onRemove?: (code: string) => unknown;
  /** Called at each step of the pill: idle, editing, checking, accepted. */
  onStateChange?: (state: PromoState) => void;
  /** Makes a code of what is typed or pasted. @default capitals, without spaces */
  normalize?: (text: string) => string;
  /** The longest code somebody can type. @default 24 */
  maxLength?: number;
  /** ISO 4217 code of the currency for all amounts. @default "USD" */
  currency?: string;
  /** Language that numbers and amounts are written in. @default the nearest I18nProvider */
  locale?: string;
  /** Name in a form. The form gets what is in the field, also when nobody pressed Apply. */
  name?: string;
  /** Keeps people from opening, asking and removing. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks for accepted and refused codes. */
  isSilent?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<PromoCodeLabels>;
  /** The parts, in your order, with anything of yours between them. @default Field alone */
  children?: Content;
}

/** Holds the code and its answer, and connects the parts inside to the behaviour. */
export const PromoCodeRoot = (props: PromoCodeRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "answer",
    "children",
    "class",
    "code",
    "currency",
    "defaultAnswer",
    "defaultCode",
    "isDisabled",
    "isSilent",
    "labels",
    "locale",
    "maxLength",
    "name",
    "normalize",
    "onApply",
    "onRemove",
    "onStateChange",
    "ref",
  ]);
  const nearestLocale = useLocale().locale;
  const noteId = resumedId();
  const root = createRef<HTMLDivElement>();

  const answers = createAnswerState(local);
  const { code, answer } = answers;
  const first = firstLook(untrack(answer));
  const state = signal(first.state);
  const note = signal(first.note);
  const asked = signal("");

  /** The language for numbers: the prop, or the one around the component. */
  const locale = (): string => local.locale ?? nearestLocale;
  /** Writes an amount in the currency and language of this root. */
  const money = (amount: number): string =>
    formatMoney(amount, { currency: local.currency ?? "USD", locale: locale() });
  /** Looks up a text: the one of the app, or ours. */
  const label: PromoCodeContextValue["label"] = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];
  const options = createControllerOptions({
    props: local,
    answers,
    state,
    note,
    asked,
    label,
    money,
    locale,
  });
  let attached: PromoCodeController | undefined;
  /** Attaches the behaviour at its first use, so that a page nobody touches runs nothing. */
  const controller = (): PromoCodeController | undefined => {
    const element = root();
    return element && (attached ??= attachPromoCode(element, options));
  };
  clientEffect(
    () => {
      const [nextCode, nextAnswer] = [code(), answer()];
      untrack(() => controller()?.show(nextCode, nextAnswer));
    },
    { when: "interaction" },
  );
  onCleanup(() => attached?.destroy());

  const context: PromoCodeContextValue = {
    state,
    code,
    answer,
    open: () => controller()?.open(),
    apply: (next) => controller()?.apply(next),
    remove: () => controller()?.remove(),
    controller,
    label,
    money,
    note,
    noteId,
    asked,
    normalize: (text) => (local.normalize ?? normalizeCode)(text),
    name: () => local.name,
    maxLength: () => local.maxLength ?? 24,
    isDisabled: () => !!local.isDisabled,
  };
  return (
    <div
      data-slot="promo-code"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-note={first.note.kind ?? undefined}
      data-promo-code=""
      data-state={first.state}
    >
      <Provider token={PromoCodeContext} value={context}>
        {local.children ?? <PromoCodeField />}
      </Provider>
      <div role="status" class={SLOTS.status()} data-promo-status="" data-slot="promo-code-status" />
    </div>
  );
};

/** What the server draws before any script runs. */
interface FirstLook {
  /** Where the pill stands in the first picture. */
  state: PromoState;
  /** The reason under the field in the first picture. */
  note: PromoNote;
}

/** Works out what the server draws. From the first touch on, the controller writes state and note. */
const firstLook = (answer: PromoAnswer | null): FirstLook => {
  if (!answer) return { state: "idle", note: { kind: null, reason: "" } };
  if (answer.status === "accepted") return { state: "accepted", note: { kind: null, reason: "" } };
  return { state: "editing", note: { kind: answer.status, reason: answer.reason } };
};
