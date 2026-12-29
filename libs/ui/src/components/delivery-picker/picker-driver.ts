import { attachDeliveryPicker } from "@rivetjs/cdk/delivery-picker";
import type { DeliveryPickerController, DeliveryPickerOptions } from "@rivetjs/cdk/delivery-picker";
import { ownPart } from "@rivetjs/cdk/gestures";
import { untrack } from "@rivetjs/reactivity";

/** Holds the behaviour of one picker, from its first use to the end of the component. */
interface PickerDriver {
  /** Gives the behaviour, and attaches it at its first use, so that a page nobody touches runs nothing. */
  controller: () => DeliveryPickerController | undefined;
  /** Attaches it again when the app has drawn the days anew. Does nothing before the first use. */
  reconnect: () => void;
  /** Lets go of everything, when the component goes. */
  end: () => void;
}

/** Creates the driver for a root. `onAttach` is called before the picker writes anything into the page. */
export function createPickerDriver(
  root: () => HTMLElement | null | undefined,
  options: DeliveryPickerOptions,
  onAttach: () => void,
): PickerDriver {
  let picker: DeliveryPickerController | undefined;
  /** The days the picker holds. An app may take them away and draw them again. */
  let heldDays: Element | null = null;
  let isGone = false;

  /** Attaches the picker, or attaches it again when the days are others. */
  const attach = (): DeliveryPickerController | undefined => {
    const element = root();
    if (!element) return undefined;
    const days = ownPart(element, "[data-delivery-picker]", "[data-delivery-days]");
    if (days !== heldDays) {
      picker?.destroy();
      picker = undefined;
      heldDays = days;
    }
    if (!picker) {
      onAttach();
      picker = attachDeliveryPicker(element, options);
    }
    return picker;
  };

  const driver: PickerDriver = {
    controller: () => untrack(attach),
    reconnect() {
      if (picker) queueMicrotask(() => void (isGone || driver.controller()));
    },
    end() {
      isGone = true;
      picker?.destroy();
    },
  };
  return driver;
}

/** Makes the effect that draws everything again when something in `frame` is new, and not at its first run. */
export function createFrameWatch(frame: () => unknown[], controller: PickerDriver["controller"]): () => void {
  let lastFrame = untrack(frame);
  return () => {
    const next = frame();
    const picker = controller();
    if (next.some((part, i) => part !== lastFrame[i])) picker?.refresh();
    lastFrame = next;
  };
}
