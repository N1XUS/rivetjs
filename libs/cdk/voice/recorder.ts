// Records a stream into one Blob with `MediaRecorder`. The stream is only read: whoever opened it stops it.

export interface VoiceRecording {
  audio: Blob;
  /** Seconds. */
  duration: number;
}

export interface VoiceRecorder {
  /** Ends the recording. Rejects with an `AbortError` after `cancel`, or with the recorder's own error. */
  stop(): Promise<VoiceRecording>;
  /** Ends the recording and throws the audio away. */
  cancel(): void;
}

/** Opus where it exists (small files), AAC in Safari. */
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];

/**
 * Starts to record `stream` at once. The audio type is the first one this browser can write, unless `mimeType` names one;
 * read it from `audio.type`. Only the sound is recorded, also from a stream with video. A recording whose stream ends by itself (the device was unplugged) keeps what it has.
 */
export function recordVoice(stream: MediaStream, options: { mimeType?: string } = {}): VoiceRecorder {
  if (typeof MediaRecorder !== "function") throw Object.assign(new Error("This browser cannot record audio."), { name: "NotSupportedError" });
  const mimeType = options.mimeType ?? TYPES.find((type) => MediaRecorder.isTypeSupported(type));
  // An audio type refuses a stream with a picture (the stream of a video call).
  const sound = stream.getTracks().some((track) => track.kind !== "audio") ? new MediaStream(stream.getAudioTracks()) : stream;
  const recorder = new MediaRecorder(sound, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  const startedAt = performance.now();
  let isCanceled = false;

  const done = new Promise<VoiceRecording>((resolve, reject) => {
    recorder.addEventListener("dataavailable", (event) => {
      if (event.data.size && !isCanceled) chunks.push(event.data);
    });
    recorder.addEventListener("error", (event) => reject((event as Event & { error?: unknown }).error ?? new Error("Recording failed.")));
    recorder.addEventListener("stop", () => {
      if (isCanceled) return reject(new DOMException("The recording was canceled.", "AbortError"));
      resolve({ audio: new Blob(chunks, { type: recorder.mimeType || mimeType || "" }), duration: (performance.now() - startedAt) / 1000 });
    });
  });
  // `cancel` without a `stop` leaves nobody to catch the rejection.
  done.catch(() => {});

  const end = (): void => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  recorder.start();
  return {
    stop() {
      end();
      return done;
    },
    cancel() {
      isCanceled = true;
      chunks.length = 0;
      end();
    },
  };
}
