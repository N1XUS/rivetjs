// Ported from HeroUI v3.2.6 packages/react/src/components/surface/surface.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { surfaceVariants } from "../../../styles/src/components/surface/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** Says on which ground the components inside stand, for components that want to fit in with it. */
type SurfaceContext = {
  /** The ground of the nearest surface, from the main one to none. */
  variant?: SurfaceVariants["variant"];
};

/** Hands the ground to everything inside. Card, alert and overlays set it too. */
const SurfaceContext = createContext<SurfaceContext>({});

/** Props of the surface, a plain area with a ground. */
interface SurfaceRootProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What stands on the surface, in your order. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The ground: the main one, two other shades to put on top of it, or none. @default "default" */
  variant?: SurfaceVariants["variant"];
}

/** Props of the surface that is drawn as a `div`, the default. */
type SurfaceRootDivProps = SurfaceRootProps & Omit<JSX.IntrinsicElements["div"], keyof SurfaceRootProps>;

/** An area with a ground and the text color that goes with it. Padding and corners are yours. */
const SurfaceRoot = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SurfaceRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SurfaceRootDivProps, ["children", "class", "variant"]);
  const contextValue: SurfaceContext = {
    get variant() {
      return local.variant === undefined ? "default" : local.variant;
    },
  };

  return (
    <Provider token={SurfaceContext} value={contextValue}>
      <dom.div
        class={surfaceVariants({ variant: contextValue.variant, class: local.class })}
        data-slot="surface"
        {...rest}
      >
        {local.children}
      </dom.div>
    </Provider>
  );
};

export { SurfaceRoot, SurfaceContext };

export type { SurfaceRootProps, SurfaceRootDivProps };
