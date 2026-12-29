// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast-queue.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import { DEFAULT_TOAST_TIMEOUT } from "./constants.ts";
import { ToastQueue } from "./toast-queue.ts";
import type { ToastContentValue, ToastOptions, ToastPromiseOptions, ToastUpdateOptions } from "./types.ts";

/** The options of a helper that sets the kind of message itself. */
type OptionsOfVariant = Omit<ToastOptions, "variant">;

/** Builds `toast()` with its helpers around a queue. */
function createToastFunction(queue: ToastQueue<ToastContentValue>) {
  /** Shows a message and returns the key of its toast. */
  const toast = (message: Content, options?: ToastOptions): string =>
    queue.add(contentOf(message, options), optionsOfNewToast(options));

  /** Shows that something worked, in green. */
  toast.success = (message: Content, options?: OptionsOfVariant): string =>
    toast(message, { ...options, variant: "success" });
  /** Shows that something failed, in red. */
  toast.danger = (message: Content, options?: OptionsOfVariant): string =>
    toast(message, { ...options, variant: "danger" });
  /** Shows a piece of news, in the accent color. */
  toast.info = (message: Content, options?: OptionsOfVariant): string =>
    toast(message, { ...options, variant: "accent" });
  /** Shows something to be careful about, in yellow. */
  toast.warning = (message: Content, options?: OptionsOfVariant): string =>
    toast(message, { ...options, variant: "warning" });

  /** Changes a toast in place, or shows a new one when it is gone. What is left out stays: countdown and `onClose`. */
  toast.update = (id: string, message: Content, options?: ToastOptions): string => {
    const content = contentOf(message, options);
    if (queue.update(id, content, givenUpdates(options))) return id;
    return queue.add(content, optionsOfNewToast(options));
  };

  /** Shows a spinner until a promise settles, then its result in the same toast. The countdown starts at that point. */
  toast.promise = <T>(promise: Promise<T> | (() => Promise<T>), options: ToastPromiseOptions<T>): string => {
    const { loading, success, error } = options;
    const running = typeof promise === "function" ? promise() : promise;
    const id = queue.add(contentOf(loading, { isLoading: true }), { timeout: 0 });
    /** Puts the result into the toast, which has to be given a countdown: it had none. */
    const settle = (message: Content, variant: ToastOptions["variant"]): string =>
      toast.update(id, message, { isLoading: false, timeout: DEFAULT_TOAST_TIMEOUT, variant });
    running
      .then((data) =>
        settle(typeof success === "function" ? (success as (data: T) => Content)(data) : success, "success"),
      )
      .catch((reason: Error) =>
        settle(typeof error === "function" ? (error as (error: Error) => Content)(reason) : error, "danger"),
      );
    return id;
  };

  /** The queue that a toast region takes. */
  toast.getQueue = () => queue.getQueue();
  /** Dismisses one toast, which plays its exit animation. */
  toast.close = (key: string) => queue.close(key);
  /** Stops the countdown of every toast until `resumeAll`. */
  toast.pauseAll = () => queue.pauseAll();
  /** Lets the countdowns go on after `pauseAll`. */
  toast.resumeAll = () => queue.resumeAll();
  /** Dismisses all toasts of this queue. */
  toast.clear = () => queue.clear();

  return toast;
}

/** What a toast shows for a message and its options. */
const contentOf = (message: Content, options?: ToastOptions): ToastContentValue => ({
  title: message,
  description: options?.description,
  indicator: options?.indicator,
  variant: options?.variant || "default",
  actionProps: options?.actionProps,
  isLoading: options?.isLoading,
});

/** Countdown and callback of a new toast, with our countdown when none is given. */
const optionsOfNewToast = (options?: ToastOptions): ToastUpdateOptions => ({
  timeout: options?.timeout ?? DEFAULT_TOAST_TIMEOUT,
  onClose: options?.onClose,
});

/** Only what was given for an update, also when it is `undefined`: a missing key keeps what the toast has. */
const givenUpdates = (options?: ToastOptions): ToastUpdateOptions => ({
  ...(options && "timeout" in options ? { timeout: options.timeout } : null),
  ...(options && "onClose" in options ? { onClose: options.onClose } : null),
});

/** The queue of `toast()`. Named, so that a server-rendered `<Toast.Provider>` finds it on a resumed page. */
export const toastQueue = new ToastQueue<ToastContentValue>({ name: "toast" });

/** Shows a toast from anywhere, in the `<Toast.Provider>` without a `queue` of its own. */
export const toast = createToastFunction(toastQueue);
