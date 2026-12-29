import { attachIndexRail, watchSections } from "@rivetjs/cdk/index-rail";
import type { IndexRailController, SectionWatch } from "@rivetjs/cdk/index-rail";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { indexRailVariants } from "../../../styles/src/components/index-rail/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";

/** The classes of all parts, made once. */
const SLOTS = indexRailVariants();

/** What the rail takes from a `div`, with a class that is always a string. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** One section of the list and the letter that stands for it. */
interface IndexRailSection {
  /** The section in the list that has the same text in `data-index-section`. */
  value: string;
  /** What the rail shows, a letter or two. @default value */
  label?: string;
  /** Its name for screen readers, when the label says too little. */
  name?: string;
}

/** Props of the column of letters beside a list. */
interface IndexRailRootProps extends DivProps {
  /** One letter each, from the top. A string is both value and label. */
  sections: readonly (string | IndexRailSection)[];
  /** What stands in the place of a letter: an icon, a letter with a dot. Keep it within 16 px. @default the label */
  children?: (section: () => IndexRailSection) => Content;
  /** Id of the scroll container, or a function that returns it. Without it the page scrolls. */
  target?: string | (() => HTMLElement | null | undefined);
  /** Called when a thumb, a click or a key on the rail reaches another letter. */
  onSectionChange?: (section: string) => void;
  /**
   * The section that is being read. Its letter gets `aria-current`. A signal is written while the list
   * scrolls.
   */
  current?: string | Signal<string> | (() => string);
  /** Called when another section is at the top of the list, however it got there. */
  onCurrentChange?: (section: string) => void;
  /** Keeps people from using the letters, which are dimmed then. */
  isDisabled?: boolean;
  /** Turns off the tick with which a phone answers each letter. */
  isSilent?: boolean;
  /** Name of the group of letters. @default "Sections" */
  "aria-label"?: string;
}

/**
 * A mark that starts to follow the list as soon as the rail can be seen. It is in the page only when somebody
 * wants to know what is read.
 */
const IndexRailWatch = (props: {
  /** The sections as they are now. When they change, the list is looked at again. */
  sections: () => readonly unknown[];
  /** Begins to follow the list, or returns what already does. */
  start: () => SectionWatch | undefined;
}): JSX.Element => {
  clientEffect(
    () => {
      props.sections();
      const watch = untrack(props.start);
      // The list draws its sections in the same moment, or after it.
      watch?.refresh();
    },
    { when: "visible" },
  );
  return <span aria-hidden="true" class={SLOTS.watch()} />;
};

/** The column of letters beside a long list. A thumb runs along them and the list goes to that section. */
const IndexRailRoot = (props: IndexRailRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "aria-label",
    "children",
    "class",
    "current",
    "isDisabled",
    "isSilent",
    "onCurrentChange",
    "onKeyDown",
    "onPointerDown",
    "onSectionChange",
    "ref",
    "sections",
    "style",
    "target",
  ]);
  const root = createRef<HTMLDivElement>();
  /** The sections as objects, also those that were given as a string. */
  const sections = (): IndexRailSection[] =>
    local.sections.map((section) => (typeof section === "string" ? { value: section } : section));

  const roved = signal("");
  const read = signal<string | undefined>(undefined);
  /** The section that is read: the one the app says, or else the one we saw. */
  const current = (): string | undefined => {
    const given = local.current;
    return (typeof given === "function" ? given() : given) ?? read();
  };
  /** The element that scrolls, `undefined` when it is the page. */
  const target = (): HTMLElement | null | undefined => {
    const given = untrack(() => local.target);
    return typeof given === "string" ? root()?.ownerDocument.getElementById(given) : given?.();
  };
  let watch: SectionWatch | undefined;
  /** Whether somebody wants to know which section is read. */
  const isWatching = (): boolean =>
    local.onCurrentChange !== undefined || (typeof local.current === "function" && "set" in local.current);
  /** Begins to follow the list, once, and tells the app which section is read. */
  const follow = (): SectionWatch | undefined => {
    const element = root();
    if (!element) return undefined;
    return (watch ??= watchSections(
      element.ownerDocument,
      (section) => {
        const given = untrack(() => local.current);
        const last = untrack(current);
        if (typeof given === "function" && "set" in given) given.set(section);
        else if (given === undefined) read.set(section);
        if (section !== last) local.onCurrentChange?.(section);
      },
      target,
    ));
  };

  let rail: IndexRailController | undefined;
  /** The code behind thumb and keys, made when it is first needed. */
  const attach = (): IndexRailController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (rail ??= attachIndexRail(element, {
        target,
        /** Tells the app, and keeps the last sections current when the list cannot scroll up to them. */
        onSectionChange(section) {
          local.onSectionChange?.(section);
          if (untrack(isWatching)) follow()?.reach(section);
        },
        /** Read at each use, so that a later change counts. */
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        /** Read at each use, so that a later change counts. */
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onRove: (section) => roved.set(section),
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  /** The Tab key always reaches one letter, also when the last one is gone from the list. */
  const reachable = () => (sections().find((section) => section.value === roved()) ?? sections()[0])?.value;
  onCleanup(() => {
    rail?.destroy();
    watch?.destroy();
  });

  return (
    <div
      role="group"
      data-slot="index-rail"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      style={{
        ...(typeof local.style === "object" ? local.style : undefined),
        "--index-rail-count": sections().length,
      }}
      data-index-rail=""
      data-disabled={local.isDisabled ? "" : undefined}
      aria-label={local["aria-label"] ?? "Sections"}
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        attach()?.press(event);
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attach()?.key(event);
      }}
    >
      <For each={sections()} by={(section) => section.value}>
        {(section, index) => (
          <button
            type="button"
            class={SLOTS.letter()}
            style={{ "--index-rail-index": index() }}
            data-slot="index-rail-letter"
            data-index-letter={section().value}
            tabIndex={section().value === reachable() ? 0 : -1}
            aria-label={section().name ?? section().label ?? section().value}
            aria-current={section().value === current() ? "true" : undefined}
            disabled={local.isDisabled}
            onClick={() => attach()?.go(section().value)}
          >
            <span class={SLOTS.dot()} data-index-dot="" />
            <span class={SLOTS.label()} data-index-label="">
              {local.children
                ? renderChildren(local.children, section)
                : (section().label ?? section().value)}
            </span>
          </button>
        )}
      </For>
      {untrack(isWatching) ? <IndexRailWatch sections={sections} start={follow} /> : null}
    </div>
  );
};

export { IndexRailRoot };
export type { IndexRailRootProps, IndexRailSection };
