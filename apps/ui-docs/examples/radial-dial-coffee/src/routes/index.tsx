import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { RadialDial } from "@rivetjs/ui/radial-dial";

export const head = { title: "RadialDial: Small dials in a form" };

// #region demo
export function Brew() {
  const grams = signal(18);
  const water = signal(300);
  const saved = signal("");
  return (
    <form
      class="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const recipe = new FormData(event.currentTarget as HTMLFormElement);
        saved.set(`Saved: ${recipe.get("grams")} g of coffee, ${recipe.get("water")} g of water`);
      }}
    >
      <Card class="items-center gap-4">
        <Card.Header class="w-full">
          <Card.Title>Morning pour-over</Card.Title>
          <Card.Description>
            Coffee to water <span id="ratio">1 : {(water() / grams()).toFixed(1)}</span>
          </Card.Description>
        </Card.Header>
        <RadialDial id="grams" size="sm" aria-label="Coffee" min={10} max={50} name="grams" unit="g coffee" value={grams} />
        <RadialDial id="water" size="sm" aria-label="Water" min={100} max={800} step={10} labelEvery={10} name="water" unit="g water" value={water} />
        <Button type="submit" fullWidth>
          Save recipe
        </Button>
      </Card>
      <p id="saved" role="status" class="mt-3 min-h-5 text-center text-sm text-muted">
        {saved()}
      </p>
    </form>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Brew />
    </div>
  );
}
