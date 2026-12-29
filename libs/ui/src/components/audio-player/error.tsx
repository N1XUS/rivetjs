import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert } from "lucide";

import { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { slotContent } from "../../utils/slot-content.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";
import { LookContext, usePlayer } from "./context.ts";
import type { AudioPlayerPartProps, AudioPlayerSlot } from "./types.ts";

const SLOTS = audioPlayerVariants();

/** Props of the retry button, which takes every prop of `Button` but the press. */
export type AudioPlayerRetryButtonProps = Omit<ButtonRootProps, "children" | "onPress" | "isPending"> & {
  /** What stands on the button. @default `labels.retry` */
  children?: Content;
};

/** Loads the file again and goes on where it stopped. The focus comes here when the file fails. */
export const AudioPlayerRetryButton = (props: AudioPlayerRetryButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const player = usePlayer("AudioPlayer.RetryButton");
  const look = useContext(LookContext);
  return (
    <ButtonRoot
      size="sm"
      variant="secondary"
      {...rest}
      class={composeSlotClassName(SLOTS.retryButton, local.class as string | undefined)}
      data-audio-retry=""
      data-slot="audio-player-retry-button"
      isPending={player.isBuffering()}
      onPress={() => player.retry()}
    >
      {player.isBuffering() ? <SpinnerRoot color="current" size="sm" /> : null}
      {local.children ?? look.label("retry")}
    </ButtonRoot>
  );
};

/** Props of the error, which takes every attribute of a `div`. */
export interface AudioPlayerErrorProps extends Omit<AudioPlayerPartProps, "title" | "children"> {
  /** First line of the message, in bold. @default `labels.errorTitle` */
  title?: Content;
  /** Text with a link, for example. @default `labels.errorDescription`, `labels.errorAgain` when a retry failed */
  description?: Content;
  /** An icon of yours, `null` for none. */
  icon?: Content | null;
  /** What stands on our button. @default `labels.retry` */
  retryLabel?: string;
  /** The action after the text. `<AudioPlayer.RetryButton />` is ours; a function gets the player. */
  children?: AudioPlayerSlot;
}

/** Takes the place of the controls when the file does not load. */
export const AudioPlayerError = (props: AudioPlayerErrorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "title", "description", "icon", "retryLabel"]);
  const player = usePlayer("AudioPlayer.Error");
  const look = useContext(LookContext);
  /** Writes the second line. A second failure changes it, so it is announced again. */
  const description = (): Content =>
    local.description ?? look.label(player.failures() > 1 ? "errorAgain" : "errorDescription");
  return (
    <>
      {player.status() === "error" ? (
        <div
          {...rest}
          role="alert"
          class={composeSlotClassName(SLOTS.error, local.class)}
          data-audio-error=""
          data-slot="audio-player-error"
        >
          {local.icon === null ? null : (
            <span class={SLOTS.errorIcon()}>{local.icon ?? <Icon icon={CircleAlert} />}</span>
          )}
          <div class={SLOTS.errorText()}>
            <p class={SLOTS.errorTitle()}>{local.title ?? look.label("errorTitle")}</p>
            <p class={SLOTS.errorDescription()}>{description()}</p>
          </div>
          {slotContent(player, local.children, () => (
            <AudioPlayerRetryButton>{local.retryLabel}</AudioPlayerRetryButton>
          ))}
        </div>
      ) : null}
    </>
  );
};
