// Navbar alone on a resumed page of 3000 px: the bar `#nb` goes away on the way down (`whenScrolled="hide"`), links `#nb-docs` (current),
// `#nb-blog` and `#nb-action` (presses in `#nb-pressed`) become a panel on a phone, opened by `#nb-trigger`; `#nb-state` shows the signal
// of that panel. Nothing else on the page: one check counts every `data-boot`.
import { signal } from "@rivetjs/reactivity";
import { Navbar } from "@rivetjs/ui/navbar";

export default function NavbarStories() {
  const isMenuOpen = signal(false);
  const pressed = signal(0);
  return (
    <div>
      <Navbar id="nb" whenScrolled="hide" menuOpen={isMenuOpen}>
        <Navbar.Trigger id="nb-trigger" />
        <Navbar.Brand>Acme</Navbar.Brand>
        <Navbar.Content id="nb-links">
          <Navbar.Item id="nb-docs" href="/navbar#docs" isCurrent>
            Docs
          </Navbar.Item>
          <Navbar.Item id="nb-blog" href="/navbar#blog">
            Blog
          </Navbar.Item>
          <Navbar.Item id="nb-action" onPress={() => pressed.set(pressed() + 1)}>
            Action
          </Navbar.Item>
        </Navbar.Content>
      </Navbar>
      <main class="p-6" style={{ height: "3000px" }}>
        <span id="nb-state">{String(isMenuOpen())}</span> <span id="nb-pressed">{pressed()}</span>
      </main>
    </div>
  );
}
