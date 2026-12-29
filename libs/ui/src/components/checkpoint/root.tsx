import { useLocale } from "@rivetjs/cdk/i18n";
import { signal, untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { checkpointVariants } from "../../../styles/src/components/checkpoint/index.ts";
import { clockTime } from "../../utils/clock-time.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { CheckpointContext } from "./context.ts";
import type { CheckpointContextValue } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { CheckpointLabels } from "./labels.ts";
import { CheckpointLine } from "./parts.tsx";

const SLOTS = checkpointVariants();

/** What an app says about a checkpoint. All of it is live. */
export interface CheckpointRootProps extends PartProps<"div"> {
  /** When it was saved: a moment, or a text of yours. */
  time?: Date | number | string;
  /** Time zone of `time`. Give it when the server draws the page: it may stand in another one than the reader. */
  timeZone?: string;
  /** How many messages came after the checkpoint. */
  count?: number;
  /** The later messages are set aside: a value, an accessor or a two-way Signal. */
  isBack?: Given<boolean>;
  /** Whether they are set aside at the start, when the component holds it. */
  defaultBack?: boolean;
  /** Called when somebody goes back or brings the messages back. Files and memory are the work of the app. */
  onBackChange?: (isBack: boolean) => void;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<CheckpointLabels>;
  /** `Checkpoint.Line`, then the later messages in `Checkpoint.Later`. @default Checkpoint.Line */
  children?: Content;
}

/** A point in a conversation one can go back to. What came later folds under its line, and can be brought back. */
export const CheckpointRoot = (props: CheckpointRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "count",
    "defaultBack",
    "isBack",
    "labels",
    "onBackChange",
    "time",
    "timeZone",
  ]);
  const { locale } = useLocale();
  const own = signal(untrack(() => local.defaultBack ?? false));
  /** Whether the later messages are set aside, as the app says or as we hold it. */
  const isBack = (): boolean => readGiven(local.isBack) ?? own();
  /** Goes one way or the other, and tells the app when that is a change. */
  const setBack = (next: boolean): void =>
    untrack(() => {
      if (isBack() === next) return;
      storeGiven(local.isBack, own, next);
      local.onBackChange?.(next);
    });
  /** Looks up a text: the one of the app, or ours. */
  const label = <K extends keyof CheckpointLabels>(key: K): CheckpointLabels[K] =>
    local.labels?.[key] ?? DEFAULT_LABELS[key];
  /** The moment it was saved, written for the locale. */
  const savedAt = (): string | undefined =>
    local.time === undefined ? undefined : clockTime(local.time, locale, local.timeZone);

  const context: CheckpointContextValue = {
    isBack,
    text: () => (isBack() ? label("aside")(local.count) : label("saved")(savedAt())),
    goBack: () => setBack(true),
    bringBack: () => setBack(false),
    actionLabel: () => label(isBack() ? "bringBack" : "goBack"),
  };
  return (
    <div
      data-slot="checkpoint"
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-back={isBack() ? "true" : undefined}
    >
      <Provider token={CheckpointContext} value={context}>
        {local.children ?? <CheckpointLine />}
      </Provider>
    </div>
  );
};
