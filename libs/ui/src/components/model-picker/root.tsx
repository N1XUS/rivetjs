import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { PopoverRoot } from "../popover/popover.tsx";
import { ModelPickerContext } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { ModelPickerLabels } from "./labels.ts";
import { ModelPickerPopover } from "./panel.tsx";
import { createPickerState } from "./picker-state.ts";
import type { PickerChoiceProps } from "./picker-state.ts";
import { ModelPickerTrigger } from "./trigger.tsx";

/** What an app sets on the picker: models, effort and what is chosen. */
export interface ModelPickerRootProps extends PickerChoiceProps {
  /** The words, for another language or another tone. */
  labels?: Partial<ModelPickerLabels>;
  /** The parts in an order of your own. @default the button and the panel */
  children?: Content;
}

/** Holds the choice of a model and its effort, and connects the parts inside to it. */
export const ModelPickerRoot = (props: ModelPickerRootProps): JSX.Element => {
  const picker = createPickerState(props);
  /** Looks up a text: the one of the app, or ours. */
  const words = <K extends keyof ModelPickerLabels>(key: K): ModelPickerLabels[K] =>
    props.labels?.[key] ?? DEFAULT_LABELS[key];
  const context = { picker, words };
  /** The popover around button and panel, made inside the provider. */
  const body = () => (
    <PopoverRoot isOpen={picker.isOpen()} onOpenChange={picker.setOpen}>
      {props.children ?? (
        <>
          <ModelPickerTrigger />
          <ModelPickerPopover />
        </>
      )}
    </PopoverRoot>
  );
  return (
    <Provider token={ModelPickerContext} value={context}>
      {body()}
    </Provider>
  );
};
