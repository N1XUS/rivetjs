import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ButtonRootProps as ButtonProps } from "../button/index.ts";

/** What the default toast shows, and what `ToastQueue.add` takes. */
export interface ToastContentValue {
  /** Picture at the start of the toast. `null` leaves it out. @default an icon that fits `variant` */
  indicator?: Content | undefined;
  /** The message itself, in the first line. */
  title?: Content | undefined;
  /** More words below the title, in a quieter color. */
  description?: Content | undefined;
  /** What kind of message it is: sets color and icon. @default "default" */
  variant?: "default" | "accent" | "success" | "warning" | "danger" | undefined;
  /** Props of a button in the toast. Without `children` there is no button. */
  actionProps?: ButtonProps | undefined;
  /** Shows a spinner in place of the indicator. */
  isLoading?: boolean | undefined;
}

/** What `toast()` takes next to the message. */
export interface ToastOptions {
  /** More words below the message, in a quieter color. */
  description?: Content;
  /** Picture at the start of the toast. `null` leaves it out. @default an icon that fits `variant` */
  indicator?: Content;
  /** What kind of message it is: sets color and icon. @default "default" */
  variant?: ToastContentValue["variant"];
  /** Props of a button in the toast. Without `children` there is no button. */
  actionProps?: ButtonProps;
  /** Shows a spinner in place of the indicator. */
  isLoading?: boolean;
  /**
   * After how many milliseconds the toast closes by itself. 0 keeps it open.
   * @default 4000
   */
  timeout?: number;
  /** Called when the toast is dismissed, while its exit animation may still play. */
  onClose?: () => void;
}

/** The messages of a toast that follows a promise. */
export interface ToastPromiseOptions<T = unknown> {
  /** Stands there with a spinner until the promise settles. */
  loading: Content;
  /** Takes the place of `loading` when the promise resolves. */
  success: ((data: T) => Content) | Content;
  /** Takes the place of `loading` when the promise rejects. */
  error: ((error: Error) => Content) | Content;
}

/** What `new ToastQueue()` can be told. */
export interface ToastQueueOptions {
  /**
   * How long a closing toast stays for its exit animation, in milliseconds, when no toast on the page reports the end of it (a
   * `Toast` goes when its own exit animations finish). 0 removes toasts at once.
   * @default 300
   */
  exitDuration?: number;
  /**
   * How many toasts are to be seen at once. The others wait and keep counting down.
   * @default 3
   */
  maxVisibleToasts?: number;
  /** Runs around each change of the queue, for example `document.startViewTransition()`. */
  wrapUpdate?: (fn: () => void) => void;
  /**
   * The name a server-rendered `<Toast.Provider queue>` finds this queue by on a resumed page. Several queues on one page need
   * different names.
   * @default "default"
   */
  name?: string;
}

/** What can change in a toast that is already there. */
export interface ToastUpdateOptions {
  /** Replaces the callback for the dismissal. Left out, the present one stays. */
  onClose?: () => void;
  /** Starts the countdown anew, 0 stops it. Left out, the present one goes on. */
  timeout?: number;
}
