import { sharedLetters } from "@rivetjs/cdk/text-transition";
import { MorphButton } from "@rivetjs/ui/morph-button";

export const head = { title: "MorphButton: Other words" };

const request = () => new Promise((resolve) => setTimeout(resolve, 1600));

// #region demo
export function Words() {
  return (
    <dl class="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-5">
      <dt class="text-sm text-muted">Letter by letter</dt>
      <dd class="m-0">
        <MorphButton id="load" align="start" labels={{ pending: "Loading", done: "Done" }} onPress={request}>
          Save
        </MorphButton>
      </dd>
      <dt class="text-sm text-muted">Shared letters</dt>
      <dd class="m-0">
        <MorphButton id="shared" align="start" textAnimation={sharedLetters} labels={{ pending: "Loading", done: "Done" }} onPress={request}>
          Save
        </MorphButton>
      </dd>
      <dt class="text-sm text-muted" lang="uk">
        Українською
      </dt>
      <dd class="m-0" lang="uk">
        <MorphButton id="uk" align="start" textAnimation={sharedLetters} labels={{ pending: "Завантаження", done: "Готово" }} onPress={request}>
          Зберегти
        </MorphButton>
      </dd>
    </dl>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <Words />
  </main>
);
