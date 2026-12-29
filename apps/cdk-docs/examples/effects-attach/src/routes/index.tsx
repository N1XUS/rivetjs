import { beamField, drawEffect, stopEffect } from "@rivetjs/cdk/effects";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export const head = { title: "Attach an effect" };

// #region demo
export default function Upload() {
  const layer = ref<HTMLDivElement>();
  const done = signal(false);
  clientEffect(
    () => {
      const element = layer();
      if (element) drawEffect(element, beamField, { motion: "rotate", status: done() ? "success" : "active" });
    },
    { when: "visible" },
  );
  onCleanup(() => {
    const element = layer();
    if (element) stopEffect(element);
  });
  return (
    <section class="relative isolate m-6 max-w-sm rounded-2xl bg-white p-5 text-sm shadow-sm ring-1 ring-slate-200">
      <div id="layer" ref={layer} aria-hidden="true" class="pointer-events-none absolute inset-0 -z-1 overflow-hidden rounded-[inherit]" />
      <p id="state" role="status" class="font-medium text-slate-900">
        {done() ? "All 312 photos are uploaded." : "Uploading 312 photos…"}
      </p>
      <div class="mt-4 flex gap-2">
        <button id="finish" type="button" class="rounded-md bg-teal-700 px-3 py-1.5 font-semibold text-white" onClick={() => done.set(true)}>
          Finish
        </button>
        <button id="again" type="button" class="rounded-md bg-slate-100 px-3 py-1.5 font-semibold text-slate-800" onClick={() => done.set(false)}>
          Upload again
        </button>
      </div>
    </section>
  );
}
// #endregion
