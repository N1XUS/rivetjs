// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { UNSTABLE_ToastRegion as ToastRegionPrimitive } from "@rivetjs/cdk/toast";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot, renderSlot } from "@rivetjs/runtime/slot";

import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { DefaultToast } from "./default-toast.tsx";
import { regionOptionsOf } from "./provider-props.ts";
import type { ToastProviderProps, ToastRenderFunctionProps } from "./provider-props.ts";
import { ToastRegionHost } from "./region.tsx";
import { toastQueue } from "./toast-function.ts";
import type { ToastContentValue } from "./types.ts";

/**
 * Shows the toasts of a queue. The server renders an empty anchor, and the region is made in the browser with the first toast: a
 * page without toasts pays for no region.
 */
export const ToastProvider = <T extends object = ToastContentValue>(
  props: ToastProviderProps<T>,
): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "gap",
    "hotkey",
    "isExpanded",
    "maxVisibleToasts",
    "placement",
    "queue",
    "ref",
    "scaleFactor",
    "style",
    "width",
  ]);
  const options = regionOptionsOf<T>(local);
  const queue = (local.queue ?? toastQueue).getQueue();
  const children = local.children;

  return (
    <ToastRegionPrimitive<T>
      {...(rest as object)}
      queue={queue as never}
      render={(attrs, renderProps) => (
        <ToastRegionHost attrs={attrs as never} renderProps={renderProps} options={options} />
      )}
    >
      {({ toast }) => {
        if (children === undefined)
          return (
            <DefaultToast
              toast={toast as never}
              placement={options.placement}
              scaleFactor={options.scaleFactor}
            />
          );
        if (typeof children !== "function" || isSlot(children)) return renderSlot(children as Content);
        const isLoading = (toast.content as ToastContentValue | undefined)?.isLoading ?? false;
        return (children as (values: ToastRenderFunctionProps<T>) => Content)({ toast, isLoading });
      }}
    </ToastRegionPrimitive>
  );
};
