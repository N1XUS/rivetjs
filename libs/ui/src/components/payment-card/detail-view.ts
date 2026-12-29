import { untrack } from "@rivetjs/reactivity";

import type { PaymentCardField } from "./card-props.ts";
import type { PaymentCardContextValue } from "./context.ts";

/** What a detail shows and says, read from the state of the card. */
export interface DetailView {
  /** Tells the detail from others: its field, or the name an app gave it. */
  key: string;
  /** Its name, in the words of the app. */
  name: () => string;
  /** What it stands for, empty while it is a secret. */
  value: () => string;
  /** Names the button for a screen reader: what a press does, and to what. */
  label: () => string;
  /** Whether there is nothing to press yet. */
  isOff: () => boolean;
  /** The text at the moment it is drawn: whoever draws it later finds what the card shows by now. */
  first: () => string;
}

/** The props of a detail that say what it stands for. */
interface DetailSource {
  /** One of the four the card knows. */
  field?: PaymentCardField;
  /** The name of a detail that an app has added. */
  name?: string;
  /** What a detail of the app copies. */
  value?: string;
}

/** Creates the view of one detail from its live props. */
export function createDetailView(props: DetailSource, context: PaymentCardContextValue): DetailView {
  const { card, hiddenCode, last4, mask, valueOf, words } = context;
  const { reveal } = card;
  const field = untrack(() => props.field);
  const view: DetailView = {
    key: field ?? untrack(() => props.name ?? ""),
    name: () => (field ? words(field) : (props.name ?? "")),
    value: () => (field ? valueOf(field) : (props.value ?? "")),
    label() {
      const isShown = reveal() === "shown";
      if (field === "number" && reveal() === "failed") return words("notRevealed");
      if (field === "number" && !isShown) return `${view.name()}, ${last4()}`;
      if (field === "code" && !isShown) return view.name();
      return words("copy")(view.name(), view.value());
    },
    isOff() {
      if (field === "number") return reveal() === "hidden" || reveal() === "loading";
      return field === "code" && reveal() !== "shown";
    },
    first: () =>
      untrack(() => {
        if (view.value()) return view.value();
        if (field !== "number") return hiddenCode();
        return reveal() === "failed" ? words("notRevealed") : mask();
      }),
  };
  return view;
}
