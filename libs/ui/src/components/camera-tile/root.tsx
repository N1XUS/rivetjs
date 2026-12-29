import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { CameraTileActions } from "./actions.tsx";
import { createCamera } from "./camera.ts";
import { CameraTileContext } from "./context.ts";
import { CameraTileTrack } from "./track.tsx";
import type { CameraTileRootProps } from "./types.ts";
import { CameraTileView } from "./view.tsx";

const SLOTS = cameraTileVariants();

/** What a camera sees, its last day on a track, a cover, and a button to talk. It never loads or plays anything itself. */
export const CameraTileRoot = (props: CameraTileRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "alt",
    "answeredAt",
    "at",
    "children",
    "class",
    "cover",
    "coveredAt",
    "events",
    "isLoading",
    "isUnanswered",
    "labels",
    "locale",
    "motion",
    "name",
    "now",
    "onCoverChange",
    "onKeyDown",
    "onRetry",
    "onSeek",
    "onSeekEnd",
    "onTalkEnd",
    "onTalkStart",
    "picture",
    "preview",
    "ref",
    "span",
    "src",
    "talkLevel",
    "timeZone",
  ]);
  const root = createRef<HTMLDivElement>();
  const { context, control, follow, isLoading, startsAway, status } = createCamera(
    local,
    useLocale().locale,
    root,
  );
  const { cover, talk } = context;
  clientEffect(follow, { when: "interaction" });
  onCleanup(control.destroy);

  /** Tells CSS whether the lid is closed for good, or only asked for. */
  const coveredState = (): "true" | "asked" | undefined => {
    if (!cover.isLidDown()) return undefined;
    return cover.isCovered() ? "true" : "asked";
  };
  return (
    <div
      role="group"
      aria-label={local.name}
      data-slot="camera-tile"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-away={startsAway ? "" : undefined}
      data-camera-tile=""
      data-covered={coveredState()}
      data-loading={isLoading() ? "true" : undefined}
      data-unanswered={local.isUnanswered ? "true" : undefined}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) control.attach()?.key(event);
      }}
    >
      <Provider token={CameraTileContext} value={context}>
        {local.children === undefined ? (
          <>
            <CameraTileView />
            <CameraTileTrack />
            {talk.isOffered() || cover.isOffered() ? <CameraTileActions /> : null}
          </>
        ) : (
          renderChildren(local.children, context.camera)
        )}
      </Provider>
      <span class={SLOTS.status()} role="status">
        {status()}
      </span>
    </div>
  );
};
