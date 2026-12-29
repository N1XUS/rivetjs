// For suites that move the real mouse (CDP, `vitest/browser` user events): it stays where it was for the next file in the same page, whose
// elements then appear under it and hear a hover nobody asked for. At the corner of the page the headless cursor guard of
// `@rivetjs/testing` ignores it.
import { cdp } from "vitest/browser";

export const parkMouse = (): Promise<unknown> =>
  (cdp() as unknown as { send(method: string, params: Record<string, unknown>): Promise<unknown> }).send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x: 0,
    y: 0,
  });
