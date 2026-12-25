// IndexRail: letters beside a long list that open under a thumb and take the list to a section. Spec:
// docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachIndexRail` of `@rivetjs/cdk/index-rail`; this file is markup, names and the wiring of the first touch.
// - Which letters are dots at rest is CSS arithmetic (index-rail.css): the server does not know the height and need not.
import { attachIndexRail } from "@rivetjs/cdk/index-rail";
import type { IndexRailController } from "@rivetjs/cdk/index-rail";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { indexRailVariants } from "../../../styles/src/components/index-rail/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = indexRailVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string };

interface IndexRailSection {
  /** `data-index-section` of the section in the list. */
  value: string;
  /** What the rail shows, a letter or two. @default value */
  label?: string;
  /** Its name for screen readers, when the label says too little. */
  name?: string;
}

interface IndexRailRootProps extends DivProps {
  /** One letter each, from the top. A string is both value and label. */
  sections: readonly (string | IndexRailSection)[];
  /** Id of the scroll container, or a function that returns it. Left out, the page scrolls. */
  target?: string | (() => HTMLElement | null | undefined);
  /** Another letter was reached. */
  onSectionChange?: (section: string) => void;
  isDisabled?: boolean;
  /** No vibration. */
  isSilent?: boolean;
  /** Name of the group of letters. @default "Sections" */
  "aria-label"?: string;
}

const IndexRailRoot = (props: IndexRailRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["aria-label", "class", "isDisabled", "isSilent", "onSectionChange", "sections", "style", "target"]);
  const root = createRef<HTMLDivElement>();
  const sections = (): IndexRailSection[] => local.sections.map((section) => (typeof section === "string" ? { value: section } : section));

  const roved = signal("");

  let rail: IndexRailController | undefined;
  const attach = (): IndexRailController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (rail ??= attachIndexRail(element, {
        target() {
          const target = untrack(() => local.target);
          return typeof target === "string" ? element.ownerDocument.getElementById(target) : target?.();
        },
        onSectionChange: (section) => local.onSectionChange?.(section),
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onRove: (section) => roved.set(section),
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  /** The Tab key always reaches one letter, also when the last one is gone from the list. */
  const reachable = () => (sections().find((section) => section.value === roved()) ?? sections()[0])?.value;
  onCleanup(() => rail?.destroy());

  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      style={{ ...(typeof local.style === "object" ? local.style : undefined), "--index-rail-count": sections().length }}
      data-slot="index-rail"
      data-index-rail=""
      data-disabled={local.isDisabled ? "" : undefined}
      role="group"
      aria-label={local["aria-label"] ?? "Sections"}
      onPointerDown={(event) => attach()?.press(event)}
      onKeyDown={(event) => attach()?.key(event)}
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
            disabled={local.isDisabled}
            onClick={() => attach()?.go(section().value)}
          >
            <span class={SLOTS.dot()} data-index-dot="" />
            <span class={SLOTS.label()} data-index-label="">
              {section().label ?? section().value}
            </span>
          </button>
        )}
      </For>
    </div>
  );
};

export { IndexRailRoot };
export type { IndexRailRootProps, IndexRailSection };
