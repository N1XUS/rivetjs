// A pretend `navigator.mediaDevices`, `navigator.permissions` and `MediaRecorder` for the tests of the voice modules.
// Install it after `installDom()`. No audio, no device, no browser question.

/** Small stand-in for `EventTarget`: Node's and happy-dom's refuse each other's events. */
class Emitter {
  #listeners = new Map<string, Set<(event: never) => void>>();
  get listeners(): number {
    return [...this.#listeners.values()].reduce((count, set) => count + set.size, 0);
  }
  addEventListener(type: string, listener: (event: never) => void): void {
    this.#listeners.set(type, (this.#listeners.get(type) ?? new Set()).add(listener));
  }
  removeEventListener(type: string, listener: (event: never) => void): void {
    this.#listeners.get(type)?.delete(listener);
  }
  emit(type: string, detail: object = {}): void {
    for (const listener of [...(this.#listeners.get(type) ?? [])]) listener({ type, ...detail } as never);
  }
}

export class FakeTrack extends Emitter {
  kind: "audio" | "video" = "audio";
  readyState: "live" | "ended" = "live";
  stops = 0;
  stop(): void {
    this.stops++;
    this.readyState = "ended";
  }
  /** The device went away: unlike `stop()`, the browser tells the page. */
  unplug(): void {
    this.readyState = "ended";
    this.emit("ended");
  }
}

export class FakeStream {
  track = new FakeTrack();
  getTracks(): FakeTrack[] {
    return [this.track];
  }
  getAudioTracks(): FakeTrack[] {
    return [this.track];
  }
}

export const fakeStream = (): MediaStream & { track: FakeTrack } => new FakeStream() as unknown as MediaStream & { track: FakeTrack };

export const errorNamed = (name: string): Error => Object.assign(new Error(name), { name });

export const deviceInfo = (deviceId: string, label: string, groupId = `group-${deviceId}`): MediaDeviceInfo =>
  ({ deviceId, label, groupId, kind: "audioinput", toJSON: () => ({}) }) as MediaDeviceInfo;

export interface FakeMicrophone {
  devices: MediaDeviceInfo[];
  permission: "prompt" | "granted" | "denied";
  /** Answers the browser's question; replace it to refuse or to wait. */
  ask: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  /** Every stream that was opened. */
  streams: (MediaStream & { track: FakeTrack })[];
  asked: MediaStreamConstraints[];
  /** Plugs in or takes away devices. */
  plug(devices: MediaDeviceInfo[]): void;
  watchers(): number;
}

export function installFakeMicrophone(devices: MediaDeviceInfo[] = [deviceInfo("built-in", "MacBook Pro Microphone (Built-in)")]): FakeMicrophone {
  const target = new Emitter();
  const fake: FakeMicrophone = {
    devices,
    permission: "prompt",
    ask: () => Promise.resolve(fakeStream()),
    streams: [],
    asked: [],
    plug(next) {
      fake.devices = next;
      target.emit("devicechange");
    },
    watchers: () => target.listeners,
  };
  const mediaDevices = {
    async getUserMedia(constraints: MediaStreamConstraints) {
      fake.asked.push(constraints);
      const stream = (await fake.ask(constraints)) as MediaStream & { track: FakeTrack };
      fake.streams.push(stream);
      return stream;
    },
    enumerateDevices: () => Promise.resolve(fake.devices),
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
  };
  Object.defineProperty(navigator, "mediaDevices", { value: mediaDevices, configurable: true });
  Object.defineProperty(navigator, "permissions", { value: { query: () => Promise.resolve({ state: fake.permission }) }, configurable: true });
  return fake;
}

/** Writes the word "audio" when it stops. */
export class FakeRecorder extends Emitter {
  static types = ["audio/webm;codecs=opus", "audio/webm"];
  static made: FakeRecorder[] = [];
  static isTypeSupported(type: string): boolean {
    return FakeRecorder.types.includes(type);
  }
  state: "inactive" | "recording" = "inactive";
  mimeType: string;
  stream: MediaStream;
  constructor(stream: MediaStream, options?: { mimeType?: string }) {
    super();
    this.stream = stream;
    this.mimeType = options?.mimeType ?? "";
    FakeRecorder.made.push(this);
  }
  start(): void {
    this.state = "recording";
  }
  stop(): void {
    this.state = "inactive";
    queueMicrotask(() => {
      this.emit("dataavailable", { data: new Blob(["audio"]) });
      this.emit("stop");
    });
  }
}

export const installFakeRecorder = (): void => {
  (globalThis as unknown as { MediaRecorder: unknown }).MediaRecorder = FakeRecorder;
};
