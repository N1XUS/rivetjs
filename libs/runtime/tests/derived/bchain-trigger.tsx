// BCHAIN fixture (2026-11-10): client-trigger boundaries (`clientEffect` `when` idle / visible / load) under and inside
// same-root chains in attribute form (`data-b="<inner> <outer>"`), each swapping a child region with no user event —
// the avatar shape (ui Avatar → radix Root → `<span>` with a delayed Fallback whose `Show` fills on its own timer).
import { createContext, signal, untrack, useContext } from "@rivetjs/reactivity";
import { Provider, Show, clientEffect } from "@rivetjs/runtime/dom";

type When = "idle" | "visible" | "load";
const Ctx = createContext<{ ready?: () => boolean }>({});

// Not compiler ATTR (the root is built by a helper): the server proves the one element at render.
function Root(props: { id: string; children?: unknown }) {
  const ready = signal(true);
  const content = () => (
    <span id={props.id} class="root">
      {props.children as never}
    </span>
  );
  return (
    <Provider token={Ctx} value={{ ready }}>
      {content()}
    </Provider>
  );
}
function Outer(props: { id: string; children?: unknown }) {
  return <Root id={props.id}>{props.children}</Root>;
}
// A delayed fallback: hidden on the server, its own trigger shows it (no event).
function Late(props: { id: string; when: When; children?: unknown }) {
  const context = useContext(Ctx);
  const show = signal(false);
  clientEffect(
    () => {
      const timer = setTimeout(() => show.set(true), 10);
      return () => clearTimeout(timer);
    },
    { when: untrack(() => props.when) },
  );
  return <Show when={() => show() && context.ready?.() !== false}>{() => <b id={props.id + "-late"}>{props.children as never}</b>}</Show>;
}
function LateOuter(props: { id: string; when: When; children?: unknown }) {
  return (
    <Late id={props.id} when={props.when}>
      {props.children}
    </Late>
  );
}
// The trigger boundary is itself the chain's root element (a chain of three over one `<i>`).
function Self(props: { id: string; when: When }) {
  const n = signal(0);
  clientEffect(() => void n.set(1), { when: untrack(() => props.when) });
  const el = (
    <i id={props.id} class="self">
      {n() ? "on" : "off"}
    </i>
  );
  return el;
}
function SelfMid(props: { id: string; when: When }) {
  return <Self id={props.id} when={props.when} />;
}
function SelfTop(props: { id: string; when: When }) {
  return <SelfMid id={props.id} when={props.when} />;
}

export function Page(props: { when: When }) {
  const s = signal(0);
  return (
    <main>
      <button id="s" onClick={() => s.set(s() + 1)}>
        {s()}
      </button>
      <Outer id="a">
        <LateOuter id="a" when={props.when}>
          NA
        </LateOuter>
      </Outer>
      <Outer id="b">
        <em>static</em>
        <Late id="b" when={props.when}>
          NB
        </Late>
      </Outer>
      <SelfTop id="c" when={props.when} />
    </main>
  );
}
