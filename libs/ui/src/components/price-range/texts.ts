import type { PriceRangeContextValue } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { PriceRangeRootProps } from "./root.tsx";

/** How words and prices are written, for the root, its parts and the behaviour. */
type Texts = Pick<PriceRangeContextValue, "label" | "money">;

/** Reads words, currency and language from the props, with what is usual here where the app says nothing. */
export function createTexts(
  props: Pick<PriceRangeRootProps, "currency" | "labels" | "locale">,
  nearestLocale: string,
): Texts {
  const texts: Texts = {
    label: (key) => props.labels?.[key] ?? DEFAULT_LABELS[key],
    money: () => ({ currency: props.currency ?? "USD", locale: props.locale ?? nearestLocale }),
  };
  return texts;
}
