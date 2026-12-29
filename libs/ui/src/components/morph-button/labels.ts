import type { MorphButtonStatus } from "@rivetjs/cdk/morph-button";

/** The words of the button beside its own label, to replace with those of your language. */
export interface MorphButtonLabels {
  /** Shown while the work goes on. @default "Working" */
  pending: string;
  /** Shown without a picture and without a progress, and always read out. @default "Done" */
  done: string;
  /** On the button after a failure. @default "Try again" */
  failed: string;
  /** Read out when the card opens, and its name. @default the one of `done` */
  card: string;
}

/** Finds the word of a status: the one of the app, or ours. Empty for the button at rest, which has its label. */
export function wordOf(labels: Partial<MorphButtonLabels> | undefined, status: MorphButtonStatus): string {
  if (status === "pending") return labels?.pending ?? "Working";
  if (status === "failed") return labels?.failed ?? "Try again";
  if (status === "done") return labels?.done ?? "Done";
  return status === "card" ? (labels?.card ?? labels?.done ?? "Done") : "";
}

/** Keeps a progress between `0` and `100`; one that is not known counts as nothing done. */
export const percentOf = (progress: number | undefined): number => Math.min(100, Math.max(0, progress ?? 0));

/** Writes a progress as text, the way of the app or as "42%". */
export function amountText(progress: number, format: ((percent: number) => string) | undefined): string {
  const percent = percentOf(progress);
  return format?.(percent) ?? `${Math.round(percent)}%`;
}
