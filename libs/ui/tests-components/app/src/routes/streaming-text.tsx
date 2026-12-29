import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { StreamingText } from "@rivetjs/ui/streaming-text";
import { Markdown } from "@rivetjs/ui/markdown";

export default function StreamingTextStory() {
  const text = signal("");
  const running = signal(false);
  // An answer the server had half of: the rest arrives in the browser.
  const half = signal("The first half");
  const going = signal(false);
  return (
    <main class="mx-auto flex max-w-lg flex-col gap-4 p-6">
      <Button
        id="burst"
        onPress={() => {
          running.set(true);
          text.set("Hello world");
        }}
      >
        Receive a burst
      </Button>
      <Button id="finish" onPress={() => running.set(false)}>
        Finish input
      </Button>
      <Button
        id="reset"
        onPress={() => {
          text.set("");
          running.set(false);
        }}
      >
        Reset
      </Button>
      <Button
        id="more"
        onPress={() => {
          going.set(true);
          half.update((value) => value + " and more");
        }}
      >
        Go on
      </Button>
      <StreamingText id="half" content={half} isStreaming={going} speed={40} />
      <Markdown id="half-markdown" content={half} isStreaming={going} streamingSpeed={40} />
      <StreamingText id="plain" content={text} isStreaming={running} speed={20} />
      <Markdown id="formatted" content={text} isStreaming={running} streamingSpeed={20} />
      <Markdown id="scalar" content={text()} isStreaming={running()} streamingSpeed={20} />
      <p id="following">The following element stays in the document flow.</p>
      <StreamingText id="initial" content="Existing 👩🏽‍💻 text" />
    </main>
  );
}
