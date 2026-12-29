// The microphone: open it from a press, name what went wrong, list the devices. Nothing runs at import time or on the server.

/**
 * Where the microphone stands. `"prompt"`: not asked yet. `"requesting"`: the browser is asking. `"denied"`: the visitor or
 * the system said no. `"empty"`: no microphone is connected. `"unavailable"`: there is one, but it does not start (another
 * app holds it, it was unplugged). `"unsupported"`: this browser or this page (no HTTPS) cannot record.
 */
export type MicrophoneStatus = "prompt" | "requesting" | "ready" | "denied" | "empty" | "unavailable" | "unsupported";

export interface MicrophoneOptions {
  /** Device to open; `null` or nothing opens the system default. */
  deviceId?: string | null;
  /** Opens the stream in place of `navigator.mediaDevices.getUserMedia`: your own constraints, or a fake for tests. */
  getStream?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
}

export interface Microphone {
  readonly stream: MediaStream;
  /** Stops every track, so the browser's recording mark goes away. */
  stop(): void;
}

export interface MicrophoneDevice {
  id: string;
  /** The name without technical suffixes: "AirPods Pro", not "AirPods Pro (Bluetooth)". */
  label: string;
  /** The one the system uses when nothing is picked. */
  isDefault: boolean;
  /** Guessed from the name: use it for an icon, not for logic. */
  kind: "built-in" | "headset" | "external";
  /** The same for the microphone and the speaker of one device. */
  groupId: string;
}

const failure = (name: string, message: string): Error => Object.assign(new Error(message), { name });

/** What to ask the browser for: exactly this device, or the system default. */
export const microphoneConstraints = (deviceId?: string | null): MediaStreamConstraints => ({
  audio: deviceId ? { deviceId: { exact: deviceId } } : true,
});

/**
 * Asks for the microphone and opens it. Call it from a press: browsers refuse it otherwise, and a page that asks on load
 * gets a "no" for good. Rejects with the browser's error; `microphoneStatusOf` turns that into a status.
 */
export async function openMicrophone(options: MicrophoneOptions = {}): Promise<Microphone> {
  const devices = typeof navigator === "undefined" ? undefined : navigator.mediaDevices;
  const getStream = options.getStream ?? (devices?.getUserMedia ? (constraints: MediaStreamConstraints) => devices.getUserMedia(constraints) : undefined);
  if (!getStream) throw failure("NotSupportedError", "This page cannot open a microphone.");
  const stream = await getStream(microphoneConstraints(options.deviceId));
  return {
    stream,
    stop() {
      for (const track of stream.getTracks()) track.stop();
    },
  };
}

/** The status an error of `openMicrophone` (or `getUserMedia`) stands for. */
export function microphoneStatusOf(error: unknown): MicrophoneStatus {
  switch ((error as { name?: unknown } | null | undefined)?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
      return "empty";
    case "NotSupportedError":
    case "TypeError":
      return "unsupported";
    default:
      // NotReadableError, AbortError, OverconstrainedError (the picked device is gone) and whatever a custom opener throws.
      return "unavailable";
  }
}

const BUILT_IN = /built-?in|macbook|imac|internal|integrated|laptop|microphone array|iphone|ipad/i;
const HEADSET = /air ?pods|head(set|phone)|ear(bud|phone|pod)|\bbuds\b|bluetooth|hands-?free|beats|jabra|\bw[hf]-/i;

const kindOf = (label: string): MicrophoneDevice["kind"] => (HEADSET.test(label) ? "headset" : BUILT_IN.test(label) ? "built-in" : "external");

/** Without the notes Chrome adds: "(Built-in)", "(Bluetooth)", "(046d:0ab7)". */
const nameOf = (label: string): string => label.replace(/\s*\((built-?in|bluetooth|[\da-f]{4}:[\da-f]{4})\)\s*$/i, "").trim();

/**
 * The connected microphones, the system default first where the browser says which one it is. Browsers hide names and ids
 * until the visitor allows the microphone, so before that the list is empty.
 */
export async function listMicrophones(): Promise<MicrophoneDevice[]> {
  const devices = typeof navigator === "undefined" ? undefined : navigator.mediaDevices;
  if (!devices?.enumerateDevices) return [];
  const inputs = (await devices.enumerateDevices()).filter((device) => device.kind === "audioinput" && device.deviceId !== "");
  // Chrome lists the default twice: as itself and as an entry with the id "default". The other browsers list it first.
  const alias = inputs.find((device) => device.deviceId === "default");
  const real = inputs.filter((device) => device.deviceId !== "default" && device.deviceId !== "communications");
  if (!real.length && alias) real.push(alias);
  const isDefault = (device: MediaDeviceInfo, index: number): boolean =>
    alias ? device === alias || (device.groupId === alias.groupId && alias.label.endsWith(device.label)) : index === 0;
  return real.map((device, index) => ({
    id: device.deviceId,
    label: nameOf(device.label) || `Microphone ${index + 1}`,
    isDefault: isDefault(device, index),
    kind: kindOf(device.label),
    groupId: device.groupId,
  }));
}

/** Runs `onChange` when a device is plugged in or taken away. Returns the remover. */
export function watchMicrophones(onChange: () => void): () => void {
  const devices = typeof navigator === "undefined" ? undefined : navigator.mediaDevices;
  if (!devices?.addEventListener) return () => {};
  devices.addEventListener("devicechange", onChange);
  return () => devices.removeEventListener("devicechange", onChange);
}

/** What the visitor decided earlier, without asking them. `"prompt"` where the browser does not tell. */
export async function microphonePermission(): Promise<"prompt" | "granted" | "denied"> {
  try {
    return (await navigator.permissions.query({ name: "microphone" as PermissionName })).state;
  } catch {
    // No Permissions API, or it does not know the microphone.
    return "prompt";
  }
}
