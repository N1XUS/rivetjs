import { Card } from "@rivetjs/ui/card";
import { CopyButton } from "@rivetjs/ui/copy-button";

export const head = { title: "CopyButton: Copy rows" };

// #region demo
function Row(props: { id: string; label: string; value: string; text?: string | (() => string); hint?: string }) {
  return (
    <div class="grid grid-cols-1 gap-1.5">
      <span class="text-sm font-medium" id={`${props.id}-label`}>
        {props.label}
      </span>
      <div class="flex h-10 items-center gap-2 rounded-xl bg-default ps-3 pe-1">
        <code id={props.id} class="min-w-0 flex-1 truncate text-sm">
          {props.value}
        </code>
        <CopyButton size="sm" text={props.text} source={`#${props.id}`} aria-label={`Copy: ${props.label}`} />
      </div>
      {props.hint ? <p class="text-xs text-muted">{props.hint}</p> : null}
    </div>
  );
}

function CopyRows() {
  return (
    <Card class="grid w-full max-w-md grid-cols-1 gap-5">
      <Row id="key" label="Test API key" value="demo_4f9a1c77e2" hint="Works in test mode only." />
      <Row id="cli" label="Deploy from the terminal" value="npx rivet deploy --env staging" />
      <Row
        id="refused"
        label="A copy that fails"
        value="Select me with the keyboard"
        text={refused("Select me with the keyboard")}
        hint="This row is refused on purpose, as browsers do inside some embedded pages. The text is selected then, so Ctrl+C or Cmd+C still works."
      />
    </Card>
  );
}
// #endregion

/** For this page only: the browser refuses this one copy. */
function refused(text: string): () => string {
  return () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    document.execCommand = () => false;
    setTimeout(() => {
      Reflect.deleteProperty(navigator, "clipboard");
      Reflect.deleteProperty(document, "execCommand");
    });
    return text;
  };
}

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CopyRows />
    </div>
  );
}
