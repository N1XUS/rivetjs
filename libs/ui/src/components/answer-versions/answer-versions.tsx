import { attachAnswerVersions } from "@rivetjs/cdk/answer-versions";
import type { AnswerVersionsController } from "@rivetjs/cdk/answer-versions";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide";

import { answerVersionsVariants } from "../../../styles/src/components/answer-versions/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { rolledText } from "../../utils/rolled-text.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = answerVersionsVariants();

/** The words that are shown or read aloud, for another language or another tone. */
interface AnswerVersionsLabels {
  /** Name of the group of the two arrows. @default "Versions of this answer" */
  pager: string;
  /** Names the arrow that goes one answer back. @default "Previous version" */
  previous: string;
  /** Names the arrow that goes one answer on. @default "Next version" */
  next: string;
  /**
   * The text between the arrows, made from the number of the answer, from 1, and how many there are.
   *
   * @default "2 of 3"
   */
  count: (version: number, count: number) => string;
  /** Names the button that asks for one more answer. @default "Write again" */
  again: string;
}

const LABELS: AnswerVersionsLabels = {
  pager: "Versions of this answer",
  previous: "Previous version",
  next: "Next version",
  count: (version, count) => `${version} of ${count}`,
  again: "Write again",
};

/** What `useAnswerVersions()` returns: which answer is shown, and what shows another one. */
interface AnswerVersionsState {
  /** The version that is shown, from 0. */
  index: () => number;
  /** How many answers there are now. */
  count: () => number;
  /** Shows the answer before this one, and does nothing at the first. */
  previous: () => void;
  /** Shows the answer after this one, and does nothing at the last. */
  next: () => void;
  /** Asks the app for one more answer, as a press on "Write again" does. */
  again: () => void;
}

/** What the root shares with its parts, more than `useAnswerVersions()` gives to the app. */
interface AnswerVersionsContextValue extends AnswerVersionsState {
  /** The element of `AnswerVersions.Content`, whose old text leaves to one side while the next one comes. */
  view: Signal<HTMLElement | undefined>;
  /** Reads the version and prepares the way when it is another one. */
  shown: () => number;
  /** Whether an answer is being written, so "Write again" has to wait. */
  isPending: () => boolean;
  /** Whether the app gave `onAgain`. Without it a function child gets no "Write again" button. */
  canAsk: boolean;
  /** One of the words, that of the app or ours. */
  label: <K extends keyof AnswerVersionsLabels>(key: K) => AnswerVersionsLabels[K];
}

const AnswerVersionsContext = createContext<AnswerVersionsContextValue | undefined>(undefined);
/** Gives a part what the root shares, and names the part when there is no root. */
const useVersions = (part: string): AnswerVersionsContextValue => {
  const context = useContext(AnswerVersionsContext);
  if (!context) throw new Error(`${part} outside AnswerVersions`);
  return context;
};
/** State and actions of the versions, for your own parts inside an `AnswerVersions`. */
const useAnswerVersions = (): AnswerVersionsState => useVersions("useAnswerVersions()");

/** Props of the answers and their buttons as a whole. */
interface AnswerVersionsRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** How many answers there are. */
  count: number;
  /** The one that is shown, from 0: a value, an accessor or a two-way Signal. */
  index?: number | Signal<number> | (() => number);
  /** The answer that is shown at the start, from 0, while you do not set `index`. @default the last one */
  defaultIndex?: number;
  /** Called with the new version, from 0, when somebody goes back or forth. */
  onIndexChange?: (index: number) => void;
  /** "Write again" was pressed: ask the model, add an answer, show it. Without it there is no such button. */
  onAgain?: () => void;
  /** An answer is being written: "Write again" waits. */
  isPending?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<AnswerVersionsLabels>;
  /** A function draws one answer, the buttons stand below it. Or the parts: `AnswerVersions.Content`, then a row of your own. */
  children?: Content | ((index: () => number) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * Several answers to one question in one place, with a way back and forth and a button that asks for one
 * more.
 */
const AnswerVersionsRoot = (props: AnswerVersionsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "count",
    "defaultIndex",
    "index",
    "isPending",
    "labels",
    "onAgain",
    "onIndexChange",
    "ref",
  ]);
  const root = createRef<HTMLDivElement>();
  const view = signal<HTMLElement | undefined>(undefined);
  const own = signal(untrack(() => local.defaultIndex ?? local.count - 1));
  /** The version that is shown. One outside of `count` becomes the nearest answer. */
  const index = (): number => {
    const given = local.index;
    const wanted = (typeof given === "function" ? given() : given) ?? own();
    return Math.max(0, Math.min(local.count - 1, wanted));
  };
  let motion: AnswerVersionsController | undefined;
  onCleanup(() => motion?.destroy());
  let last = untrack(index);
  /**
   * Gets the way of the texts ready when another version is about to be shown. It has to run before the text
   * changes.
   */
  const goes = (next: number): void =>
    untrack(() => {
      const [box, answer] = [root(), view()];
      if (next === last || !box || !answer) return;
      const way = next > last ? 1 : -1;
      last = next;
      (motion ??= attachAnswerVersions(box, answer)).before(way);
    });
  /** Shows another version, wherever its number is kept, and tells the app. */
  const set = (next: number): void =>
    untrack(() => {
      if (next === index() || next < 0 || next >= local.count) return;
      // Before anything in the answer changes, also what the app reads from its own state.
      goes(next);
      const given = local.index;
      if (given === undefined) own.set(next);
      else if (typeof given === "function" && "set" in given) given.set(next);
      local.onIndexChange?.(next);
    });
  const context: AnswerVersionsContextValue = {
    view,
    index,
    count: () => local.count,
    shown() {
      const next = index();
      goes(next);
      return next;
    },
    previous: () => set(untrack(index) - 1),
    next: () => set(untrack(index) + 1),
    again: () => local.onAgain?.(),
    canAsk: local.onAgain !== undefined,
    isPending: () => local.isPending === true,
    label: (key) => local.labels?.[key] ?? LABELS[key],
  };
  /** What stands in the root, in a function because the parts in it read the context. */
  const parts = (): Content => {
    const { children } = local;
    if (typeof children !== "function" || isSlot(children)) return children as Content;
    return (
      <>
        <AnswerVersionsContent>{children as (index: () => number) => Content}</AnswerVersionsContent>
        <div class={SLOTS.bar()} data-slot="answer-versions-bar">
          {context.canAsk && <AnswerVersionsAgain />}
          <AnswerVersionsPager />
        </div>
      </>
    );
  };
  return (
    <div
      data-slot="answer-versions"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
    >
      <Provider token={AnswerVersionsContext} value={context}>
        {parts()}
      </Provider>
    </div>
  );
};

/** Props of the place where the answer stands. */
interface AnswerVersionsContentProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** The answer. A function gets the version that is shown, from 0: what it reads from `index()` changes. */
  children?: Content | ((index: () => number) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The answer. Another version comes from the side it stands on while the old text leaves to the other. */
const AnswerVersionsContent = (props: AnswerVersionsContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const versions = useVersions("AnswerVersions.Content");
  return (
    <div
      data-slot="answer-versions-content"
      {...rest}
      ref={(element) => {
        versions.view.set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.content, local.class)}
      data-version={versions.shown()}
    >
      {renderChildren(local.children, versions.shown)}
    </div>
  );
};

/** Props of the two arrows with the text between them. */
interface AnswerVersionsPagerProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Two arrows and "2 of 3". Not there while there is one answer. */
const AnswerVersionsPager = (props: AnswerVersionsPagerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const versions = useVersions("AnswerVersions.Pager");
  const { label } = versions;
  const count = rolledText();
  return (
    <div
      aria-label={label("pager")}
      data-slot="answer-versions-pager"
      role="group"
      {...rest}
      class={composeSlotClassName(SLOTS.pager, local.class)}
      hidden={versions.count() < 2}
    >
      <ButtonRoot
        aria-label={label("previous")}
        isDisabled={versions.index() <= 0}
        isIconOnly
        class={SLOTS.step()}
        size="sm"
        variant="ghost"
        onPress={versions.previous}
      >
        <Icon icon={ChevronLeft} size={18} class={SLOTS.arrow()} />
      </ButtonRoot>
      <span class={SLOTS.count()} data-slot="answer-versions-count" role="status">
        <span ref={(element) => count.on(element)}>
          {count.show(label("count")(versions.index() + 1, versions.count()), versions.index())}
        </span>
      </span>
      <ButtonRoot
        aria-label={label("next")}
        isDisabled={versions.index() >= versions.count() - 1}
        isIconOnly
        class={SLOTS.step()}
        size="sm"
        variant="ghost"
        onPress={versions.next}
      >
        <Icon icon={ChevronRight} size={18} class={SLOTS.arrow()} />
      </ButtonRoot>
    </div>
  );
};

/** Props of the button that asks for one more answer, those of `Button`. */
type AnswerVersionsAgainProps = Omit<ButtonRootProps, "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The button that asks for one more answer and waits while one is written. Its arrow turns once. */
const AnswerVersionsAgain = (props: AnswerVersionsAgainProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "isDisabled"]);
  const versions = useVersions("AnswerVersions.Again");
  return (
    <ButtonRoot
      aria-label={versions.label("again")}
      data-slot="answer-versions-again"
      isIconOnly
      size="sm"
      variant="ghost"
      onPress={versions.again}
      {...rest}
      isDisabled={versions.isPending() || !!local.isDisabled}
      class={composeSlotClassName(SLOTS.again, local.class)}
    >
      <Icon
        icon={RotateCcw}
        size={16}
        class={SLOTS.turn()}
        {...({
          /** Turns the arrow by CSS while an answer is being written. */
          "data-turned": () => (versions.isPending() ? "true" : undefined),
        } as {})}
      />
    </ButtonRoot>
  );
};

export {
  AnswerVersionsRoot,
  AnswerVersionsContent,
  AnswerVersionsPager,
  AnswerVersionsAgain,
  useAnswerVersions,
};
export type {
  AnswerVersionsLabels,
  AnswerVersionsState,
  AnswerVersionsRootProps,
  AnswerVersionsContentProps,
  AnswerVersionsPagerProps,
  AnswerVersionsAgainProps,
};
