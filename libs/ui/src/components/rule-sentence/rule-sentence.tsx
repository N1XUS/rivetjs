// RuleSentence: an automation one can read. Its coloured words are pickers, and the whole sentence can be tried out.
// Spec: docs/design/specs/2026-12-24-home-devices-design.md.
// - The sentence is data in the word order of its language: words, and slots anywhere between them. Text runs in its own direction.
// - A slot opens in place, below the sentence: a listbox, or a control of the app. Motion and keys are `attachRuleSentence` of
//   `@rivetjs/cdk/rule-sentence`; elements change only inside its `update`, so everything can go to its new place.
// - Nothing here runs a rule. What a try-out finds is the app's answer, step by step.
import { moveFocus } from "@rivetjs/cdk/gestures";
import {
  attachRuleSentence,
  focusRuleOptions,
  rulePieces,
  ruleText,
  type RulePart,
  type RulePiece,
  type RuleSentenceController,
  type RuleSteps,
} from "@rivetjs/cdk/rule-sentence";
import { resumedId } from "@rivetjs/cdk/id";
import { Icon } from "@rivetjs/kit/icon";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Play, Plus, Square } from "lucide";

import { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
import { createAnswer } from "../../utils/answer.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SwitchRoot } from "../switch/switch.tsx";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = ruleSentenceVariants();

/* -------------------------------------------------------------------------------------------------
 * RuleSentence Root
 * -----------------------------------------------------------------------------------------------*/
interface RuleOption {
  value: string;
  /** As it stands in the sentence: "the sun sets". */
  text: string;
}

interface RuleSlot {
  id: string;
  /** What it is about, for a screen reader: "Trigger". */
  label: string;
  /** What is set, `null` for nothing. */
  value: string | null;
  options?: readonly RuleOption[];
  /** Instead of options: a control of yours. It is made when the slot opens. */
  control?: () => Content;
  /** What the slot says. @default the text of the option */
  text?: string;
  /** The slot may be empty: this option takes its value away, "No condition". */
  noneText?: string;
  /** Name of the empty slot: "Add a condition". */
  addLabel?: string;
}

interface RuleRun {
  /** "Yesterday 15:57". */
  when: string;
  /** What came of it: "2 lamps to 40 %". */
  text: string;
  isFailed?: boolean;
}

interface RuleSentenceLabels {
  tryOut: string;
  stop: string;
  /** While it is tried out. */
  trying: string;
  /** The rule is switched off. */
  off: string;
  /** Nobody took the change. */
  unsaved: string;
  /** Nobody answered the try-out. */
  untried: string;
  /** Name of the last runs. */
  runs: string;
}

const LABELS: RuleSentenceLabels = {
  tryOut: "Try it",
  stop: "Stop",
  trying: "As if it happened now",
  off: "Off",
  unsaved: "Not saved. Try again",
  untried: "Could not try it",
  runs: "Last runs",
};

interface RuleSentenceRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> {
  /** Name of the rule, above the sentence. */
  name?: string;
  /** The sentence: `["When ", { slot: "when" }, " then set ", { slot: "what" }]`, in the order of its language. */
  parts: readonly RulePart[];
  slots: readonly RuleSlot[];
  /** Another value, `null` for none. While a returned promise is open the word is pale; if it fails, the old one comes back. */
  onChange?: (slot: string, value: string | null) => unknown;
  /** The rule is switched on. */
  isEnabled?: boolean;
  /** The switch next to the name. Without it there is none. */
  onEnabledChange?: (isEnabled: boolean) => unknown;
  /** Below the sentence, at rest: "Next: today at 15:58". */
  next?: string;
  /** What it did lately, the newest first. */
  runs?: readonly RuleRun[];
  /** Tries the rule out without touching a device. The slots light up in the order of the steps; `isMet: false` stops there. */
  onTry?: () => RuleSteps;
  labels?: Partial<RuleSentenceLabels>;
  class?: string;
}

const RuleSentenceRoot = (props: RuleSentenceRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "isEnabled", "labels", "name", "next", "onChange", "onEnabledChange", "onTry", "parts", "runs", "slots"]);
  const root = createRef<HTMLDivElement>();
  const listId = resumedId();
  const words = <K extends keyof RuleSentenceLabels>(key: K): RuleSentenceLabels[K] => local.labels?.[key] ?? LABELS[key];
  const slotOf = (id: string): RuleSlot | undefined => local.slots.find((slot) => slot.id === id);

  const saved = createAnswer<{ slot: string; value: string | null }>();
  const enabled = createAnswer<boolean>();
  const isEnabled = (): boolean => enabled.asked() ?? local.isEnabled ?? true;
  /** What a slot is asked to be, else what it is. */
  const valueOf = (slot: RuleSlot): string | null => {
    const asked = saved.asked();
    return asked?.slot === slot.id ? asked.value : slot.value;
  };
  const textOf = (id: string): string | null => {
    const slot = slotOf(id);
    const value = slot ? valueOf(slot) : null;
    if (!slot || value === null) return null;
    const option = slot.options?.find((each) => each.value === value)?.text;
    return value === slot.value ? (slot.text ?? option ?? value) : (option ?? value);
  };
  const pieces = computed((): RulePiece[] => rulePieces(local.parts, textOf));
  const sentence = (): string => ruleText(local.parts, textOf);

  /** The slot that should be open, and what is on the page. */
  const wanted = signal<string | null>(null);
  const frame = () => ({ pieces: pieces(), open: wanted() });
  const shown = signal(untrack(frame));
  /** What the last try-out said. */
  const said = signal<{ text: string; isBad?: boolean } | null>(null);
  const isTrying = signal(false);

  const footer = (): string => said()?.text ?? (saved.isUnanswered() ? words("unsaved") : isEnabled() ? (local.next ?? "") : words("off"));
  const isBad = (): boolean => (said() ? !!said()!.isBad : saved.isUnanswered());

  let rule: RuleSentenceController | undefined;
  const attach = (): RuleSentenceController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (rule ??= attachRuleSentence(element, {
        onChoose(id, option) {
          const slot = untrack(() => slotOf(id));
          const index = Number(option.getAttribute("data-index"));
          const value = slot?.options?.[index]?.value ?? null;
          if (slot && value !== untrack(() => valueOf(slot))) saved.wait({ slot: id, value }, local.onChange?.(id, value));
          close(id);
        },
        onClose: () => wanted.set(null),
      }));
    });
  /** The keys go on at the slot, once it is on the page as it is now. */
  const close = (id: string): void => {
    wanted.set(null);
    setTimeout(() => {
      const slots = [...(untrack(root)?.querySelectorAll<HTMLElement>("[data-rule-slot]") ?? [])];
      const slot = slots.find((each) => each.getAttribute("data-rule-slot") === id);
      if (slot) moveFocus(slot);
    });
  };
  const halt = (): void => {
    rule?.halt();
    isTrying.set(false);
    said.set(null);
  };
  const press = (id: string): void => {
    halt();
    attach();
    wanted.set(untrack(wanted) === id ? null : id);
  };
  const tryOut = async (): Promise<void> => {
    if (untrack(isTrying)) return halt();
    halt();
    wanted.set(null);
    const steps = local.onTry?.();
    const attached = attach();
    if (!steps || !attached) return;
    isTrying.set(true);
    said.set({ text: words("trying") });
    try {
      const last = await attached.tryOut(steps, (step) => {
        if (step.text !== undefined) said.set({ text: step.text, isBad: step.isMet === false });
      });
      // Stopped: somebody else has said something since.
      if (last) isTrying.set(false);
    } catch {
      attached.halt();
      isTrying.set(false);
      said.set({ text: untrack(() => words("untried")), isBad: true });
    }
  };

  clientEffect(
    () => {
      const next = frame();
      const old = untrack(shown);
      const isOpened = next.open !== null && next.open !== old.open;
      if (next.open === old.open && JSON.stringify(next.pieces) === JSON.stringify(old.pieces)) return;
      const attached = attach();
      if (!attached) return;
      untrack(() => attached.update(() => shown.set(next)));
      if (isOpened) queueMicrotask(() => focusRuleOptions(untrack(root)!));
    },
    { when: "interaction" },
  );
  onCleanup(() => rule?.destroy());

  const openSlot = (): RuleSlot | undefined => {
    const id = shown().open;
    return id === null ? undefined : slotOf(id);
  };
  const choices = (slot: RuleSlot): { text: string; value: string | null }[] => [
    ...(slot.options ?? []),
    ...(slot.noneText !== undefined && slot.value !== null ? [{ text: slot.noneText, value: null }] : []),
  ];
  return (
    <div
      role="group"
      aria-label={local.name}
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={isEnabled() ? undefined : "true"}
      data-open={shown().open === null ? undefined : ""}
      data-rule-sentence=""
      data-slot="rule-sentence"
      onKeyDown={(event) => attach()?.key(event)}
    >
      {local.name ? (
        <div class={SLOTS.head()}>
          <span class={SLOTS.name()}>{local.name}</span>
          {untrack(() => local.onEnabledChange) ? (
            <SwitchRoot
              aria-label={local.name}
              isSelected={isEnabled()}
              onChange={(next) => {
                halt();
                enabled.wait(next, local.onEnabledChange?.(next));
              }}
            />
          ) : null}
        </div>
      ) : null}
      <div class={SLOTS.stage()} data-rule-stage="">
        <p class={SLOTS.text()} data-rule-text="" dir="auto">
          <span class={SLOTS.whole()}>{sentence()}</span>
          <For each={shown().pieces} by={(piece) => piece.key}>
            {(piece) => (
              <span>
                {piece().isClose ? "" : " "}
                {piece().slot === undefined ? (
                  <span aria-hidden="true" class={SLOTS.word()} data-rule-word={piece().key}>
                    {piece().text}
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-busy={saved.asked()?.slot === piece().slot ? "true" : undefined}
                    aria-controls={shown().open === piece().slot ? listId : undefined}
                    aria-expanded={shown().open === piece().slot}
                    aria-haspopup={slotOf(piece().slot!)?.options ? "listbox" : undefined}
                    aria-label={
                      piece().text === null
                        ? (slotOf(piece().slot!)?.addLabel ?? slotOf(piece().slot!)?.label)
                        : `${slotOf(piece().slot!)?.label}: ${piece().text}`
                    }
                    class={SLOTS.slot()}
                    data-empty={piece().text === null ? "" : undefined}
                    data-rule-slot={piece().slot}
                    data-rule-word={piece().key}
                    dir="auto"
                    onClick={() => press(untrack(() => piece().slot!))}
                  >
                    <span aria-hidden="true" class={SLOTS.plate()} data-rule-plate="" />
                    {piece().text === null ? (
                      <Icon icon={Plus} />
                    ) : (
                      <span class={SLOTS.value()} data-rule-value="">
                        {piece().text}
                      </span>
                    )}
                  </button>
                )}
              </span>
            )}
          </For>
        </p>
        <div class={SLOTS.place()} data-rule-place="">
          {local.runs?.length ? (
            <ul aria-label={words("runs")} class={SLOTS.runs()} data-rule-rest="" inert={shown().open !== null}>
              {local.runs.map((run) => (
                <li class={SLOTS.run()} data-failed={run.isFailed ? "" : undefined}>
                  <span>{run.when}</span>
                  <span>{run.text}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {openSlot() ? (
            openSlot()!.options ? (
              <div
                role="listbox"
                aria-label={openSlot()!.label}
                class={SLOTS.options()}
                data-rule-options={openSlot()!.id}
                id={listId}
                onClick={(event) => {
                  const option = (event.target as Element).closest<HTMLElement>("[data-rule-option]");
                  if (option) attach()?.choose(option);
                }}
              >
                {choices(openSlot()!).map((choice, i) => (
                  <div
                    role="option"
                    aria-selected={choice.value === valueOf(openSlot()!)}
                    class={SLOTS.option()}
                    data-index={i}
                    data-rule-option=""
                    dir="auto"
                    tabIndex={-1}
                  >
                    {choice.text}
                  </div>
                ))}
              </div>
            ) : (
              <div role="group" aria-label={openSlot()!.label} class={SLOTS.control()} data-rule-options={openSlot()!.id} id={listId}>
                {openSlot()!.control?.()}
              </div>
            )
          ) : null}
        </div>
        <div aria-hidden="true" class={SLOTS.layer()} data-rule-layer="" />
      </div>
      {untrack(() => local.onTry) || local.next !== undefined ? (
        <div class={SLOTS.foot()}>
          <p role="status" class={SLOTS.status()} data-bad={isBad() ? "" : undefined} dir="auto">
            <TextSwapRoot animation="status">{footer()}</TextSwapRoot>
          </p>
          {untrack(() => local.onTry) ? (
            <button type="button" class={SLOTS.tryOut()} data-rule-try="" disabled={!isEnabled()} onClick={() => void tryOut()}>
              <span aria-hidden="true" class={SLOTS.icons()} data-turned={isTrying() ? "" : undefined}>
                <Icon icon={Play} />
                <Icon icon={Square} />
              </span>
              <TextSwapRoot animation="status">{isTrying() ? words("stop") : words("tryOut")}</TextSwapRoot>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export { RuleSentenceRoot };
export type { RuleOption, RuleRun, RuleSentenceLabels, RuleSentenceRootProps, RuleSlot };
