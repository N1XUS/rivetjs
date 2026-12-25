// Options and tags that move to their new places (`/list-motion-lists`): `#ll-tags` tags of `items` with a remove button, `#ll-shelf` what
// was taken out, `#ll-box` options of `items`, `#ll-combo` / `#ll-auto` filtered fields (a ComboBox with `items` leaves the filter to the app: its options are written by hand), `#ll-written` options written by hand (never move).
import { signal } from "@rivetjs/reactivity";
import { Autocomplete } from "@rivetjs/ui/autocomplete";
import { ComboBox } from "@rivetjs/ui/combo-box";
import { ListBox } from "@rivetjs/ui/list-box";
import { Tag } from "@rivetjs/ui/tag";
import { TagGroup } from "@rivetjs/ui/tag-group";

interface City {
  id: string;
  name: string;
}
const CITIES: City[] = ["Lisbon", "Rome", "Oslo", "Kyiv", "Lima", "Quito", "Paris", "Vienna"].map((name) => ({ id: name.toLowerCase(), name }));

export default function ListMotionLists() {
  const chosen = signal(CITIES.slice(0, 6));
  const shelf = signal(CITIES.slice(6));
  const take = (keys: Iterable<unknown>): void => {
    const gone = new Set(keys);
    shelf.set([...shelf(), ...chosen().filter((city) => gone.has(city.id))]);
    chosen.set(chosen().filter((city) => !gone.has(city.id)));
  };
  return (
    <main style={{ padding: "16px", width: "300px" }}>
      <TagGroup id="ll-tags" aria-label="Chosen" onRemove={take}>
        <TagGroup.List items={chosen}>{(city: City) => <Tag id={city.id}>{city.name}</Tag>}</TagGroup.List>
      </TagGroup>
      <TagGroup id="ll-shelf" aria-label="Shelf">
        <TagGroup.List items={shelf}>{(city: City) => <Tag id={city.id}>{city.name}</Tag>}</TagGroup.List>
      </TagGroup>
      <ListBox id="ll-box" aria-label="Cities" selectionMode="none" items={chosen}>
        {(city: City) => <ListBox.Item id={city.id}>{city.name}</ListBox.Item>}
      </ListBox>
      <ComboBox id="ll-combo" label="City">
        <ComboBox.Item id="lisbon">Lisbon</ComboBox.Item>
        <ComboBox.Item id="rome">Rome</ComboBox.Item>
        <ComboBox.Item id="lima">Lima</ComboBox.Item>
      </ComboBox>
      <Autocomplete id="ll-auto" label="Place" items={CITIES}>
        {(city: City) => <ListBox.Item id={city.id}>{city.name}</ListBox.Item>}
      </Autocomplete>
      <ListBox id="ll-written" aria-label="Written by hand" selectionMode="none">
        <ListBox.Item id="a">First</ListBox.Item>
        <ListBox.Item id="b">Second</ListBox.Item>
      </ListBox>
    </main>
  );
}
