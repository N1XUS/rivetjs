/** The words of a terminal. Each one that is missing stays English. */
export interface TerminalLabels {
  /** Title while the command runs. @default "Running" */
  running: string;
  /** Title after it went well. @default "Finished" */
  passed: string;
  /** Title after it went wrong. @default "Failed" */
  failed: string;
  /** Title after somebody stopped it. @default "Stopped" */
  stopped: string;
  /** Names the window with the lines. @default "Output" */
  output: string;
  /** First line, when lines were left out. `count` is written for the locale. @default "12 earlier lines hidden" */
  hidden: (count: string, value: number) => string;
  /** Says how long the command took. @default "2.8 s", "1 min 12 s" */
  duration: (milliseconds: number, locale: string) => string;
}

/** Writes tenths of a second below a minute, whole seconds from there. */
const formatDuration = (milliseconds: number, locale: string): string => {
  const tenths = Math.max(0, Math.floor(milliseconds / 100));
  if (tenths < 600) {
    const oneDigit = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    return `${new Intl.NumberFormat(locale, oneDigit).format(tenths / 10)} s`;
  }
  const seconds = Math.floor(tenths / 10);
  const whole = new Intl.NumberFormat(locale, { useGrouping: false });
  return `${whole.format(Math.floor(seconds / 60))} min ${whole.format(seconds % 60)} s`;
};

export const DEFAULT_LABELS: TerminalLabels = {
  running: "Running",
  passed: "Finished",
  failed: "Failed",
  stopped: "Stopped",
  output: "Output",
  hidden: (count, value) => (value === 1 ? `${count} earlier line hidden` : `${count} earlier lines hidden`),
  duration: formatDuration,
};
