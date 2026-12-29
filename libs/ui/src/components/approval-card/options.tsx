import type { ApprovalOption } from "@rivetjs/cdk/approval";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { CheckboxGroup } from "../checkbox-group/checkbox-group.tsx";
import { CheckboxContent, CheckboxControl, CheckboxIndicator, CheckboxRoot } from "../checkbox/checkbox.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { InputRoot } from "../input/input.tsx";
import { RadioGroupRoot } from "../radio-group/radio-group.tsx";
import { RadioContent, RadioControl, RadioIndicator, RadioRoot } from "../radio/radio.tsx";
import { questionId, useCard, useQuestion } from "./context.ts";
import type { ClassProps } from "./types.ts";

const SLOTS = approvalCardVariants();
const NO_OPTIONS: readonly ApprovalOption[] = [];

/** Props of the group that holds the options of a question. */
export interface ApprovalCardOptionsProps extends ClassProps {
  /** How an option is drawn. @default (option) => <ApprovalCard.Option option={option()} /> */
  children?: (option: () => ApprovalOption) => Content;
}

/** The options of the question around: radios, or checkboxes when it takes several. */
export const ApprovalCardOptions = (props: ApprovalCardOptionsProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children"]);
  const card = useCard("ApprovalCard.Options");
  const question = useQuestion("ApprovalCard.Options");
  const { flow } = card;
  /** Id of the question's title, which names the group. */
  const titleId = (): string => questionId(card, question());
  /** Id of the line under the title, when there is one. */
  const describedBy = (): string | undefined =>
    question().description === undefined ? undefined : `${titleId()}-description`;
  if (question().multiple)
    return (
      <CheckboxGroup
        variant="secondary"
        aria-labelledby={titleId()}
        aria-describedby={describedBy()}
        class={composeSlotClassName(SLOTS.options, local.class)}
        isReadOnly={flow.isSubmitting()}
        value={flow.answer(question().id).values as string[]}
        onChange={(values: string[]) => flow.choose(question().id, values)}
      >
        <OptionRows draw={local.children} />
      </CheckboxGroup>
    );
  return (
    <RadioGroupRoot
      variant="secondary"
      aria-labelledby={titleId()}
      aria-describedby={describedBy()}
      class={composeSlotClassName(SLOTS.options, local.class)}
      isReadOnly={flow.isSubmitting()}
      value={flow.answer(question().id).values[0] ?? null}
      onChange={(value: string) => flow.choose(question().id, [value])}
    >
      <OptionRows draw={local.children} />
    </RadioGroupRoot>
  );
};

/** Props of the rows inside a group of options. */
interface OptionRowsProps {
  /** Draws an option in place of our `ApprovalCard.Option`. */
  draw: ApprovalCardOptionsProps["children"];
}

/** One row for every option of the question. */
const OptionRows = (props: OptionRowsProps): JSX.Element => {
  const question = useQuestion("ApprovalCard.Options");
  const draw = props.draw;
  return (
    <For each={() => question().options ?? NO_OPTIONS} by={(option: ApprovalOption) => option.value}>
      {(option: () => ApprovalOption) => (draw ? draw(option) : <ApprovalCardOption option={option()} />)}
    </For>
  );
};

/** What a function child of `Option` can read. */
export interface ApprovalCardOptionState {
  /** The option as the app described it. */
  option: () => ApprovalOption;
  /** Whether this option is picked right now. */
  isSelected: () => boolean;
  /** Draws our label, to put something beside it. */
  defaultChildren: () => Content;
}

/** Props of one answer to pick. */
export interface ApprovalCardOptionProps extends ClassProps {
  /** The option to draw, one of the question's. */
  option: ApprovalOption;
  /** In place of the label. The control, the description and the name for assistive technology stay. */
  children?: Content | ((state: ApprovalCardOptionState) => Content);
}

/** One answer to pick: a radio, or a checkbox when the question takes several. */
export const ApprovalCardOption = (props: ApprovalCardOptionProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children", "option"]);
  const { flow } = useCard("ApprovalCard.Option");
  const question = useQuestion("ApprovalCard.Option");
  /** The option as the app has it now. */
  const option = (): ApprovalOption => local.option;
  /** What stands beside the control: our label, or something of the app. */
  const content = (): Content =>
    local.children == null
      ? option().label
      : renderChildren(local.children, {
          option,
          isSelected: () => flow.answer(question().id).values.includes(option().value),
          defaultChildren: () => option().label,
        });
  /** Names an option for screen readers whose label the app drew itself. */
  const name = (): string | undefined => (local.children == null ? undefined : option().label);
  if (question().multiple)
    return (
      <CheckboxRoot
        value={option().value}
        isDisabled={option().disabled}
        aria-label={name()}
        class={composeSlotClassName(SLOTS.option, local.class)}
      >
        <CheckboxContent>
          <CheckboxControl>
            <CheckboxIndicator />
          </CheckboxControl>
          {content()}
        </CheckboxContent>
        {option().description !== undefined && <DescriptionRoot>{option().description}</DescriptionRoot>}
      </CheckboxRoot>
    );
  return (
    <RadioRoot
      value={option().value}
      isDisabled={option().disabled}
      aria-label={name()}
      class={composeSlotClassName(SLOTS.option, local.class)}
    >
      <RadioContent>
        <RadioControl>
          <RadioIndicator />
        </RadioControl>
        {content()}
      </RadioContent>
      {option().description !== undefined && <DescriptionRoot>{option().description}</DescriptionRoot>}
    </RadioRoot>
  );
};

/** `keyCode` of a key that the input method is still using. */
const KEY_IN_COMPOSITION = 229;

/** The field for an answer in own words. Enter goes on, as Next does. */
export const ApprovalCardCustomAnswer = (props: ClassProps): JSX.Element => {
  const { flow, label } = useCard("ApprovalCard.CustomAnswer");
  const question = useQuestion("ApprovalCard.CustomAnswer");
  return (
    <InputRoot
      variant="secondary"
      fullWidth
      class={composeSlotClassName(SLOTS.custom, props.class)}
      aria-label={question().customPlaceholder ?? label("custom")}
      placeholder={question().customPlaceholder ?? label("custom")}
      readOnly={flow.isSubmitting()}
      value={flow.answer(question().id).custom ?? ""}
      onInput={(event: Event) => flow.write(question().id, (event.currentTarget as HTMLInputElement).value)}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key !== "Enter" || event.isComposing || event.keyCode === KEY_IN_COMPOSITION) return;
        event.preventDefault();
        flow.next();
      }}
    />
  );
};
