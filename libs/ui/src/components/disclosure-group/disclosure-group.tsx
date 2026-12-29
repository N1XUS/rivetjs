// Ported from HeroUI v3.2.6 packages/react/src/components/disclosure-group/disclosure-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { DisclosureGroup as DisclosureGroupPrimitive } from "@rivetjs/cdk/disclosure";
import type {
  DisclosureGroupProps as DisclosureGroupPrimitiveProps,
  DisclosureGroupRenderProps,
} from "@rivetjs/cdk/disclosure";
import { createContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { DisclosureGroupVariants } from "../../../styles/src/components/disclosure-group/index.ts";
import { disclosureGroupVariants } from "../../../styles/src/components/disclosure-group/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** What the group tells the parts inside. Empty outside of a `DisclosureGroup`. */
type DisclosureGroupContext = {
  /** Set inside of a `DisclosureGroup`, for parts that look different there. */
  inDisclosureGroup?: boolean;
};

/** Connects the group with the parts inside. */
const DisclosureGroupContext = createContext<DisclosureGroupContext>({});

let SLOTS: ReturnType<typeof disclosureGroupVariants> | undefined;
const ROOT_CONTEXT: DisclosureGroupContext = { inDisclosureGroup: true };

/** Props of the group, which decides how many sections are open at once. */
interface DisclosureGroupRootProps extends DisclosureGroupPrimitiveProps, DisclosureGroupVariants {}

/** Several `Disclosure`s of which one is open at a time, or several with `allowsMultipleExpanded`. */
const DisclosureGroupRoot = (props: DisclosureGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const slots = (SLOTS ??= disclosureGroupVariants({}));
  /** Our class and the one of the app, which may depend on the state of the group. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slots.base()) as
      string | ((v: DisclosureGroupRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: DisclosureGroupRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The group itself, made inside of the provider so that its sections find the context. */
  const content = () => (
    <DisclosureGroupPrimitive data-slot="disclosure-group" {...rest} class={cls as never}>
      {local.children}
    </DisclosureGroupPrimitive>
  );

  return (
    <Provider token={DisclosureGroupContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

export { DisclosureGroupRoot };

export type { DisclosureGroupRootProps };
