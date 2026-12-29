import type { CameraEvent, CameraWords } from "@rivetjs/cdk/camera-tile";

import type { Connection } from "./connection.ts";
import type { Cover } from "./cover-state.ts";
import type { LabelOf, Moments } from "./moments.ts";
import type { Talk } from "./talk-state.ts";
import type { CameraTileRootProps } from "./types.ts";

/** What the words are made from. */
interface WordSources {
  /** The live props of the root with name and times. */
  props: Pick<CameraTileRootProps, "answeredAt" | "coveredAt" | "name">;
  /** Finds a text in the labels of the root. */
  label: LabelOf;
  /** Writes the times of the camera. */
  moments: Moments;
  /** Says whether the camera answers at all. */
  connection: Connection;
  /** Says whether the camera is covered, or asked to be. */
  cover: Cover;
  /** Says whether the way to the camera was found. */
  talk: Talk;
  /** Whether the picture is on its way. */
  isLoading: () => boolean;
}

/** Everything the tile says about the camera, on the picture and to screen readers. */
export interface TileWords {
  /** The words while the picture is live, or while there is none. */
  atRest: () => CameraWords;
  /** The words for an earlier moment and what happened then. */
  forMoment: (at: number, event: CameraEvent | undefined) => CameraWords;
  /** The words on the lid. They stay while it opens. */
  onLid: () => string;
  /** Announced to screen readers when something did not work. */
  status: () => string;
}

/** Creates the words of the tile, each read again when what it is made from changes. */
export function createCameraWords(sources: WordSources): TileWords {
  const { props, label, moments, connection, cover, talk, isLoading } = sources;
  let lastOnLid = "";

  /** Says that the camera is covered, and since when. */
  const coveredSince = (): string => label("covered")(moments.timeOf(props.coveredAt));
  /** Says what the camera does while no earlier moment is seen. */
  const cornerAtRest = (): string => {
    if (!connection.isLost()) return label(isLoading() ? "goingLive" : "live");
    if (connection.isRetrying()) return label("asking");
    if (connection.isRetryFailed()) return label("stillUnanswered");
    return label("unanswered")(moments.timeOf(props.answeredAt));
  };

  const words: TileWords = {
    atRest() {
      const tag = cornerAtRest();
      return { tag, text: cover.isCovered() ? coveredSince() : tag };
    },
    forMoment(at, event) {
      const tag = moments.nameOf(at);
      return { tag, text: event?.text ? `${tag}. ${event.text}` : tag };
    },
    onLid() {
      if (cover.isLidDown()) lastOnLid = cover.isCovered() ? coveredSince() : label("covering");
      return lastOnLid;
    },
    status() {
      if (connection.isLost()) return `${props.name}. ${cornerAtRest()}`;
      if (cover.state() === "unanswered") return label("coverUnanswered");
      return talk.state() === "failed" ? label("talkFailed") : "";
    },
  };
  return words;
}
