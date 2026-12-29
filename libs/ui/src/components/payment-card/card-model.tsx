import { attachPaymentCard } from "@rivetjs/cdk/payment-card";
import type { PaymentCardController } from "@rivetjs/cdk/payment-card";
import { signal, untrack } from "@rivetjs/reactivity";

import type { PaymentCardField, PaymentCardOwnProps } from "./card-props.ts";
import type { DetailPress, PaymentCardContextValue, PaymentCardState } from "./context.ts";
import { createCopying } from "./copying.tsx";
import { createFreezing } from "./freezing.tsx";
import { createWords } from "./labels.ts";
import { createMessage } from "./message.tsx";
import { createFindPiece } from "./pieces.ts";
import type { FindPiece } from "./pieces.ts";
import { createPrintedNumbers, withoutSpaces } from "./printed.ts";
import { createSecrets } from "./secrets.tsx";

/** Everything a card knows and can do, for the root. */
export interface CardModel {
  /** What all parts of the card get from the root. */
  context: PaymentCardContextValue;
  /** Finds a text of ours that changes. */
  find: FindPiece;
  /** Attaches the behavior once, and gives it. Nothing without the element of the root. */
  attach: () => PaymentCardController | undefined;
  /** Stops everything that is still on its way. */
  destroy: () => void;
}

/** Puts together what a card does: turning, the details, freezing, copying and the messages. */
export function createCardModel(
  props: PaymentCardOwnProps,
  root: () => HTMLElement | null | undefined,
): CardModel {
  const words = createWords(() => props.labels);
  const find = createFindPiece(root);
  const printed = createPrintedNumbers(props);
  const message = createMessage();
  const secrets = createSecrets({ props, find, words, printed, message });
  const freezing = createFreezing(props, words, message);
  const copying = createCopying(words, message);
  const isTurned = signal(false);
  let controller: PaymentCardController | undefined;

  /** Attaches the behavior once, and gives it. */
  const attach = (): PaymentCardController | undefined => {
    const element = untrack(root);
    if (!element || controller) return element ? controller : undefined;
    controller = attachPaymentCard(element, {
      get isSilent() {
        return untrack(() => props.isSilent);
      },
      onAim(isBack) {
        isTurned.set(isBack);
        if (isBack) void secrets.ask();
      },
      onRest(isBack) {
        if (!isBack) {
          secrets.forget();
          copying.forget();
        }
        props.onTurn?.(isBack);
      },
    });
    controller.freeze(untrack(freezing.isFrozen), true);
    return controller;
  };

  /** Gives the text of a detail, empty while it is a secret. */
  const valueOf = (field: PaymentCardField): string => {
    const known = secrets.details();
    if (field === "holder" || field === "expiry") return props[field];
    if (!known) return "";
    return field === "number" ? printed.grouped(known.number) : known.code;
  };

  /** Tells whether a press on the number asks for it again. */
  const canAskAgain = (key: string): boolean => key === "number" && untrack(secrets.reveal) === "failed";

  /** Copies what a detail stands for, or asks for the details again. */
  const press = ({ button, key, name, value }: DetailPress): void => {
    if (value !== undefined || !isField(key))
      return copying.copy({ owner: button, key, name, text: value ?? "" });
    if (canAskAgain(key)) return void secrets.ask();
    const text = untrack(() => valueOf(key));
    copying.copy({ owner: button, key, name, text: key === "number" ? withoutSpaces(text) : text });
  };

  const card: PaymentCardState = {
    isBack: isTurned,
    reveal: secrets.reveal,
    details: secrets.details,
    isFrozen: freezing.isFrozen,
    isBusy: freezing.isBusy,
    message: message.seen,
    turn: (isBack) => attach()?.turn(isBack),
    freeze: () => void freezing.toggle(),
    copy(field) {
      const element = untrack(root);
      const isEmpty = untrack(() => valueOf(field)) === "";
      if (!element || (isEmpty && !canAskAgain(field))) return;
      const button = element.querySelector<HTMLElement>(`[data-card-detail="${field}"]`) ?? element;
      press({ button, key: field, name: untrack(() => words(field)) });
    },
  };

  const context: PaymentCardContextValue = {
    card,
    words,
    label: () => props.label,
    last4: () => props.last4,
    expiry: () => props.expiry,
    art: () => props.art,
    note: () => message.seen() || (freezing.isFrozen() ? words("frozen") : (props.note ?? "")),
    said: message.said,
    mask: printed.mask,
    hiddenCode: printed.hiddenCode,
    valueOf,
    statusOf: copying.statusOf,
    press,
    pressStage: (event) => attach()?.press(event),
    wake: () => void attach(),
    isFreezable: untrack(() => hasFreezing(props)),
    wasFrozen: untrack(freezing.isFrozen),
  };

  const model: CardModel = {
    context,
    find,
    attach,
    destroy() {
      secrets.destroy();
      message.destroy();
      controller?.destroy();
      copying.destroy(untrack(root));
    },
  };
  return model;
}

/** Tells whether an app has given anything that has to do with freezing. */
const hasFreezing = ({ onFreezeChange, isFrozen, defaultFrozen }: PaymentCardOwnProps): boolean =>
  [onFreezeChange, isFrozen, defaultFrozen].some((prop) => prop !== undefined);

/** Tells a field of the card from the name of a detail that an app has added. */
const isField = (key: string): key is PaymentCardField =>
  key === "number" || key === "holder" || key === "expiry" || key === "code";
