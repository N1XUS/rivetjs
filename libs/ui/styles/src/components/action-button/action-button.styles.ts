// Rivet: the look of ActionButton (../../../components/action-button.css).
import "../../../out/action-button.css";

import {tv} from "../../utils/tv.ts";

export const actionButtonVariants = tv({
  slots: {
    base: "action-button",
    icon: "action-button__icon",
    loader: "action-button__loader",
    room: "action-button__room",
    size: "action-button__size",
    word: "action-button__word",
  },
});
