import "../run-mark/run-mark.styles.ts";
import "../../../out/terminal.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const terminalVariants = tv({
  slots: {
    base: "terminal",
    command: "terminal__command",
    content: "terminal__content",
    duration: "terminal__duration",
    frame: "terminal__frame",
    header: "terminal__header",
    heading: "terminal__heading",
    hidden: "terminal__hidden",
    indicator: "terminal__indicator",
    line: "terminal__line",
    lines: "terminal__lines",
    output: "terminal__output",
    row: "terminal__row",
    sheet: "terminal__sheet",
    span: "terminal__span",
    text: "terminal__text",
    title: "terminal__title",
  },
});

export type TerminalVariants = VariantProps<typeof terminalVariants>;
